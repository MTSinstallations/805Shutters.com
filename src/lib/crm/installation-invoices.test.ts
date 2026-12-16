import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_INSTALLATION_INVOICE_MAILBOX,
  InstallationInvoiceCandidate,
  buildInstallationInvoiceGmailQuery,
  buildCompletedServiceReportWorkflowPatches,
  buildInstallationInvoiceWorkflowPatches,
  extractCompletedServiceReportDetails,
  extractInstallationInvoiceDetails,
  hasInstallationInvoiceGmailAuth,
  isInstallationInvoiceReplay,
  matchInstallationInvoiceToCandidate,
  matchInstallationInvoiceToTargetCandidate,
  normalizeInstallationInvoiceMailbox,
  resolveInstallationInvoiceGmailQuery,
  normalizeCustomerName
} from "@/lib/crm/installation-invoices";

const gmailAuthEnvKeys = [
  "GMAIL_805_CLIENT_ID",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CALENDAR_CLIENT_ID",
  "GMAIL_805_CLIENT_SECRET",
  "GOOGLE_CLIENT_SECRET",
  "GOOGLE_CALENDAR_CLIENT_SECRET",
  "GMAIL_805_REFRESH_TOKEN",
  "GMAIL_REFRESH_TOKEN",
  "GOOGLE_CALENDAR_REFRESH_TOKEN",
  "GMAIL_ACCESS_TOKEN_BROKER_URL",
  "INSTALLATION_INVOICE_GMAIL_ACCESS_TOKEN_BROKER_URL",
  "GMAIL_ACCESS_TOKEN_BROKER_SECRET",
  "INSTALLATION_INVOICE_GMAIL_ACCESS_TOKEN_BROKER_SECRET"
];

function clearGmailAuthEnv() {
  for (const key of gmailAuthEnvKeys) vi.stubEnv(key, "");
}

afterEach(() => {
  vi.unstubAllEnvs();
});

function candidate(overrides: Partial<InstallationInvoiceCandidate> = {}): InstallationInvoiceCandidate {
  return {
    source: "entry",
    customerName: "Victoria Norman",
    jobId: "job-1",
    quoteId: "quote-1",
    entryId: "entry-1",
    totalAmount: 5000,
    cogsAmount: 2000,
    salesOwner: "jessica",
    soldDate: "2026-06-19",
    existingInstallationAmount: 0,
    existingInstallationMatchStatus: "unmatched",
    quoteNumber: "805-0001",
    mtsJobNumbers: [],
    ...overrides
  };
}

describe("installation invoice mailbox", () => {
  it("defaults the MTS invoice puller to the 805 Shutters Gmail inbox", () => {
    const query = buildInstallationInvoiceGmailQuery(DEFAULT_INSTALLATION_INVOICE_MAILBOX);

    expect(DEFAULT_INSTALLATION_INVOICE_MAILBOX).toBe("805shutters@gmail.com");
    expect(query).toContain("to:805shutters@gmail.com");
    expect(query).toContain('"MTS Installations"');
    expect(query).toContain('"Service Report"');
  });

  it("treats the old installation invoice inbox as stale config", () => {
    const mailbox = normalizeInstallationInvoiceMailbox("805@805shutters.com");
    const query = resolveInstallationInvoiceGmailQuery(
      mailbox,
      'to:805@805shutters.com newer_than:30d (invoice OR "amount due")'
    );

    expect(mailbox).toBe("805shutters@gmail.com");
    expect(query).toContain("to:805shutters@gmail.com");
    expect(query).not.toContain("to:805@805shutters.com");
  });
});

describe("installation invoice Gmail auth config", () => {
  it("accepts direct Gmail OAuth credentials", () => {
    clearGmailAuthEnv();
    vi.stubEnv("GMAIL_805_CLIENT_ID", "client");
    vi.stubEnv("GMAIL_805_CLIENT_SECRET", "secret");
    vi.stubEnv("GMAIL_805_REFRESH_TOKEN", "refresh");

    expect(hasInstallationInvoiceGmailAuth()).toBe(true);
  });

  it("accepts a protected access-token broker", () => {
    clearGmailAuthEnv();
    vi.stubEnv("GMAIL_ACCESS_TOKEN_BROKER_URL", "https://example.test/gmail-token");
    vi.stubEnv("GMAIL_ACCESS_TOKEN_BROKER_SECRET", "broker-secret");

    expect(hasInstallationInvoiceGmailAuth()).toBe(true);
  });

  it("rejects incomplete auth config", () => {
    clearGmailAuthEnv();
    vi.stubEnv("GMAIL_805_CLIENT_ID", "client");
    vi.stubEnv("GMAIL_ACCESS_TOKEN_BROKER_URL", "https://example.test/gmail-token");

    expect(hasInstallationInvoiceGmailAuth()).toBe(false);
  });
});

describe("installation invoice extraction", () => {
  it("extracts the labeled final invoice amount and invoice number", () => {
    const extracted = extractInstallationInvoiceDetails({
      subject: "Invoice #MTS-1048 for Victoria Norman",
      body: "Customer: Victoria Norman\nFinal invoice amount: $1,250.00\nThank you"
    });

    expect(extracted.customerName).toBe("Victoria Norman");
    expect(extracted.invoiceAmount).toBe(1250);
    expect(extracted.invoiceNumber).toBe("MTS-1048");
    expect(extracted.amountConfidence).toBeGreaterThan(0.9);
  });

  it("uses a single standalone currency amount with lower confidence", () => {
    const extracted = extractInstallationInvoiceDetails({
      subject: "Install invoice for Victoria Norman",
      body: "Please reconcile $875.50 for this install."
    });

    expect(extracted.invoiceAmount).toBe(875.5);
    expect(extracted.amountConfidence).toBe(0.75);
  });

  it("extracts the customer name from QuickBooks invoice PDF text", () => {
    const extracted = extractInstallationInvoiceDetails({
      subject: "Invoice 955472023 from MTS Installations Inc",
      body: "$1,588.27",
      attachmentText:
        "Customer Name: Brian Knoll (Knoll psychiatry)\nTechnician: Danny Ruiz\nService Type: Installation"
    });

    expect(extracted.customerName).toBe("Brian Knoll (Knoll psychiatry)");
    expect(extracted.invoiceAmount).toBe(1588.27);
  });

  it("prefers the QuickBooks greeting customer over invoice boilerplate locations", () => {
    const extracted = extractInstallationInvoiceDetails({
      subject: "Invoice 311657887 from MTS Installations Inc",
      body:
        "Your invoice is ready! BALANCE DUE$90.00 0% APR as low as $16/mo. " +
        "Dear Ken Hill, Here's your invoice! Thanks for your business. New Mexico"
    });

    expect(extracted.customerName).toBe("Ken Hill");
    expect(extracted.invoiceAmount).toBe(90);
    expect(extracted.invoiceNumber).toBe("311657887");
  });

  it("extracts the stable MTS job number from the verified QuickBooks note format", () => {
    const extracted = extractInstallationInvoiceDetails({
      subject: "Invoice 874871051 from MTS Installations Inc",
      attachmentText: "Customer Name: Karen Aquiar\nService Type: Installation\nNote to customer\nJob #4623-9854 - installation"
    });

    expect(extracted.customerName).toBe("Karen Aquiar");
    expect(extracted.invoiceNumber).toBe("874871051");
    expect(extracted.mtsJobNumber).toBe("4623-9854");
  });

  it("extracts completed service reports as completion signals, not installer invoices", () => {
    const report = extractCompletedServiceReportDetails({
      subject: "MTS Installations & Repairs Service Report - COMPLETE",
      attachmentText:
        "MTS INSTALLATIONS & REPAIRS\n" +
        "Service Report\n" +
        "COMPLETE\n" +
        "Job # 4623-5900\n" +
        "Work reported complete\n" +
        "CUSTOMER\n" +
        "Clarissa Palomaria\n" +
        "ADDRESS\n" +
        "7182 Camino Las Ramblas camarillo CA\n" +
        "PHONE\n" +
        "7143290858\n" +
        "REPORT DATE\n" +
        "Wednesday, July 1, 2026\n" +
        "CUSTOMER SIGN-OFF\n" +
        "Recorded on July 1, 2026\n" +
        "Payment method: Check | COD collected/due: $1,507.50 | Original COD: $1,507.50"
    });

    expect(report.isCompletedServiceReport).toBe(true);
    expect(report.customerName).toBe("Clarissa Palomaria");
    expect(report.jobNumber).toBe("4623-5900");
    expect(report.codAmount).toBe(1507.5);
    expect(report.paymentMethod).toBe("Check");
    expect(report.confidence).toBeGreaterThan(0.9);
  });
});

describe("installation invoice customer matching", () => {
  it("normalizes punctuation and spacing for full-name matching", () => {
    expect(normalizeCustomerName("  Victoria   O'Norman-Smith ")).toBe("victoria o norman smith");
  });

  it("matches an invoice to one clear bookkeeping row by full customer name", () => {
    const match = matchInstallationInvoiceToCandidate({
      text: "Invoice #9\nCustomer: Victoria Norman\nTotal due: $100.00",
      candidates: [candidate(), candidate({ customerName: "Victor Norton", entryId: "entry-2" })]
    });

    expect(match.status).toBe("matched");
    expect(match.candidate?.entryId).toBe("entry-1");
    expect(match.confidence).toBeGreaterThan(0.9);
  });

  it("uses an authenticated contract identifier to confirm a unique name match", () => {
    const match = matchInstallationInvoiceToCandidate({
      text: "Customer Name: Karen Aquiar\nJob #4623-9854 - installation",
      extractedCustomerName: "Karen Aquiar",
      contractNumber: "805-0039",
      mtsJobNumber: "4623-9854",
      candidates: [candidate({ customerName: "Karen Aquiar", quoteNumber: "805-0039", mtsJobNumbers: ["4623-9854"] })]
    });

    expect(match.status).toBe("matched");
    expect(match.candidate?.quoteNumber).toBe("805-0039");
  });

  it("does not require an MTS job mapping for a straightforward unique name match", () => {
    const match = matchInstallationInvoiceToCandidate({
      text: "Customer Name: Karen Aquiar\nJob #4623-9854 - installation",
      extractedCustomerName: "Karen Aquiar",
      mtsJobNumber: "4623-9854",
      candidates: [candidate({ customerName: "Karen Aquiar", quoteNumber: "805-0039", mtsJobNumbers: [] })]
    });

    expect(match.status).toBe("matched");
    expect(match.reason).toContain("unique customer name");
  });

  it("requires review when a unique name conflicts with the stable identifier", () => {
    const match = matchInstallationInvoiceToCandidate({
      text: "Customer Name: Karen Aquiar\nJob #4623-9854 - installation",
      extractedCustomerName: "Karen Aquiar",
      contractNumber: "805-0099",
      candidates: [candidate({ customerName: "Karen Aquiar", quoteNumber: "805-0039" })]
    });

    expect(match.status).toBe("needs_review");
  });

  it("matches a CRM customer from the customer name printed in the invoice PDF", () => {
    const extracted = extractInstallationInvoiceDetails({
      subject: "Invoice 955472023 from MTS Installations Inc",
      body: "$1,588.27",
      attachmentText:
        "Customer Name: Brian Knoll (Knoll psychiatry)\nTechnician: Danny Ruiz\nService Type: Installation"
    });
    const match = matchInstallationInvoiceToCandidate({
      text: extracted.text,
      extractedCustomerName: extracted.customerName,
      candidates: [
        candidate({ customerName: "Brian Knoll", entryId: "entry-brian", quoteId: "quote-brian" }),
        candidate({ customerName: "Brian Knox", entryId: "entry-knox", quoteId: "quote-knox" })
      ]
    });

    expect(match.status).toBe("matched");
    expect(match.candidate?.entryId).toBe("entry-brian");
  });

  it("matches a common first-name alias when the last name matches", () => {
    const extracted = extractInstallationInvoiceDetails({
      subject: "Invoice 311657887 from MTS Installations Inc",
      body: "BALANCE DUE$90.00 Dear Ken Hill, Here's your invoice!"
    });
    const match = matchInstallationInvoiceToCandidate({
      text: extracted.text,
      extractedCustomerName: extracted.customerName,
      candidates: [candidate({ customerName: "Kenneth Hill", entryId: "entry-ken", quoteId: "quote-ken" })]
    });

    expect(match.status).toBe("matched");
    expect(match.candidate?.entryId).toBe("entry-ken");
  });

  it("requires review when two customer rows are too close to call", () => {
    const match = matchInstallationInvoiceToCandidate({
      text: "Install invoice for Victoria Norman\nAmount due: $100.00",
      candidates: [
        candidate({ entryId: "entry-1" }),
        candidate({ entryId: "entry-2", quoteId: "quote-2" })
      ]
    });

    expect(match.status).toBe("needs_review");
    expect(match.reason).toContain("Ambiguous");
  });

  it("uses selected customer context for trusted QuickBooks invoices when the install amount matches", () => {
    const extracted = extractInstallationInvoiceDetails({
      subject: "Invoice 177662906 from MTS Installations Inc",
      body: "Your invoice is ready! BALANCE DUE$90.00 Dear Ken Hill, Here's your invoice!"
    });
    const match = matchInstallationInvoiceToTargetCandidate({
      subject: "Invoice 177662906 from MTS Installations Inc",
      from: "MTS Installations Inc <quickbooks@notification.intuit.com>",
      extraction: extracted,
      target: { customerName: "Kristen Tranquada", quoteId: "quote-kristen", existingInstallationAmount: 90 },
      candidates: [
        candidate({
          customerName: "Kristen Tranquada",
          entryId: "entry-kristen",
          quoteId: "quote-kristen",
          existingInstallationAmount: 90
        }),
        candidate({ customerName: "Ken Hill", entryId: "entry-ken", quoteId: "quote-ken", existingInstallationAmount: 90 })
      ]
    });

    expect(match?.status).toBe("matched");
    expect(match?.candidate?.entryId).toBe("entry-kristen");
    expect(match?.confidence).toBeGreaterThan(0.9);
  });

  it("does not use selected customer context when the selected install amount does not match", () => {
    const extracted = extractInstallationInvoiceDetails({
      subject: "Invoice 177662906 from MTS Installations Inc",
      body: "Your invoice is ready! BALANCE DUE$90.00 Dear Ken Hill, Here's your invoice!"
    });
    const match = matchInstallationInvoiceToTargetCandidate({
      subject: "Invoice 177662906 from MTS Installations Inc",
      from: "MTS Installations Inc <quickbooks@notification.intuit.com>",
      extraction: extracted,
      target: { customerName: "Kristen Tranquada", quoteId: "quote-kristen", existingInstallationAmount: 120 },
      candidates: [
        candidate({
          customerName: "Kristen Tranquada",
          entryId: "entry-kristen",
          quoteId: "quote-kristen",
          existingInstallationAmount: 120
        })
      ]
    });

    expect(match).toBeNull();
  });

  it("uses selected customer context for a trusted invoice when the install amount is blank and explicitly allowed", () => {
    const extracted = extractInstallationInvoiceDetails({
      subject: "Invoice 177662906 from MTS Installations Inc",
      body: "Your invoice is ready! BALANCE DUE$90.00 Dear Ken Hill, Here's your invoice!"
    });
    const match = matchInstallationInvoiceToTargetCandidate({
      subject: "Invoice 177662906 from MTS Installations Inc",
      from: "MTS Installations Inc <quickbooks@notification.intuit.com>",
      extraction: extracted,
      target: { customerName: "Kristen Tranquada", quoteId: "quote-kristen", existingInstallationAmount: 0 },
      candidates: [
        candidate({
          customerName: "Kristen Tranquada",
          entryId: "entry-kristen",
          quoteId: "quote-kristen",
          existingInstallationAmount: 0
        }),
        candidate({ customerName: "Ken Hill", entryId: "entry-ken", quoteId: "quote-ken", existingInstallationAmount: 90 })
      ],
      allowBlankInstallationAmount: true
    });

    expect(match?.status).toBe("matched");
    expect(match?.candidate?.entryId).toBe("entry-kristen");
  });
});

describe("installation invoice replay protection", () => {
  it("skips the same Gmail message and a forwarded copy of a processed invoice", () => {
    expect(isInstallationInvoiceReplay({ messageId: "gmail-1", invoiceNumber: "874871051", processedMessageIds: ["gmail-1"] })).toBe(true);
    expect(isInstallationInvoiceReplay({
      messageId: "gmail-forwarded",
      invoiceNumber: "874871051",
      processedMessageIds: ["gmail-1"],
      processedInvoiceNumbers: ["874871051"]
    })).toBe(true);
  });
});

describe("installation invoice workflow updates", () => {
  it("moves matched quote jobs to payment collection and stamps installation completion", () => {
    const patches = buildInstallationInvoiceWorkflowPatches({
      currentQuote: { status: "received", installed_at: null, meta: { existing: true } },
      currentJob: { status: "ordered", meta: { owner: "Jessica" } },
      messageId: "gmail-1",
      threadId: "thread-1",
      actorEmail: "installation-invoice-cron",
      now: "2026-06-20T12:00:00.000Z"
    });

    expect(patches.quotePatch).toMatchObject({
      status: "invoiced",
      installed_at: "2026-06-20T12:00:00.000Z",
      meta: {
        existing: true,
        inferredInstalledAt: "2026-06-20T12:00:00.000Z",
        installationInvoiceMessageId: "gmail-1",
        installationInvoicePreviousQuoteStatus: "received"
      }
    });
    expect(patches.jobPatch).toMatchObject({
      status: "invoiced",
      next_action: "Collect payment",
      meta: {
        owner: "Jessica",
        installationInvoiceWorkflowAppliedBy: "installation-invoice-cron",
        installationInvoicePreviousJobStatus: "ordered"
      }
    });
  });

  it("does not reopen terminal jobs or downgrade paid quotes", () => {
    const patches = buildInstallationInvoiceWorkflowPatches({
      currentQuote: { status: "paid", installed_at: "2026-06-19T12:00:00.000Z", meta: null },
      currentJob: { status: "closed", meta: null },
      messageId: "gmail-2",
      now: "2026-06-20T12:00:00.000Z"
    });

    expect(patches.quotePatch).toMatchObject({
      status: "paid",
      installed_at: "2026-06-19T12:00:00.000Z"
    });
    expect(patches.jobPatch).not.toMatchObject({
      status: "invoiced",
      next_action: "Collect payment"
    });
    expect(patches.jobPatch).toMatchObject({
      meta: {
        installationInvoicePreviousJobStatus: "closed"
      }
    });
  });

  it("marks completed service reports installed and ready for balance collection", () => {
    const serviceReport = extractCompletedServiceReportDetails({
      subject: "Service Report COMPLETE",
      body:
        "Service Report\nCOMPLETE\nJob # 4623-5900\nWork reported complete\nCUSTOMER\nClarissa Palomaria\n" +
        "REPORT DATE\nWednesday, July 1, 2026\nCUSTOMER SIGN-OFF\nRecorded on July 1, 2026\nPayment method: Check | COD collected/due: $1,507.50"
    });
    const patches = buildCompletedServiceReportWorkflowPatches({
      currentQuote: { status: "received", installed_at: null, meta: { existing: true } },
      currentJob: { status: "ordered", meta: { owner: "Jessica" } },
      serviceReport,
      messageId: "gmail-service-1",
      threadId: "thread-service-1",
      actorEmail: "installation-email-cron",
      now: "2026-07-01T21:00:00.000Z"
    });

    expect(patches.quotePatch).toMatchObject({
      status: "installed",
      installed_at: "2026-07-01T21:00:00.000Z",
      meta: {
        existing: true,
        completedServiceReportMessageId: "gmail-service-1",
        completedServiceReportJobNumber: "4623-5900",
        completedServiceReportCodAmount: 1507.5,
        completedServiceReportPreviousQuoteStatus: "received"
      }
    });
    expect(patches.jobPatch).toMatchObject({
      status: "installed",
      next_action: "Collect payment",
      meta: {
        owner: "Jessica",
        completedServiceReportDate: "Wednesday, July 1, 2026",
        completedServiceReportAppliedBy: "installation-email-cron",
        completedServiceReportPreviousJobStatus: "ordered"
      }
    });
  });
});
