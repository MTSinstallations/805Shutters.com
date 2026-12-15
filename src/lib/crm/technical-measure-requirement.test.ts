import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isMeasureNeededJob, measureNeededLabel } from "./measure-needed-state";
import {
  requiresTechnicalMeasure,
  signedContractPacketReadyToOrder,
  technicalMeasureWaiverTitle,
} from "./technical-measure-requirement";

const waiver = {
  required: false,
  recorded_at: "2026-12-14T18:00:00.000Z",
  source: "owner",
  via: "phone",
  words: "customer already measured",
};

describe("requiresTechnicalMeasure", () => {
  it("requires a measure when the flag is absent", () => {
    expect(requiresTechnicalMeasure(undefined)).toBe(true);
    expect(requiresTechnicalMeasure(null)).toBe(true);
    expect(requiresTechnicalMeasure({})).toBe(true);
    expect(requiresTechnicalMeasure({ meta: null })).toBe(true);
    expect(requiresTechnicalMeasure({ meta: {} })).toBe(true);
    expect(requiresTechnicalMeasure({ meta: { measure_needed: { status: "needed" } } })).toBe(true);
  });

  it("requires a measure when required is true", () => {
    expect(requiresTechnicalMeasure({ meta: { technical_measure: { required: true } } })).toBe(true);
  });

  it("skips a measure only when required is exactly false", () => {
    expect(requiresTechnicalMeasure({ meta: { technical_measure: waiver } })).toBe(false);
    expect(requiresTechnicalMeasure({ meta: { technical_measure: { required: false } } })).toBe(false);
  });

  it("requires a measure when the flag is null or malformed", () => {
    expect(requiresTechnicalMeasure({ meta: { technical_measure: null } })).toBe(true);
    expect(requiresTechnicalMeasure({ meta: { technical_measure: "false" } })).toBe(true);
    expect(requiresTechnicalMeasure({ meta: { technical_measure: [] } })).toBe(true);
    expect(requiresTechnicalMeasure({ meta: { technical_measure: { required: "false" } } })).toBe(true);
    expect(requiresTechnicalMeasure({ meta: { technical_measure: { required: 0 } } })).toBe(true);
    expect(requiresTechnicalMeasure({ meta: { technical_measure: { required: null } } })).toBe(true);
  });

  it("builds a tooltip from the recorded words without inventing a note", () => {
    expect(technicalMeasureWaiverTitle({ meta: { technical_measure: waiver } })).toBe(
      '"customer already measured" · 2026-12-14T18:00:00.000Z · via phone · source owner',
    );
    expect(technicalMeasureWaiverTitle({ meta: { technical_measure: { required: false } } })).toBeUndefined();
    expect(technicalMeasureWaiverTitle({ meta: {} })).toBeUndefined();
  });
});

describe("technical measure gates", () => {
  const waived = { meta: { technical_measure: { required: false }, measure_needed: { status: "needed" } } };

  it("does not count or label a waived sold job as needing a measure", () => {
    expect(isMeasureNeededJob({ status: "sold", meta: { measure_needed: { status: "needed" } } })).toBe(true);
    expect(isMeasureNeededJob({ status: "sold", ...waived })).toBe(false);
    expect(measureNeededLabel(waived)).toBe("No technical measure required");
    expect(measureNeededLabel({ meta: { measure_needed: { status: "needed" } } })).toBe("Measure needed");
  });

  it("shows a no-technical-measure badge on the job detail page", () => {
    const source = readFileSync("src/components/crm/JobRecordDetail.tsx", "utf8");
    expect(source).toContain('title={technicalMeasureWaiverTitle(item.job)}>No technical measure required');
    expect(source).toContain("requiresTechnicalMeasure(item.job)");
  });

  it("releases a signed-contract packet that was waiting on a measure once the job is waived", () => {
    expect(signedContractPacketReadyToOrder("no_measure", { meta: {} })).toBe(true);
    expect(signedContractPacketReadyToOrder("measure_required", { meta: {} })).toBe(false);
    expect(signedContractPacketReadyToOrder("measure_required", waived)).toBe(true);
    expect(signedContractPacketReadyToOrder("awaiting_measure", waived)).toBe(false);
    expect(signedContractPacketReadyToOrder(undefined, waived)).toBe(false);
  });
});
