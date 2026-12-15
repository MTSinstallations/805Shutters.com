import { describe, expect, it } from "vitest";
import {
  INSTALLER_FORM_RECIPIENT,
  installerHandoffWithoutSubmittedMeasure,
  buildNoMeasureInstallerFormHandoff,
  buildInstallerFormEmail,
  buildInstallerFormPdf,
  calculateInstallerCod,
  installerFormDeliveryComplete,
  installerWorkflowFromMeta,
  type InstallerFormRow,
} from "./installer-forms";
import { pendingInstallationHandoffDeliveryState } from "./installation-handoff";
import { DEFAULT_INSTALLER_PACKET_RECIPIENTS } from "./installer-delivery-outbox";

it("uses the no-measure installer handoff when the job is waived or already marked not needed", () => {
  expect(installerHandoffWithoutSubmittedMeasure(null)).toBe(false);
  expect(installerHandoffWithoutSubmittedMeasure({ meta: {} })).toBe(false);
  expect(installerHandoffWithoutSubmittedMeasure({ meta: { measure_needed: { status: "needed" } } })).toBe(false);
  expect(installerHandoffWithoutSubmittedMeasure({ meta: { measure_needed: { status: "not_needed" } } })).toBe(true);
  expect(installerHandoffWithoutSubmittedMeasure({
    meta: { technical_measure: { required: false }, measure_needed: { status: "needed" } },
  })).toBe(true);
  expect(installerHandoffWithoutSubmittedMeasure({ meta: { technical_measure: { required: "false" } } })).toBe(false);
});

it("keeps the technical-measure handoff on its existing inbox", () => {
  expect(INSTALLER_FORM_RECIPIENT).toBe("wcbot@mail.grokbot.com");
  expect(DEFAULT_INSTALLER_PACKET_RECIPIENTS).toEqual([
    "mtsinstallations@gmail.com",
    "mtsshutters@mail.grokbot.com",
  ]);
});

describe("installer COD adjustment", () => {
  it("withholds half of each unique not-installed line item", () => {
    expect(calculateInstallerCod(
      1800,
      [{ id: "a", lineTotal: 1000 }, { id: "b", lineTotal: 600 }, { id: "c", lineTotal: 2000 }],
      [
        { lineId: "a", notInstalled: true },
        { lineId: "a", notInstalled: true },
        { lineId: "b", notInstalled: false },
      ],
    )).toEqual({ withheld: 500, adjusted: 1300 });
  });

  it("never produces a negative COD", () => {
    expect(calculateInstallerCod(
      300,
      [{ id: "a", lineTotal: 1000 }],
      [{ lineId: "a", notInstalled: true }],
    )).toEqual({ withheld: 500, adjusted: 0 });
  });
});

describe("805 Shutters Installation Form PDF", () => {
  it("contains customer, remaining balance, and line-item details without line-item prices", () => {
    const form: InstallerFormRow = {
      id: "form-1",
      quote_id: "quote-1",
      job_id: "job-1",
      public_token: "secret",
      status: "sent",
      customer_snapshot: {
        name: "Jane Customer",
        address: "123 Main Street",
        phone: "805-555-0101",
        email: "jane@example.com",
        quoteNumber: "805-0200",
      },
      line_snapshot: [{
        id: "line-1",
        room: "Living Room",
        productName: "Plantation Shutter",
        styleName: "Woodlore Plus",
        options: ["Width x Height: 36 x 48", "Color: Silk White"],
        quantity: 1,
        lineTotal: 1234.56,
      }],
      cod_original: 1500,
      cod_adjusted: 1500,
      cod_withheld: 0,
      issues: [],
      accepted: false,
      signer_name: null,
      signed_at: null,
      meta: {
        customer_balance: {
          schema: "805_installer_customer_balance_v1",
          contract_id: "contract-1",
          contract_total: 4_000,
          recorded_payments_total: 2_500,
          payment_record_count: 1,
          credits_in_total: 0,
          credits_out_total: 0,
          remaining_customer_balance: 1_500,
          contract_signed_at: "2026-07-30T12:00:00.000Z",
          calculated_at: "2026-07-30T13:00:00.000Z",
        },
      },
    };
    const raw = buildInstallerFormPdf(form, "https://805shutters.com/installer-form/secret").toString("latin1");
    expect(raw).toContain("805 SHUTTERS INSTALLATION FORM");
    expect(raw).toContain("Living Room");
    expect(raw).toContain("Width x Height: 36 x 48");
    expect(raw).toContain("JOB OUTCOME");
    expect(raw).toContain("Open the editable technician workflow");
    expect(raw).toContain("REMAINING CUSTOMER BALANCE: $1,500.00");
    expect(raw).not.toContain("1234.56");
    expect(raw).not.toContain("1500.00");
  });

  it("refuses to build or email an installer form without a verified balance", () => {
    const form = {
      id: "form-1",
      quote_id: "quote-1",
      job_id: "job-1",
      public_token: "secret",
      status: "sent",
      customer_snapshot: {
        name: "Jane Customer",
        address: null,
        phone: null,
        email: null,
        quoteNumber: "805-0200",
      },
      line_snapshot: [],
      cod_original: 0,
      cod_adjusted: 0,
      cod_withheld: 0,
      issues: [],
      accepted: false,
      signer_name: null,
      signed_at: null,
      meta: {},
    } satisfies InstallerFormRow;
    expect(() => buildInstallerFormPdf(form, "https://805shutters.com/installer-form/secret"))
      .toThrow("missing a verified current customer balance");
    expect(() => buildInstallerFormEmail(form, "https://805shutters.com/installer-form/secret"))
      .toThrow("missing a verified current customer balance");
  });
});

describe("editable installer workflow state", () => {
  it("loads a persisted technician outcome and revision", () => {
    expect(installerWorkflowFromMeta({
      status: "partially_installed",
      issues: [{ lineId: "line-1", notInstalled: true, details: "Missing bracket" }],
      meta: {
        workflow: {
          outcome: "incomplete",
          reasonCode: "missing_product",
          notes: "Return with replacement bracket.",
          revision: 3,
          updatedAt: "2026-07-27T01:00:00.000Z",
        },
      },
    })).toEqual({
      outcome: "incomplete",
      reasonCode: "missing_product",
      notes: "Return with replacement bracket.",
      revision: 3,
      updatedAt: "2026-07-27T01:00:00.000Z",
    });
  });

  it("falls back safely for pre-workflow installer rows", () => {
    expect(installerWorkflowFromMeta({
      status: "partially_installed",
      issues: [{ lineId: "line-1", notInstalled: true, details: "" }],
      meta: {},
    }).outcome).toBe("partially_completed");
  });
});

describe("installer-form installation handoff", () => {
  const form = {
    id: "10000000-0000-4000-8000-000000000003",
    created_at: "2026-07-30T14:15:00.000-07:00",
    quote_id: "10000000-0000-4000-8000-000000000004",
    job_id: "10000000-0000-4000-8000-000000000002",
    public_token: "secret",
    status: "sent",
    customer_snapshot: {
      name: "Jane Customer",
      address: "123 Main Street",
      phone: null,
      email: null,
      quoteNumber: "805-0200",
    },
    line_snapshot: [
      {
        id: "line-1",
        room: "Living Room",
        productName: "Roller Shade",
        styleName: "Solar",
        options: [],
        quantity: 2,
        lineTotal: 1000,
      },
      {
        id: "line-2",
        room: "Patio",
        productName: "Motorized Drapery Track",
        styleName: "Track",
        options: [],
        quantity: 1,
        lineTotal: 500,
      },
    ],
    cod_original: 1500,
    cod_adjusted: 1500,
    cod_withheld: 0,
    issues: [],
    accepted: false,
    signer_name: null,
    signed_at: null,
    sent_at: "2026-07-30T14:16:00.000-07:00",
    meta: {},
  } satisfies InstallerFormRow;

  it("derives physical openings and drapery while retaining UUID-only lineage", () => {
    const handoff = buildNoMeasureInstallerFormHandoff(
      form,
      "10000000-0000-4000-8000-000000000001",
    );
    expect(handoff.payload).toMatchObject({
      handoffKind: "no_measure",
      sourceCustomerId: "10000000-0000-4000-8000-000000000001",
      sourceJobId: form.job_id,
      sourceDocumentId: form.id,
      distinctPhysicalWindowOpenings: 3,
      hasDrapery: true,
    });
    expect(handoff.canonicalJson).not.toContain("Jane Customer");
    expect(handoff.canonicalJson).not.toContain("123 Main Street");
  });

  it("does not claim canonical handoff files are attached to the independent base email", () => {
    const base = {
      ...form,
      meta: {
        ...form.meta,
        customer_balance: {
          schema: "805_installer_customer_balance_v1",
          contract_id: "contract-1",
          contract_total: 1500,
          recorded_payments_total: 0,
          payment_record_count: 0,
          credits_in_total: 0,
          credits_out_total: 0,
          remaining_customer_balance: 1500,
          contract_signed_at: "2026-07-30T12:00:00.000Z",
          calculated_at: "2026-07-30T13:00:00.000Z",
        },
        installation_handoff: pendingInstallationHandoffDeliveryState(
          buildNoMeasureInstallerFormHandoff(form, "10000000-0000-4000-8000-000000000001"),
        ),
      },
    };
    expect(buildInstallerFormEmail(base, "https://805shutters.com/installer-form/secret").text)
      .not.toContain("canonical JSON handoff");
  });

  it("suppresses the base retry after accepted delivery while leaving handoff pending", () => {
    const handoff = buildNoMeasureInstallerFormHandoff(
      form,
      "10000000-0000-4000-8000-000000000001",
    );
    const pending = pendingInstallationHandoffDeliveryState(handoff);
    expect(installerFormDeliveryComplete({
      ...form,
      meta: { installation_handoff: pending },
    })).toBe(true);
    expect(installerFormDeliveryComplete({
      ...form,
      meta: {
        installation_handoff: {
          ...pending,
          status: "sent",
          sent_at: "2026-07-30T14:17:00.000-07:00",
        },
      },
    })).toBe(true);
  });
});
