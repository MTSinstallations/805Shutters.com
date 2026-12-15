import type { CrmJob, CrmQuote } from "@/lib/crm/types";
import { requiresTechnicalMeasure } from "@/lib/crm/technical-measure-requirement";

export const MEASURE_NEEDED_META_KEY = "measure_needed";

export type CrmMeasureNeededStatus = "needed" | "not_needed" | "measured";
export type TechnicalMeasureDecision = Extract<CrmMeasureNeededStatus, "needed" | "not_needed">;

export type CrmMeasureNeededMeta = {
  status?: CrmMeasureNeededStatus;
  requested_at?: string | null;
  requested_by?: string | null;
  request_source?: string | null;
  measured_at?: string | null;
  measured_by?: string | null;
  mts_job_id?: string | null;
  mts_job_number?: string | null;
  mts_sync_status?: "created" | "existing" | "skipped" | "error" | null;
  mts_sync_error?: string | null;
  last_mts_sync_attempt_at?: string | null;
  form_id?: string | null;
  form_status?: "draft" | "awaiting_signature" | "submitted" | null;
  schedule_status?: "unscheduled" | "scheduled" | null;
  scheduled_at?: string | null;
  scheduled_by?: string | null;
  scheduled_start_at?: string | null;
  scheduled_end_at?: string | null;
  calendar_event_id?: string | null;
};

export function objectMeta(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

export function getMeasureNeededMeta(meta: unknown): CrmMeasureNeededMeta {
  return objectMeta(objectMeta(meta)[MEASURE_NEEDED_META_KEY]) as CrmMeasureNeededMeta;
}

export function isMeasureNeededJob(job: Pick<CrmJob, "meta" | "status">) {
  return requiresTechnicalMeasure(job) && job.status === "sold" && getMeasureNeededMeta(job.meta).status === "needed";
}

export function isTechnicalMeasureDecision(value: unknown): value is TechnicalMeasureDecision {
  return value === "needed" || value === "not_needed";
}

export function technicalMeasureSmsLine(_status?: CrmMeasureNeededStatus | null): string | null {
  return null;
}

export function measureNeededLabel(job: Pick<CrmJob, "meta">) {
  if (!requiresTechnicalMeasure(job)) return "No technical measure required";
  const measure = getMeasureNeededMeta(job.meta);
  if (measure.status === "needed") {
    if (measure.schedule_status === "scheduled" && measure.scheduled_start_at) {
      const start = new Date(measure.scheduled_start_at);
      if (Number.isFinite(start.getTime())) {
        return `Measure scheduled ${new Intl.DateTimeFormat("en-US", {
          timeZone: "America/Los_Angeles",
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
        }).format(start)}`;
      }
    }
    if (measure.form_status === "awaiting_signature") return "Measure awaiting customer signature";
    if (measure.form_status === "draft") return "Measure form in progress";
    return measure.mts_job_number ? `Measure needed - MTS ${measure.mts_job_number}` : "Measure needed";
  }
  if (measure.status === "not_needed") return "No measure needed";
  if (measure.status === "measured") return "Measured";
  return "No measure flag";
}

export function isJessicaOwner(value: unknown) {
  return String(value || "").trim().toLowerCase().includes("jessica");
}

export function shouldRequestMeasureForSoldJessicaJob(job: Pick<CrmJob, "sales_owner">, quote?: Pick<CrmQuote, "sold_by"> | null) {
  return isJessicaOwner(job.sales_owner) || isJessicaOwner(quote?.sold_by);
}
