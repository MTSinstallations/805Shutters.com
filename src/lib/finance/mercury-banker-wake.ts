import { createHmac } from "node:crypto";
import { CHECK_DEPOSIT_KIND, exactCents, isPlainObject, type MercuryTransactionEvent } from "@/lib/finance/mercury";

/** Optional banker wake. Unset means the webhook does not call out. */
export const MERCURY_BANKER_WAKE_URL_ENV = "MERCURY_BANKER_WAKE_URL";
export const MERCURY_BANKER_WAKE_SECRET_ENV = "MERCURY_BANKER_WAKE_SECRET";
export const MERCURY_BANKER_TEST_TOKEN_ENV = "MERCURY_BANKER_TEST_TOKEN";
export const MERCURY_BANKER_WAKE_SIGNATURE_HEADER = "X-805-Banker-Signature";

const CHECK_WAKE_STATUSES = new Set(["sent", "cleared", "failed", "reversed"]);
const CREDIT_WAKE_STATUSES = new Set(["sent", "cleared"]);
const ACCOUNT_NUMBER_KEYS = ["accountNumber", "account_number", "bankAccountNumber", "bank_account_number"] as const;
const CHECK_NUMBER_KEYS = ["checkNumber", "check_number"] as const;
const NESTED_KEYS = ["details", "checkDeposit", "check"] as const;
const LABEL_KEYS = [
  "counterpartyName",
  "counterpartyNickname",
  "bankDescription",
  "externalMemo",
  "note",
  "mercuryCategory",
  "description",
  "memo",
] as const;

export const BANKER_WAKE_KINDS = ["checkDeposit", "stripePayout", "squarePayout", "cardPayout", "otherCredit", "test"] as const;
export type BankerWakeKind = (typeof BANKER_WAKE_KINDS)[number];

export type BankerWakePayload = {
  eventType: "transaction.created" | "transaction.updated";
  transactionId: string;
  status: string;
  amount: number;
  accountLast4: string | null;
  checkNumber: string | null;
  counterpartyName: string | null;
  kind: BankerWakeKind;
};

export type BankerWakeResult = {
  status: number;
  skipped?: "unconfigured";
};

/** Thrown when the wake POST does not succeed. The message never includes the URL or secret. */
export class MercuryBankerWakeError extends Error {
  readonly status: number | null;

  constructor(status: number | null) {
    super("Mercury banker wake failed.");
    this.name = "MercuryBankerWakeError";
    this.status = status;
  }
}

function text(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

/** Last four digits of a bank account number. UUIDs and full numbers are not returned. */
export function accountLast4(value: unknown): string | null {
  if (typeof value === "number" && Number.isInteger(value) && value >= 1000 && value <= 9_999_999_999_999_999) {
    return String(value).slice(-4);
  }
  const raw = text(value);
  if (!raw || raw.includes("-")) return null;
  if (/[a-z]/i.test(raw.replace(/[x*]/gi, ""))) return null;
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 4 || digits.length > 17) return null;
  return digits.slice(-4);
}

function publishedLast4(value: string | null): string | null {
  return value && /^\d{4}$/.test(value) ? value : null;
}

function nestedValue(source: Record<string, unknown>, keys: readonly string[]): string | null {
  for (const key of keys) {
    const found = text(source[key]);
    if (found) return found.slice(0, 40);
  }
  for (const key of NESTED_KEYS) {
    const child = source[key];
    if (!isPlainObject(child)) continue;
    const found = nestedValue(child, keys);
    if (found) return found;
  }
  return null;
}

function nestedLast4(source: Record<string, unknown>): string | null {
  for (const key of ACCOUNT_NUMBER_KEYS) {
    const found = accountLast4(source[key]);
    if (found) return found;
  }
  for (const key of NESTED_KEYS) {
    const child = source[key];
    if (!isPlainObject(child)) continue;
    const found = nestedLast4(child);
    if (found) return found;
  }
  return null;
}

function labelBlob(source: Record<string, unknown>, depth = 0): string {
  if (depth > 4) return "";
  const parts: string[] = [];
  for (const key of LABEL_KEYS) {
    const found = text(source[key]);
    if (found) parts.push(found);
  }
  for (const key of NESTED_KEYS) {
    const child = source[key];
    if (!isPlainObject(child)) continue;
    const nested = labelBlob(child, depth + 1);
    if (nested) parts.push(nested);
  }
  return parts.join(" ");
}

/** Word match that does not treat a longer word, such as Squarespace, as the processor. */
function mentions(haystack: string, word: string): boolean {
  return new RegExp(`(?:^|[^a-z])${word}(?:[^a-z]|$)`, "i").test(haystack);
}

/**
 * Check deposits stay checkDeposit. Other credits are classified from Mercury's
 * counterparty, bank description, memo, and card kind. Stripe wins over Square,
 * and either processor wins over a generic card credit.
 */
export function bankerWakeKind(raw: Record<string, unknown>): BankerWakeKind {
  const mercuryKind = text(raw.kind);
  if (mercuryKind === CHECK_DEPOSIT_KIND) return "checkDeposit";
  const label = labelBlob(raw);
  if (mentions(label, "stripe")) return "stripePayout";
  if (mentions(label, "square") || /\bsq\s*\*/i.test(label)) return "squarePayout";
  if (/card\s+payout/i.test(label) || (mercuryKind !== null && !/fee/i.test(mercuryKind) && /card/i.test(mercuryKind))) {
    return "cardPayout";
  }
  return "otherCredit";
}

/**
 * Wake body for a Mercury credit the banker should see.
 * Check deposits wake on sent, cleared, failed, or reversed.
 * Other positive credits wake on sent or cleared for transaction.created and transaction.updated.
 * Pending events and debits return null. The body has no secret and no full account number.
 */
export function bankerWakeFromTransaction(event: MercuryTransactionEvent, raw: Record<string, unknown>): BankerWakePayload | null {
  if (event.type !== "transaction.created" && event.type !== "transaction.updated") return null;
  const status = text(raw.status)?.toLowerCase() ?? null;
  const cents = exactCents(raw.amount);
  if (!status || cents === null || cents <= 0) return null;
  const kind = bankerWakeKind(raw);
  const allowed = kind === "checkDeposit" ? CHECK_WAKE_STATUSES : CREDIT_WAKE_STATUSES;
  if (!allowed.has(status)) return null;
  return {
    eventType: event.type,
    transactionId: event.resourceId,
    status,
    amount: cents / 100,
    accountLast4: nestedLast4(raw),
    checkNumber: nestedValue(raw, CHECK_NUMBER_KEYS),
    counterpartyName: text(raw.counterpartyName),
    kind,
  };
}

/** Fixed wake for the test route. It is not a Mercury event and it writes nothing. */
export function buildMercuryBankerTestWake(now = new Date()): BankerWakePayload {
  return {
    eventType: "transaction.created",
    transactionId: `test-wake-${Math.floor(now.getTime() / 1000)}`,
    status: "sent",
    amount: 0.01,
    accountLast4: null,
    checkNumber: null,
    counterpartyName: "TEST WAKE DO NOT RECORD",
    kind: "test",
  };
}

function formatDollars(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

/** One line for the banker. Missing account, check, or counterparty parts are left out. */
export function bankerWakeContext(payload: BankerWakePayload): string {
  const accountLast4 = publishedLast4(payload.accountLast4);
  const parts = [
    "MERCURY BANK EVENT",
    payload.eventType,
    payload.transactionId,
    payload.status,
    formatDollars(payload.amount),
  ];
  if (accountLast4) parts.push(`acct ••${accountLast4}`);
  if (payload.checkNumber) parts.push(`check #${payload.checkNumber}`);
  if (payload.counterpartyName) parts.push(payload.counterpartyName);
  return parts.join(" | ");
}

/** `t=<unix>,v1=<hex>` HMAC-SHA256 over `timestamp + "." + raw JSON`. */
export function signMercuryBankerWake(raw: string, secret: string, now = Date.now()): string {
  const timestamp = Math.floor(now / 1000).toString();
  const digest = createHmac("sha256", secret).update(`${timestamp}.`).update(raw).digest("hex");
  return `t=${timestamp},v1=${digest}`;
}

export function bankerWakeBody(payload: BankerWakePayload): string {
  const accountLast4 = publishedLast4(payload.accountLast4);
  const published: BankerWakePayload = { ...payload, accountLast4 };
  return JSON.stringify({
    eventType: published.eventType,
    transactionId: published.transactionId,
    status: published.status,
    amount: published.amount,
    accountLast4,
    checkNumber: published.checkNumber,
    counterpartyName: published.counterpartyName,
    kind: published.kind,
    context: bankerWakeContext(published),
  });
}

function logWake(bankerWake: "ok" | "failed" | "skipped", status: number | null) {
  console.info({ bankerWake, status });
}

function failWake(status: number | null): never {
  logWake("failed", status);
  throw new MercuryBankerWakeError(status);
}

/**
 * POST the wake when both env vars are set. Missing URL or secret is a skip.
 * Throws on a failed call so the webhook can log it and still acknowledge Mercury.
 * Authorization is Bearer MERCURY_BANKER_WAKE_SECRET. The signature header stays.
 */
export async function postMercuryBankerWake(
  payload: BankerWakePayload,
  env: Record<string, string | undefined> = process.env,
  fetchImpl: typeof fetch = fetch,
): Promise<BankerWakeResult> {
  return postSignedBankerBody(bankerWakeBody(payload), env, fetchImpl);
}

/** A job met the owner's close-out rule: final balance and MTS invoice are both in. */
export type JobClosedWakePayload = {
  scopeKey: string;
  quoteNumber: string | null;
  customerName: string | null;
  contract: number;
  cogs: number;
  mtsInvoiceNumber: string | null;
  mtsInvoice: number;
  marketing: number;
  payoff: number;
  ownerDistribution: number;
  closedAt: string;
};

/** One line for the banker, read by the "805 Mercury bank event wake" routine. */
export function jobClosedWakeContext(payload: JobClosedWakePayload): string {
  return [
    "805 JOB CLOSED",
    payload.quoteNumber || payload.scopeKey,
    payload.customerName || "Customer",
    `contract ${formatDollars(payload.contract)}`,
    `COGS ${formatDollars(payload.cogs)}`,
    `MTS invoice ${payload.mtsInvoiceNumber ? `#${payload.mtsInvoiceNumber} ` : ""}${formatDollars(payload.mtsInvoice)}`,
    `marketing ${formatDollars(payload.marketing)}`,
    `payoff ${formatDollars(payload.payoff)}`,
    `owner distribution ${formatDollars(payload.ownerDistribution)}`,
  ].join(" | ");
}

export function jobClosedWakeBody(payload: JobClosedWakePayload): string {
  return JSON.stringify({ eventType: "job.closed", kind: "jobClosed", ...payload, context: jobClosedWakeContext(payload) });
}

/** Same webhook, secret and signature as the bank event wake. Moves no money. */
export async function postJobClosedWake(
  payload: JobClosedWakePayload,
  env: Record<string, string | undefined> = process.env,
  fetchImpl: typeof fetch = fetch,
): Promise<BankerWakeResult> {
  return postSignedBankerBody(jobClosedWakeBody(payload), env, fetchImpl);
}

async function postSignedBankerBody(
  raw: string,
  env: Record<string, string | undefined>,
  fetchImpl: typeof fetch,
): Promise<BankerWakeResult> {
  const url = env[MERCURY_BANKER_WAKE_URL_ENV]?.trim() || "";
  const secret = env[MERCURY_BANKER_WAKE_SECRET_ENV]?.trim() || "";
  if (!url || !secret) {
    logWake("skipped", null);
    return { status: 0, skipped: "unconfigured" };
  }
  let target: URL;
  try {
    target = new URL(url);
  } catch {
    failWake(null);
  }
  if (target.protocol !== "https:" && target.protocol !== "http:") {
    failWake(null);
  }
  let response: Response;
  try {
    response = await fetchImpl(target, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        Authorization: `Bearer ${secret}`,
        [MERCURY_BANKER_WAKE_SIGNATURE_HEADER]: signMercuryBankerWake(raw, secret),
      },
      body: raw,
      redirect: "error",
      signal: AbortSignal.timeout(5_000),
    });
  } catch {
    failWake(null);
  }
  if (!response.ok) failWake(response.status);
  logWake("ok", response.status);
  return { status: response.status };
}
