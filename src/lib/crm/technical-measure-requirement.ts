/**
 * Some jobs are explicitly exempt from a technical measure.
 * crm_jobs.meta.technical_measure = { required: false, recorded_at, source, via, words }
 * is written by another process. Absent or malformed flags keep today's behavior:
 * the job still requires a technical measure.
 */

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

export function technicalMeasureFlag(meta: unknown): Record<string, unknown> | null {
  return record(record(meta)?.technical_measure);
}

/** False only when meta.technical_measure.required is exactly false. */
export function requiresTechnicalMeasure(job: { meta?: unknown } | null | undefined): boolean {
  return technicalMeasureFlag(job?.meta)?.required !== false;
}

export function technicalMeasureWaiverTitle(job: { meta?: unknown } | null | undefined): string | undefined {
  const flag = technicalMeasureFlag(job?.meta);
  if (!flag || flag.required !== false) return undefined;
  const text = (key: string) => typeof flag[key] === "string" ? flag[key].trim() : "";
  const words = text("words");
  const parts = [
    words ? `"${words}"` : "",
    text("recorded_at"),
    text("via") ? `via ${text("via")}` : "",
    text("source") ? `source ${text("source")}` : "",
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : undefined;
}

/**
 * Signed-contract manufacturer packets are ready to order when no measure was
 * required, including a job later flagged technical_measure.required === false.
 * Any other stored measure status stays held.
 */
export function signedContractPacketReadyToOrder(
  measureStatus: unknown,
  job: { meta?: unknown } | null | undefined,
): boolean {
  if (measureStatus === "no_measure") return true;
  return measureStatus === "measure_required" && !requiresTechnicalMeasure(job);
}
