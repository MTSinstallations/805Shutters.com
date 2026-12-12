import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { readAgentStaffSmsConfig } from "@/lib/notify/agent-staff-sms";
import { OWNER_ALERT_FROM_PHONE, OWNER_PHONE } from "@/lib/notify/owner-alert-routing";
import { toE164 } from "@/lib/notify/phone";
import { getSupabaseServiceClient } from "@/lib/supabase-server";

import { escalationReason, escalationText, isEscalationKind, validEscalationFields, type EscalationFields } from "./staff-escalation-message";
import { confirmEscalationSend } from "./staff-text-context";
import {
  STAFF_DIGEST_EVENT,
  isManagedStaffText,
  isStaffTextRecipient,
  resolveStaffTextRecipients,
  staffTextAlertsEnabled,
  staffTextCap,
  staffTextGoLiveAt,
} from "./staff-text-policy";

const PACIFIC = "America/Los_Angeles";
const DEDUPE_WINDOW_MS = 24 * 60 * 60 * 1000;
const MESSAGING_SERVICE_PREFIX = "MG60d4";
const SALE_TOKENS = new Set(["sale", "sold"]);
const SIGNING_TOKENS = new Set(["signed", "signing", "signature"]);
const PAYMENT_TOKENS = new Set(["payment", "payments", "paid", "deposit"]);
const DEDUPE_STATUSES = ["sent", "held"] as const;
export const STAFF_ALERT_CLAIM_LEASE_MS = 15 * 60 * 1000;
export const CUSTOMER_EMAIL_EVENT = "customer_email";
export const CUSTOMER_EMAIL_SUMMARY_LIMIT = 600;
export const CUSTOMER_EMAIL_REPLY_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
const REPLY_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export type StaffAlertStatus = "sent" | "held" | "deduped" | "rejected" | "failed";

export type StaffAlertRecord = Partial<EscalationFields> & {
  id: string;
  status: StaffAlertStatus;
  customer: string;
  job_number: string;
  missing: string[];
  from_bot: string;
  event_type: string;
  dedupe_key: string;
  deliver_at: string | null;
  sent_at: string | null;
  twilio_sids: string[];
  error: string | null;
  claim_token: string | null;
  claimed_at: string | null;
  lease_until: string | null;
  email_message_id: string | null;
  email_thread_id: string | null;
  from_address: string | null;
  summary: string | null;
  reply_code: string | null;
  recipient_phones: string[];
  email_subject: string | null;
  answered_at: string | null;
  answered_by: string | null;
  policy_version?: string | null;
  created_at: string;
};

export type NewStaffAlert = Omit<StaffAlertRecord, "id" | "created_at">;

export type StaffAlertStore = {
  findRecent(dedupeKey: string, sinceIso: string): Promise<StaffAlertRecord | null>;
  insert(row: NewStaffAlert): Promise<StaffAlertRecord>;
  claimDue(limit: number): Promise<StaffAlertRecord[]>;
  enqueueEscalation?(row: NewStaffAlert): Promise<StaffAlertRecord | null>;
  claimEscalation?(id: string): Promise<StaffAlertRecord | null>;
  finish(
    id: string,
    claimToken: string,
    patch: {
      status: "sent" | "failed";
      sent_at: string | null;
      twilio_sids: string[];
      error: string | null;
      recipient_phones?: string[];
    },
  ): Promise<boolean>;
  findByReplyCode(code: string, phone: string): Promise<StaffAlertRecord | null>;
  findLatestOpenCustomerEmail(phone: string, sinceIso: string): Promise<StaffAlertRecord | null>;
  markAnswered(id: string, answeredBy: string, answeredAt: string): Promise<boolean>;
  recordVerification?(row: { jobId: string; quoteId: string | null; eventType: string; stage: string; detail: string; dedupeKey: string }): Promise<void>;
};

type Env = Record<string, string | undefined>;

type SmsSendResult =
  | { ok: true; sid: string }
  | { ok: false; skipped?: "paused" | "disabled"; error: string };

export type StaffTextDecision = "text" | "clear" | "unverified" | "deduped" | "stale" | "paused" | "disabled";

export type StaffAlertDeps = {
  now: () => Date;
  env: Env;
  store: StaffAlertStore | null;
  send: (input: { to: string; body: string; mediaUrls?: readonly string[]; env: Env }) => Promise<SmsSendResult>;
  replyCode?: () => string;
  /** Shared SMS budget for one cron run. Default cap applies when this is omitted. */
  textBudget?: { remaining: number };
  confirmStaffText?: (input: {
    event_type: string;
    job_id?: string;
    quote_id?: string | null;
    open_hours?: number;
    customer: string;
    job_number: string;
  }) => Promise<StaffTextDecision>;
};

type PacificParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

export function pacificParts(instant: Date): PacificParts {
  const bag: Record<string, string> = {};
  for (const part of new Intl.DateTimeFormat("en-US", {
    timeZone: PACIFIC,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(instant)) {
    if (part.type !== "literal") bag[part.type] = part.value;
  }
  let hour = Number(bag.hour);
  if (hour === 24) hour = 0;
  return {
    year: Number(bag.year),
    month: Number(bag.month),
    day: Number(bag.day),
    hour,
    minute: Number(bag.minute),
    second: Number(bag.second ?? 0),
  };
}

function pacificOffsetMinutes(instant: Date): number {
  const parts = pacificParts(instant);
  const wallAsUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return Math.round((wallAsUtc - instant.getTime()) / 60000);
}

/** 7:00 AM Pacific as a UTC instant. The wall clock stays 7:00 through DST. */
export function pacificWallTimeToUtc(year: number, month: number, day: number, hour: number, minute: number): Date {
  const wallAsUtc = Date.UTC(year, month - 1, day, hour, minute, 0);
  let utcMs = wallAsUtc;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const next = wallAsUtc - pacificOffsetMinutes(new Date(utcMs)) * 60000;
    if (next === utcMs) break;
    utcMs = next;
  }
  return new Date(utcMs);
}

/** Quiet hours are 8:00 PM through 6:59 AM America/Los_Angeles. 7:00 AM sends. */
export function isPacificQuietHours(now: Date): boolean {
  const parts = pacificParts(now);
  const minuteOfDay = parts.hour * 60 + parts.minute;
  return minuteOfDay >= 20 * 60 || minuteOfDay < 7 * 60;
}

export function nextPacificSevenAm(now: Date): Date {
  const parts = pacificParts(now);
  const base = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
  if (parts.hour >= 7) base.setUTCDate(base.getUTCDate() + 1);
  return pacificWallTimeToUtc(base.getUTCFullYear(), base.getUTCMonth() + 1, base.getUTCDate(), 7, 0);
}

export function staffAlertText(input: Partial<EscalationFields> & { customer: string; job_number: string; missing: readonly string[]; from_bot: string; event_type?: string }): string {
  if (input.event_type && isEscalationKind(input.event_type)) {
    if (!validEscalationFields(input)) throw new Error("Invalid staff escalation.");
    return escalationText({ ...input, event_type: input.event_type } as Parameters<typeof escalationText>[0]);
  }
  return `805 ALERT | ${input.customer} | ${input.job_number} | missing: ${input.missing.join(", ")} | from ${input.from_bot}`;
}

export function isCustomerEmailEvent(eventType: string): boolean {
  const normalized = normalizeStaffAlertEvent(eventType);
  return normalized === "customer email";
}

/**
 * Specialist empty-result alerts. `specialist_empty` and `specialist no result`
 * are the same family. Sale, sold, signed, signing, signature, and accepted
 * tokens stay rejected even if they are written next to these words.
 */
export function isSpecialistEmptyEvent(eventType: string): boolean {
  const normalized = normalizeStaffAlertEvent(eventType);
  return normalized === "specialist empty" || normalized === "specialist no result";
}

function normalizeStaffAlertEvent(eventType: string): string {
  return eventType.trim().toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
}

/** Truncate on Unicode code points so a multi-unit character is not split. */
export function truncateCustomerEmailSummary(summary: string): string {
  const compact = summary.trim().replace(/\s+/g, " ");
  const chars = Array.from(compact);
  if (chars.length <= CUSTOMER_EMAIL_SUMMARY_LIMIT) return compact;
  return chars.slice(0, CUSTOMER_EMAIL_SUMMARY_LIMIT).join("").trimEnd();
}

export function createReplyCode(): string {
  let code = "";
  for (let index = 0; index < 4; index += 1) {
    code += REPLY_CODE_ALPHABET[randomInt(REPLY_CODE_ALPHABET.length)];
  }
  return code;
}

function redactAddress(value: string, address: string | null | undefined): string {
  const needle = address?.trim();
  if (!needle) return value;
  const pattern = new RegExp(needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
  return value.replace(pattern, " ").replace(/[ ]{2,}/g, " ").replace(/\s+\./g, ".").trim();
}

export function customerEmailAlertText(input: {
  customer: string;
  job_number: string;
  summary: string;
  reply_code: string;
  from_address?: string | null;
}): string {
  const summary = redactAddress(truncateCustomerEmailSummary(input.summary), input.from_address).replace(/[.]+$/u, "");
  const customer = redactAddress(input.customer, input.from_address);
  const jobNumber = redactAddress(input.job_number, input.from_address);
  return `805 CUSTOMER EMAIL | ${customer} | ${jobNumber} | They need a response. ${summary}. Reply to this text to answer them. Code: ${input.reply_code}`;
}

export function specialistEmptyAlertText(input: {
  customer: string;
  job_number: string;
  missing: readonly string[];
  from_bot: string;
  summary?: string | null;
}): string {
  const base = staffAlertText(input);
  const extra = input.summary?.trim();
  if (!extra) return base;
  const marker = ` | from ${input.from_bot}`;
  if (base.endsWith(marker)) return `${base.slice(0, -marker.length)} | ${extra}${marker}`;
  return `${base} | ${extra}`;
}

export function staffAlertSmsBody(input: {
  customer: string;
  job_number: string;
  missing: readonly string[];
  from_bot: string;
  event_type: string;
  summary?: string | null;
  reply_code?: string | null;
  from_address?: string | null;
}): string {
  if (input.event_type === STAFF_DIGEST_EVENT) {
    return input.summary?.trim() || "805 REMINDER | Backlog before go-live. No individual texts for those.";
  }
  if (isCustomerEmailEvent(input.event_type) && input.summary && input.reply_code) {
    return customerEmailAlertText({
      customer: input.customer,
      job_number: input.job_number,
      summary: input.summary,
      reply_code: input.reply_code,
      from_address: input.from_address,
    });
  }
  if (isSpecialistEmptyEvent(input.event_type)) return specialistEmptyAlertText(input);
  return staffAlertText(input);
}

/** A payment token next to a sale token is a payment alert. A sale or signing with no payment token is rejected. */
export function isSaleOrSigningEvent(eventType: string): boolean {
  const tokens = eventType.trim().toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const payment = tokens.some((token) => PAYMENT_TOKENS.has(token));
  const sale = tokens.some((token) => SALE_TOKENS.has(token));
  if (payment && sale) return false;
  if (sale || tokens.some((token) => SIGNING_TOKENS.has(token))) return true;
  return tokens.includes("accepted") && !payment;
}

export function staffAlertCountsTowardDedupe(status: string): boolean {
  return (DEDUPE_STATUSES as readonly string[]).includes(status);
}

export function staffAlertDedupeKey(input: {
  customer: string;
  job_number: string;
  missing: readonly string[];
  event_type: string;
  email_message_id?: string | null;
}): string {
  const normalize = (value: string) => value.trim().toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
  const missing = input.missing.map(normalize).filter(Boolean).sort().join("|");
  const material = [normalize(input.customer), normalize(input.job_number), missing, normalize(input.event_type)];
  if (input.email_message_id) material.push(normalize(input.email_message_id));
  return createHash("sha256").update(`staff-alert-v1\n${material.join("\n")}`, "utf8").digest("hex");
}

export function bearerToken(header: string | null): string | null {
  const match = /^Bearer\s+(\S+)\s*$/i.exec(header || "");
  return match?.[1] ?? null;
}

export function secretsMatch(provided: string, expected: string): boolean {
  const actual = createHash("sha256").update(provided, "utf8").digest();
  const wanted = createHash("sha256").update(expected, "utf8").digest();
  return timingSafeEqual(actual, wanted);
}

function explicit805TwilioPresent(env: Env): boolean {
  return Boolean(
    env.TWILIO_805_ACCOUNT_SID?.trim()
    || env.TWILIO_805_AUTH_TOKEN?.trim()
    || env.TWILIO_805_MESSAGING_SERVICE_SID?.trim()
    || env.TWILIO_805_FROM_PHONE?.trim(),
  );
}

function readExplicit805Twilio(env: Env):
  | { ok: true; accountSid: string; authToken: string; messagingServiceSid: string; fromPhone: string }
  | { ok: false; reason: string } {
  const accountSid = env.TWILIO_805_ACCOUNT_SID?.trim() || "";
  const authToken = env.TWILIO_805_AUTH_TOKEN?.trim() || "";
  const messagingServiceSid = env.TWILIO_805_MESSAGING_SERVICE_SID?.trim() || "";
  const fromPhone = toE164(env.TWILIO_805_FROM_PHONE);
  if (!accountSid || !authToken || !messagingServiceSid || !fromPhone) {
    return { ok: false, reason: "805 Twilio credentials are not configured." };
  }
  if (!/^AC[0-9a-f]{32}$/i.test(accountSid)) {
    return { ok: false, reason: "805 Twilio account is not configured." };
  }
  if (!messagingServiceSid.toUpperCase().startsWith(MESSAGING_SERVICE_PREFIX.toUpperCase())) {
    return { ok: false, reason: "805 Twilio messaging service is not configured." };
  }
  if (fromPhone === OWNER_ALERT_FROM_PHONE) {
    return { ok: false, reason: "805 Twilio sender is not allowed." };
  }
  return { ok: true, accountSid, authToken, messagingServiceSid, fromPhone };
}

/** Prefer TWILIO_805_*. When that set is unset, use the dedicated 805 voice staff account. */
export function read805StaffAlertTwilio(env: Env):
  | { ok: true; accountSid: string; authToken: string; messagingServiceSid: string; fromPhone: string }
  | { ok: false; reason: string } {
  if (explicit805TwilioPresent(env)) return readExplicit805Twilio(env);
  const voice = readAgentStaffSmsConfig(env);
  if (!voice.ok) return { ok: false, reason: "805 Twilio credentials are not configured." };
  if (voice.fromPhone === OWNER_ALERT_FROM_PHONE) return { ok: false, reason: "805 Twilio sender is not allowed." };
  return {
    ok: true,
    accountSid: voice.accountSid,
    authToken: voice.authToken,
    messagingServiceSid: voice.messagingServiceSid,
    fromPhone: voice.fromPhone,
  };
}

export function staffAlertClaimIsOpen(
  row: { claim_token: string | null; claimed_at: string | null; lease_until: string | null },
  now: Date,
): boolean {
  if (!row.claim_token) return false;
  if (row.lease_until) return Date.parse(row.lease_until) > now.getTime();
  if (row.claimed_at) return Date.parse(row.claimed_at) + STAFF_ALERT_CLAIM_LEASE_MS > now.getTime();
  return true;
}

export function staffAlertRecipients(env: Env, eventType?: string): { ok: true; phones: string[] } | { ok: false; reason: string } {
  const resolved = resolveStaffTextRecipients(env);
  const phones = eventType && isManagedStaffText(eventType)
    ? resolved.phones.filter(to => to !== dailyOwnerRecipient(env))
    : resolved.phones;
  return phones.length ? { ok: true, phones } : { ok: false, reason: "disabled" };
}

export function staffTextOpenedBeforeGoLive(row: { created_at: string; open_hours?: number | null; event_type: string }, goLiveAt: string): boolean {
  if (row.event_type === STAFF_DIGEST_EVENT || !isManagedStaffText(row.event_type)) return false;
  if (row.open_hours == null || !Number.isFinite(Number(row.open_hours))) return true;
  return Date.parse(row.created_at) - Number(row.open_hours) * 3600000 < Date.parse(goLiveAt);
}

export function dailyOwnerRecipient(env: Env) {
  return env.OWNER_RECEIPTS_ENABLED === "true" && toE164(env.MIKE_805_SALES_SMS_NUMBER) === OWNER_PHONE
    ? OWNER_PHONE : null;
}

export async function send805TwilioSms(input: Parameters<StaffAlertDeps["send"]>[0]): Promise<SmsSendResult> {
  if (!staffTextAlertsEnabled(input.env)) return { ok: false, skipped: "paused", error: "Staff text alerts are off." };
  if (!isStaffTextRecipient(input.to, input.env)) return { ok: false, skipped: "disabled", error: "Recipient is not a staff number." };
  const config = read805StaffAlertTwilio(input.env);
  if (!config.ok) return { ok: false, error: config.reason };
  const params = new URLSearchParams({
    To: input.to,
    MessagingServiceSid: config.messagingServiceSid,
    From: config.fromPhone,
  });
  if (input.body) params.set("Body", input.body);
  for (const media of input.mediaUrls || []) params.append("MediaUrl", media);
  try {
    const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${config.accountSid}/Messages.json`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${config.accountSid}:${config.authToken}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
      signal: AbortSignal.timeout(15_000),
    });
    const data = await response.json().catch(() => ({})) as { sid?: string };
    if (!response.ok || !data.sid) return { ok: false, error: `Twilio error ${response.status}` };
    return { ok: true, sid: data.sid };
  } catch {
    return { ok: false, error: "Twilio request failed" };
  }
}

type CustomerEmailDetails = {
  email_message_id: string;
  email_thread_id: string | null;
  from_address: string;
  summary: string;
  email_subject: string | null;
};

type ParsedAlert = Partial<EscalationFields> & {
  customer: string;
  job_number: string;
  missing: string[];
  from_bot: string;
  event_type: string;
  customer_email: CustomerEmailDetails | null;
  specialist_summary: string | null;
};

const CUSTOMER_EMAIL_ADDRESS = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

function rfcMessageId(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed || /[\r\n]/.test(trimmed)) return null;
  const inner = trimmed.replace(/^<|>$/g, "");
  if (!inner || /[\s<>]/.test(inner) || inner.length > 996) return null;
  return `<${inner}>`;
}

function optionalSingleLine(value: unknown, max: number): { ok: true; value: string | null } | { ok: false } {
  if (value == null || value === "") return { ok: true, value: null };
  if (typeof value !== "string") return { ok: false };
  const trimmed = value.replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
  if (!trimmed) return { ok: true, value: null };
  if (trimmed.length > max || /[\r\n]/.test(value)) return { ok: false };
  return { ok: true, value: trimmed };
}

function optionalToken(value: unknown, max: number): { ok: true; value: string | null } | { ok: false } {
  if (value == null || value === "") return { ok: true, value: null };
  if (typeof value !== "string") return { ok: false };
  const trimmed = value.trim();
  if (!trimmed) return { ok: true, value: null };
  if (trimmed.length > max || /\s/.test(trimmed)) return { ok: false };
  return { ok: true, value: trimmed };
}

function requiredText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed || null;
}

function firstText(values: unknown[]): string | null {
  for (const value of values) {
    const text = requiredText(value);
    if (text) return text;
  }
  return null;
}

function optionalStaffLine(value: unknown, max: number, label: string): { ok: true; value: string | null } | { ok: false; error: string } {
  if (value == null || value === "") return { ok: true, value: null };
  if (typeof value !== "string") return { ok: false, error: `${label} must be text.` };
  const trimmed = value.replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
  if (!trimmed) return { ok: true, value: null };
  if (trimmed.length > max) return { ok: false, error: `${label} is too long.` };
  return { ok: true, value: trimmed };
}

function specialistEmptySummary(parts: {
  specialist: string | null;
  request: string | null;
  reason: string | null;
}): string | null {
  const bits: string[] = [];
  if (parts.specialist) bits.push(`specialist: ${parts.specialist}`);
  if (parts.request) bits.push(parts.request);
  if (parts.reason) bits.push(`reason: ${parts.reason}`);
  return bits.length ? bits.join(" | ") : null;
}

function parseSpecialistEmptyExtras(record: Record<string, unknown>): { ok: true; summary: string | null } | { ok: false; error: string } {
  const specialist = optionalStaffLine(record.specialist, 80, "specialist");
  if (!specialist.ok) return specialist;
  const summary = optionalStaffLine(record.summary, 600, "summary");
  if (!summary.ok) return summary;
  const request = optionalStaffLine(record.request, 600, "request");
  if (!request.ok) return request;
  if (summary.value && request.value && summary.value !== request.value) {
    return { ok: false, error: "summary and request disagree." };
  }
  const reason = optionalStaffLine(record.reason, 200, "reason");
  if (!reason.ok) return reason;
  return {
    ok: true,
    summary: specialistEmptySummary({
      specialist: specialist.value,
      request: summary.value ?? request.value,
      reason: reason.value,
    }),
  };
}

export function parseStaffAlertBody(body: unknown): { ok: true; value: ParsedAlert } | { ok: false; error: string } {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "A JSON object is required." };
  }
  const record = body as Record<string, unknown>;
  const rawCustomer = requiredText(record.customer);
  const rawJob = requiredText(record.job_number);
  const fromBot = requiredText(record.from_bot);
  const eventType = requiredText(record.event_type) || requiredText(record.kind);
  if (record.kind && record.event_type && record.kind !== record.event_type) {
    return { ok: false, error: "kind and event_type must match." };
  }
  const specialistEvent = Boolean(eventType && isSpecialistEmptyEvent(eventType));
  const reference = specialistEvent ? firstText([record.reference, record.quote, record.quote_number]) : null;
  const customer = rawCustomer ?? (specialistEvent ? reference ?? rawJob : null);
  const jobNumber = rawJob ?? (specialistEvent ? reference ?? rawCustomer : null);
  if (!customer) {
    return { ok: false, error: specialistEvent ? "A customer or quote reference is required." : "customer is required." };
  }
  if (!jobNumber) return { ok: false, error: "job_number is required." };
  if (!fromBot) return { ok: false, error: "from_bot is required." };
  if (!eventType) return { ok: false, error: "event_type is required." };
  if (isEscalationKind(eventType)) {
    if (!validEscalationFields(record)) return { ok: false, error: "Escalations require job_id, quote_id and open_hours >= 24." };
    return { ok: true, value: {
      customer, job_number: jobNumber, from_bot: fromBot, event_type: eventType,
      missing: [escalationReason(eventType)], job_id: record.job_id as string,
      quote_id: record.quote_id as string | null, open_hours: record.open_hours as number,
      customer_email: null, specialist_summary: null,
    } };
  }
  if (!("missing" in record)) return { ok: false, error: "missing is required." };
  let missing: string[] | null = null;
  if (typeof record.missing === "string") {
    const item = record.missing.trim();
    missing = item ? [item] : null;
  } else if (Array.isArray(record.missing) && record.missing.every((item) => typeof item === "string")) {
    const items = record.missing.map((item) => item.trim()).filter(Boolean);
    missing = items.length ? items : null;
  }
  if (!missing) return { ok: false, error: "missing must be a string or an array of strings." };
  let specialistSummary: string | null = null;
  if (isSpecialistEmptyEvent(eventType)) {
    const extra = parseSpecialistEmptyExtras(record);
    if (!extra.ok) return extra;
    specialistSummary = extra.summary;
  }
  if (!isCustomerEmailEvent(eventType)) {
    return {
      ok: true,
      value: {
        customer,
        job_number: jobNumber,
        missing,
        from_bot: fromBot,
        event_type: eventType,
        customer_email: null,
        specialist_summary: specialistSummary,
      },
    };
  }
  const messageId = rfcMessageId(requiredText(record.email_message_id) || "");
  if (!requiredText(record.email_message_id)) return { ok: false, error: "email_message_id is required." };
  if (!messageId) return { ok: false, error: "email_message_id is not a message id." };
  const fromAddress = requiredText(record.from_address)?.toLowerCase() || "";
  if (!fromAddress) return { ok: false, error: "from_address is required." };
  if (!CUSTOMER_EMAIL_ADDRESS.test(fromAddress) || fromAddress.length > 320) {
    return { ok: false, error: "from_address must be an email address." };
  }
  const rawSummary = requiredText(record.summary);
  if (!rawSummary) return { ok: false, error: "summary is required." };
  const summary = truncateCustomerEmailSummary(redactAddress(rawSummary, fromAddress));
  if (!summary) return { ok: false, error: "summary is required." };
  const thread = optionalToken(record.email_thread_id, 200);
  if (!thread.ok) return { ok: false, error: "email_thread_id is invalid." };
  const subject = optionalSingleLine(record.email_subject, 180);
  if (!subject.ok) return { ok: false, error: "email_subject is invalid." };
  return {
    ok: true,
    value: {
      customer,
      job_number: jobNumber,
      missing,
      from_bot: fromBot,
      event_type: CUSTOMER_EMAIL_EVENT,
      customer_email: {
        email_message_id: messageId,
        email_thread_id: thread.value,
        from_address: fromAddress,
        summary,
        email_subject: subject.value,
      },
      specialist_summary: null,
    },
  };
}

function jsonError(status: number, error: string, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ error, ...extra }, { status });
}

async function remember(store: StaffAlertStore, row: NewStaffAlert): Promise<StaffAlertRecord> {
  try {
    return await store.insert(row);
  } catch (error) {
    console.warn("[staff-alert] log failed", error instanceof Error ? error.name : "Error");
    throw new Error("Staff alert log is unavailable.");
  }
}

function blankOutcome(
  input: ParsedAlert,
  dedupeKey: string,
  status: StaffAlertStatus,
  replyCode: string | null,
  extra: Partial<NewStaffAlert> = {},
): NewStaffAlert {
  const email = input.customer_email;
  return {
    ...(isEscalationKind(input.event_type) ? { job_id: input.job_id, quote_id: input.quote_id, open_hours: input.open_hours } : {}),
    status,
    customer: input.customer,
    job_number: input.job_number,
    missing: input.missing,
    from_bot: input.from_bot,
    event_type: input.event_type,
    dedupe_key: dedupeKey,
    deliver_at: null,
    sent_at: null,
    twilio_sids: [],
    error: null,
    claim_token: null,
    claimed_at: null,
    lease_until: null,
    email_message_id: email?.email_message_id ?? null,
    email_thread_id: email?.email_thread_id ?? null,
    from_address: email?.from_address ?? null,
    summary: email?.summary ?? input.specialist_summary,
    reply_code: email ? replyCode : null,
    recipient_phones: [],
    email_subject: email?.email_subject ?? null,
    answered_at: null,
    answered_by: null,
    ...extra,
  };
}

function alertSms(input: ParsedAlert, replyCode: string | null): string {
  return staffAlertSmsBody({
    customer: input.customer,
    job_number: input.job_number,
    missing: input.missing,
    from_bot: input.from_bot,
    event_type: input.event_type,
    summary: input.customer_email?.summary ?? input.specialist_summary,
    reply_code: replyCode,
    from_address: input.customer_email?.from_address ?? null,
  });
}

export function defaultStaffAlertDeps(): StaffAlertDeps {
  return {
    now: () => new Date(),
    env: process.env,
    store: createSupabaseStaffAlertStore(getSupabaseServiceClient()),
    send: send805TwilioSms,
    confirmStaffText: (input) => confirmEscalationSend(input, new Date(), process.env, getSupabaseServiceClient()),
  };
}

export async function handleStaffAlert(request: NextRequest, deps: StaffAlertDeps = defaultStaffAlertDeps()) {
  const expected = deps.env.STAFF_ALERT_BOT_TOKEN?.trim() || "";
  if (!expected) return jsonError(503, "Staff alert token is not configured.");
  const provided = bearerToken(request.headers.get("authorization"));
  if (!provided || !secretsMatch(provided, expected)) return jsonError(401, "Unauthorized");

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonError(400, "A JSON object is required.");
  }
  return processStaffAlert(payload, deps);
}

/** Shared authenticated-bot/cron path. Only route handlers perform authentication. */
export async function processStaffAlert(payload: unknown, deps: StaffAlertDeps, options: { queueOnly?: boolean } = {}) {
  const parsed = parseStaffAlertBody(payload);
  if (!parsed.ok) return jsonError(400, parsed.error);
  const input = parsed.value;
  if (!deps.store) return jsonError(503, "Staff alert log is unavailable.");

  if (isEscalationKind(input.event_type)) return queueStaffEscalation(input, deps, options.queueOnly);

  const replyCode = input.customer_email ? (deps.replyCode ? deps.replyCode() : createReplyCode()) : null;
  const dedupeKey = staffAlertDedupeKey({
    customer: input.customer,
    job_number: input.job_number,
    missing: input.missing,
    event_type: input.event_type,
    email_message_id: input.customer_email?.email_message_id ?? null,
  });
  if (isSaleOrSigningEvent(input.event_type)) {
    console.warn("[staff-alert] rejected", { event_type: input.event_type, job_number: input.job_number });
    try {
      const row = await remember(deps.store, blankOutcome(input, dedupeKey, "rejected", replyCode, {
        error: "Sale and contract-signing events are not texted.",
      }));
      return jsonError(422, "Sale and contract-signing events are not texted.", { status: "rejected", id: row.id });
    } catch (error) {
      return jsonError(503, error instanceof Error ? error.message : "Staff alert log is unavailable.");
    }
  }

  if (!staffTextAlertsEnabled(deps.env)) return NextResponse.json({ status: "paused" });
  const gated = staffAlertRecipients(deps.env, input.event_type);
  if (!gated.ok && gated.reason === "disabled") return NextResponse.json({ status: "disabled" });

  const since = new Date(deps.now().getTime() - DEDUPE_WINDOW_MS).toISOString();
  let recent: StaffAlertRecord | null;
  try {
    recent = await deps.store.findRecent(dedupeKey, since);
  } catch (error) {
    console.warn("[staff-alert] dedupe lookup failed", error instanceof Error ? error.name : "Error");
    return jsonError(503, "Staff alert log is unavailable.");
  }
  if (recent) {
    try {
      const row = await remember(deps.store, blankOutcome(input, dedupeKey, "deduped", replyCode));
      return NextResponse.json({ status: "deduped", id: row.id });
    } catch (error) {
      return jsonError(503, error instanceof Error ? error.message : "Staff alert log is unavailable.");
    }
  }

  const now = deps.now();
  if (isPacificQuietHours(now)) {
    const deliverAt = nextPacificSevenAm(now).toISOString();
    try {
      const row = await remember(deps.store, blankOutcome(input, dedupeKey, "held", replyCode, { deliver_at: deliverAt }));
      return NextResponse.json({ status: "held", id: row.id, deliver_at: row.deliver_at });
    } catch (error) {
      return jsonError(503, error instanceof Error ? error.message : "Staff alert log is unavailable.");
    }
  }

  const config = read805StaffAlertTwilio(deps.env);
  const recipients = staffAlertRecipients(deps.env, input.event_type);
  if (!recipients.ok && recipients.reason === "disabled") return NextResponse.json({ status: "disabled" });
  if (!config.ok || !recipients.ok) {
    const reason = config.ok === false ? config.reason : recipients.ok === false ? recipients.reason : "Staff alert is not configured.";
    try {
      const row = await remember(deps.store, blankOutcome(input, dedupeKey, "failed", replyCode, { error: reason }));
      return jsonError(503, reason, { status: "failed", id: row.id });
    } catch (error) {
      return jsonError(503, error instanceof Error ? error.message : "Staff alert log is unavailable.");
    }
  }

  const body = alertSms(input, replyCode);
  const sids: string[] = [];
  const errors: string[] = [];
  let skipped: "paused" | "disabled" | null = null;
  for (const to of recipients.phones) {
    const result = await deps.send({ to, body, env: deps.env });
    if (result.ok) sids.push(result.sid);
    else if (result.skipped) skipped = result.skipped;
    else errors.push(result.error);
  }
  if (sids.length === 0 && skipped && errors.length === 0) return NextResponse.json({ status: skipped });
  if (errors.length > 0 || sids.length !== recipients.phones.length) {
    const error = errors[0] || "Twilio did not accept the staff alert.";
    console.warn("[staff-alert] send failed", { job_number: input.job_number, error });
    try {
      const row = await remember(deps.store, blankOutcome(input, dedupeKey, "failed", replyCode, { error, twilio_sids: sids }));
      return jsonError(502, error, { status: "failed", id: row.id });
    } catch (logError) {
      return jsonError(503, logError instanceof Error ? logError.message : "Staff alert log is unavailable.");
    }
  }

  try {
    const row = await remember(deps.store, blankOutcome(input, dedupeKey, "sent", replyCode, {
      sent_at: deps.now().toISOString(),
      twilio_sids: sids,
      recipient_phones: [...recipients.phones],
    }));
    return NextResponse.json({ status: "sent", id: row.id, sids: row.twilio_sids });
  } catch (error) {
    return jsonError(503, error instanceof Error ? error.message : "Staff alert log is unavailable.");
  }
}

async function queueStaffEscalation(input: ParsedAlert, deps: StaffAlertDeps, queueOnly = false) {
  if (!deps.store?.enqueueEscalation || !deps.store.claimEscalation) return jsonError(503, "Staff escalation queue is unavailable.");
  if (!staffTextAlertsEnabled(deps.env)) return NextResponse.json({ status: "paused" });
  const recipients = staffAlertRecipients(deps.env, input.event_type);
  if (!recipients.ok && recipients.reason === "disabled") return NextResponse.json({ status: "disabled" });
  try {
    const decision = deps.confirmStaffText
      ? await deps.confirmStaffText(input)
      : await confirmEscalationSend(input, deps.now(), deps.env, getSupabaseServiceClient());
    if (decision !== "text") return NextResponse.json({ status: decision });
    const key = createHash("sha256").update(`staff-escalation-v1:${input.job_id}:${input.event_type}`).digest("hex");
    const row = await deps.store.enqueueEscalation(blankOutcome(input, key, "held", null));
    if (!row) return NextResponse.json({ status: "deduped" });
    if (queueOnly || isPacificQuietHours(deps.now())) {
      return NextResponse.json({ status: "held", id: row.id, deliver_at: row.deliver_at });
    }
    const config = read805StaffAlertTwilio(deps.env);
    if (!config.ok || !recipients.ok) {
      return jsonError(503, "Staff alert delivery is not configured.", { status: "held", id: row.id });
    }
    const claimed = await deps.store.claimEscalation(row.id);
    if (!claimed) return NextResponse.json({ status: "held", id: row.id, deliver_at: row.deliver_at });
    const delivery = await deliverClaimedStaffAlerts([claimed], deps);
    const result = await delivery.json() as { delivered?: number; failed?: number; status?: string };
    if (result.status === "paused" || result.status === "disabled") return NextResponse.json({ status: result.status, id: row.id });
    if (result.failed) return jsonError(502, "Twilio did not accept the staff alert.", { status: "failed", id: row.id });
    return NextResponse.json({ status: result.delivered ? "sent" : "held", id: row.id });
  } catch {
    return jsonError(503, "Staff escalation queue is unavailable.");
  }
}

export async function deliverHeldStaffAlerts(deps: StaffAlertDeps = defaultStaffAlertDeps(), deadline = Date.now() + 240_000) {
  if (!deps.store) return jsonError(503, "Staff alert log is unavailable.");
  if (!staffTextAlertsEnabled(deps.env)) return NextResponse.json({ status: "paused", delivered: 0, failed: 0 });
  const recipients = staffAlertRecipients(deps.env);
  if (!recipients.ok && recipients.reason === "disabled") return NextResponse.json({ status: "disabled", delivered: 0, failed: 0 });
  if (isPacificQuietHours(deps.now())) return NextResponse.json({ status: "ok", delivered: 0, failed: 0 });
  const config = read805StaffAlertTwilio(deps.env);
  if (config.ok === false) return jsonError(503, config.reason);
  if (recipients.ok === false) return jsonError(503, recipients.reason);
  let delivered = 0;
  let failed = 0;
  while (Date.now() < deadline) {
    let claimed: StaffAlertRecord[];
    try {
      claimed = await deps.store.claimDue(5);
    } catch {
      return jsonError(503, "Staff alert log is unavailable.", { delivered, failed });
    }
    const response = await deliverClaimedStaffAlerts(claimed, deps);
    const result = await response.json() as { delivered: number; failed: number };
    delivered += result.delivered;
    failed += result.failed;
    if (claimed.length < 5 || isPacificQuietHours(deps.now())) break;
  }
  return NextResponse.json({ status: "ok", delivered, failed });
}

async function deliverClaimedStaffAlerts(claimed: StaffAlertRecord[], deps: StaffAlertDeps) {
  const recipients = staffAlertRecipients(deps.env);
  if (!deps.store || !recipients.ok) return jsonError(503, "Staff alert delivery is not configured.");
  const store = deps.store;
  let delivered = 0;
  let failed = 0;
  let next = 0;
  const worker = async () => {
    while (next < claimed.length) {
      if (isPacificQuietHours(deps.now())) return;
      const row = claimed[next++];
      if (!row.claim_token) continue;
      const phones = isManagedStaffText(row.event_type)
        ? recipients.phones.filter(to => to !== dailyOwnerRecipient(deps.env))
        : recipients.phones;
      if (!phones.length || (isManagedStaffText(row.event_type) && staffTextOpenedBeforeGoLive(row, staffTextGoLiveAt(deps.env)))) {
        try {
          await store.finish(row.id, row.claim_token, {
            status: "failed",
            sent_at: null,
            twilio_sids: [],
            error: phones.length ? "Stale backlog is not texted individually." : "Replaced by daily reminder list.",
          });
        } catch (error) {
          console.warn("[staff-alert] stale release failed", error instanceof Error ? error.name : "Error");
        }
        continue;
      }
      if (isManagedStaffText(row.event_type)) {
        const budget = deps.textBudget ?? { remaining: staffTextCap(deps.env) };
        deps.textBudget = budget;
        if (budget.remaining < phones.length) continue;
        budget.remaining -= phones.length;
      }
      const body = staffAlertSmsBody(row);
      const sids: string[] = [];
      const errors: string[] = [];
      let skipped: "paused" | "disabled" | null = null;
      for (const to of phones) {
        const result = await deps.send({ to, body, env: deps.env });
        if (result.ok) sids.push(result.sid);
        else if (result.skipped) skipped = result.skipped;
        else errors.push(result.error);
      }
      if (sids.length === 0 && skipped && errors.length === 0) continue;
      try {
        if (errors.length === 0 && sids.length === phones.length) {
          const saved = await store.finish(row.id, row.claim_token, {
            status: "sent",
            sent_at: deps.now().toISOString(),
            twilio_sids: sids,
            error: null,
            recipient_phones: [...phones],
          });
          if (saved) delivered += 1;
        } else {
          await store.finish(row.id, row.claim_token, {
            status: "failed",
            sent_at: null,
            twilio_sids: sids,
            error: errors[0] || "Twilio did not accept the staff alert.",
          });
          failed += 1;
        }
      } catch (error) {
        console.warn("[staff-alert] claim finish failed", error instanceof Error ? error.name : "Error");
        failed += 1;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(5, claimed.length) }, worker));
  return NextResponse.json({ status: "ok", delivered, failed });
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" ? value as Record<string, unknown> : null;
}

function recordFromRow(value: unknown): StaffAlertRecord | null {
  const row = asRecord(value);
  if (!row || typeof row.id !== "string" || typeof row.status !== "string" || typeof row.created_at !== "string") return null;
  return {
    ...(row.job_id ? { job_id: String(row.job_id), quote_id: row.quote_id ? String(row.quote_id) : null, open_hours: Number(row.open_hours) } : {}),
    id: row.id,
    status: row.status as StaffAlertStatus,
    customer: String(row.customer ?? ""),
    job_number: String(row.job_number ?? ""),
    missing: Array.isArray(row.missing) ? row.missing.map(String) : [],
    from_bot: String(row.from_bot ?? ""),
    event_type: String(row.event_type ?? ""),
    dedupe_key: String(row.dedupe_key ?? ""),
    deliver_at: row.deliver_at ? String(row.deliver_at) : null,
    sent_at: row.sent_at ? String(row.sent_at) : null,
    twilio_sids: Array.isArray(row.twilio_sids) ? row.twilio_sids.map(String) : [],
    error: row.error ? String(row.error) : null,
    claim_token: row.claim_token ? String(row.claim_token) : null,
    claimed_at: row.claimed_at ? String(row.claimed_at) : null,
    lease_until: row.lease_until ? String(row.lease_until) : null,
    email_message_id: row.email_message_id ? String(row.email_message_id) : null,
    email_thread_id: row.email_thread_id ? String(row.email_thread_id) : null,
    from_address: row.from_address ? String(row.from_address) : null,
    summary: row.summary ? String(row.summary) : null,
    reply_code: row.reply_code ? String(row.reply_code) : null,
    recipient_phones: Array.isArray(row.recipient_phones) ? row.recipient_phones.map(String) : [],
    email_subject: row.email_subject ? String(row.email_subject) : null,
    answered_at: row.answered_at ? String(row.answered_at) : null,
    answered_by: row.answered_by ? String(row.answered_by) : null,
    created_at: row.created_at,
  };
}

export function createSupabaseStaffAlertStore(client: SupabaseClient | null): StaffAlertStore | null {
  if (!client) return null;
  return {
    async findRecent(dedupeKey, sinceIso) {
      const { data, error } = await client
        .from("crm_staff_alerts")
        .select("*")
        .eq("dedupe_key", dedupeKey)
        .gte("created_at", sinceIso)
        .in("status", [...DEDUPE_STATUSES])
        .order("created_at", { ascending: false })
        .limit(1);
      if (error) throw new Error(error.message);
      const rows = Array.isArray(data) ? data : [];
      return recordFromRow(rows[0]) ;
    },
    async insert(row) {
      const { data, error } = await client.from("crm_staff_alerts").insert(row).select("*").single();
      if (error || !data) throw new Error(error?.message || "Staff alert log is unavailable.");
      const saved = recordFromRow(data);
      if (!saved) throw new Error("Staff alert log is unavailable.");
      return saved;
    },
    async enqueueEscalation(row) {
      const { data, error } = await client.rpc("enqueue_crm_staff_escalation", { p_alert: row });
      if (error) throw new Error("Staff escalation queue is unavailable.");
      return recordFromRow(data?.[0]);
    },
    async claimEscalation(id) {
      const { data, error } = await client.rpc("claim_crm_staff_escalation", { p_id: id });
      if (error) throw new Error("Staff escalation claim is unavailable.");
      return recordFromRow(data?.[0]);
    },
    async claimDue(limit) {
      const { data, error } = await client.rpc("claim_due_crm_staff_alerts", { p_limit: limit });
      if (error) throw new Error(error.message);
      const rows = Array.isArray(data) ? data : data ? [data] : [];
      return rows.map(recordFromRow).filter((row): row is StaffAlertRecord => Boolean(row));
    },
    async finish(id, claimToken, patch) {
      const { data, error } = await client
        .from("crm_staff_alerts")
        .update(patch)
        .eq("id", id)
        .eq("claim_token", claimToken)
        .eq("status", "held")
        .select("id");
      if (error) throw new Error(error.message);
      return Array.isArray(data) && data.length > 0;
    },
    async findByReplyCode(code, phone) {
      const { data, error } = await client
        .from("crm_staff_alerts")
        .select("*")
        .eq("event_type", CUSTOMER_EMAIL_EVENT)
        .eq("status", "sent")
        .eq("reply_code", code)
        .contains("recipient_phones", [phone])
        .order("sent_at", { ascending: false })
        .limit(1);
      if (error) throw new Error(error.message);
      const rows = Array.isArray(data) ? data : [];
      return recordFromRow(rows[0]);
    },
    async findLatestOpenCustomerEmail(phone, sinceIso) {
      const { data, error } = await client
        .from("crm_staff_alerts")
        .select("*")
        .eq("event_type", CUSTOMER_EMAIL_EVENT)
        .eq("status", "sent")
        .is("answered_at", null)
        .gte("sent_at", sinceIso)
        .contains("recipient_phones", [phone])
        .order("sent_at", { ascending: false })
        .limit(1);
      if (error) throw new Error(error.message);
      const rows = Array.isArray(data) ? data : [];
      return recordFromRow(rows[0]);
    },
    async markAnswered(id, answeredBy, answeredAt) {
      const { data, error } = await client
        .from("crm_staff_alerts")
        .update({ answered_at: answeredAt, answered_by: answeredBy })
        .eq("id", id)
        .is("answered_at", null)
        .select("id");
      if (error) throw new Error(error.message);
      return Array.isArray(data) && data.length > 0;
    },
    async recordVerification(row) {
      const { error } = await client.from("crm_staff_alert_verifications").upsert({
        job_id: row.jobId,
        quote_id: row.quoteId,
        event_type: row.eventType,
        stage: row.stage,
        outcome: "unverified",
        detail: row.detail,
        dedupe_key: row.dedupeKey,
      }, { onConflict: "dedupe_key" });
      if (error) throw new Error("Staff alert verification log is unavailable.");
    },
  };
}
