import { describe, it, expect, beforeEach, vi } from "vitest";
import { buildPaymentLinkEmail, buildQuoteEmail, buildSignedQuoteShopEmail, buildSquareOrderPaymentEmail, isResendConfigured, sendEmail } from "./email";

describe("buildSquareOrderPaymentEmail", () => {
  it("describes a custom installment without calling it the full remaining balance", () => {
    const mail = buildSquareOrderPaymentEmail("Lior", "https://square.example.test/installment", {
      paymentType: "balance", amount: 937, customAmount: true, quoteNumber: "805-0152",
    });
    expect(mail.subject).toBe("Your 805 Shutters payment link - $937.00");
    expect(mail.text).toContain("Payment due: $937.00");
    expect(mail.text).toContain("scheduled payment");
    expect(mail.text).not.toContain("remaining balance");
    expect(mail.html).not.toContain("Balance due");
    expect(mail.html).toContain("805-0152");
  });
  it("uses deposit-specific order-start language and the Square link", () => {
    const mail = buildSquareOrderPaymentEmail("Jane Smith", "https://square.link/deposit", {
      paymentType: "deposit",
      amount: 1_250,
      quoteNumber: "805-0123",
    });
    expect(mail.subject).toContain("deposit link");
    expect(mail.text).toContain("start your order");
    expect(mail.text).toContain("$1,250.00");
    expect(mail.html).toContain("https://square.link/deposit");
  });

  it("thanks the customer and requests the remaining balance", () => {
    const mail = buildSquareOrderPaymentEmail("Jane Smith", "https://square.link/balance", {
      paymentType: "balance",
      amount: 2_750,
    });
    expect(mail.subject).toContain("balance link");
    expect(mail.text).toContain("Thank you so much for your order");
    expect(mail.text).toContain("remaining balance");
  });
});

describe("buildQuoteEmail", () => {
  it("includes the amount, link, and customer name", () => {
    const { subject, html, text } = buildQuoteEmail("Jane Smith", "https://x/quote/abc", 4250);
    expect(subject).toContain("$4,250");
    expect(subject).toContain("contract");
    expect(html).toContain("https://x/quote/abc");
    expect(text).toContain("Hi Jane,");
    expect(text).toContain("Your contract from 805 Shutters");
    expect(html).toContain("Hi Jane,");
    expect(text).not.toContain("Hi Jane Smith");
    expect(html).not.toContain("Hi Jane Smith");
    expect(text).toContain("Official 805 Shutters contact: 805Shutters.com | 805-806-9344");
    expect(html).toContain("805@805shutters.com");
  });
  it("falls back to a generic greeting and omits amount when zero", () => {
    const { subject, text } = buildQuoteEmail("Valued customer", "https://x/quote/abc", 0);
    expect(text).toContain("there");
    expect(subject).not.toContain("$");
  });
  it("escapes HTML in the customer name", () => {
    const { html } = buildQuoteEmail("<script>", "https://x", 10);
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });
  it("renders the supplied black logo directly on the white email background", () => {
    const { html } = buildQuoteEmail("Jane Smith", "https://x/quote/abc", 4250, {
      logoUrl: "https://www.805shutters.com/brand/805-shutters-logo-header.png",
    });

    expect(html).toContain("805-shutters-logo-header.png");
    expect(html).not.toContain("805-shutters-logo-header-white.png");
    expect(html).not.toContain("background:#1f1f1f");
    expect(html).toContain('bgcolor="#ffffff"');
    expect(html).toContain("background:#ffffff");
    expect(html).toContain("color:#0b0b0b");
    expect(html).toContain('align="center"');
    expect(html).toContain("text-align:center");
    expect(html).toContain("margin:0 auto;border:0");
  });
  it("renders clean text line items without product images", () => {
    const { html, text } = buildQuoteEmail("Jane Smith", "https://x/quote/abc", 4250, {
      quoteNumber: "Q-100",
      lines: [
        {
          room: "Living Room",
          productName: "Honeycomb Shades",
          styleName: "Cordless",
          options: [
            "Mount Type: Inside mount",
            "Catalog Product Id: honeycomb",
            "Catalog Manufacturer: Norman",
            "Quote Lab Product Id: honeycomb",
          ],
          quantity: 2,
          lineTotal: 4250,
        },
      ],
      subtotal: 4250,
      depositDue: 2125,
      balanceDue: 2125,
    });

    expect(html).toContain("Living Room");
    expect(html).toContain("Honeycomb Shades");
    // No product thumbnails inside the line-item table (the only images in the
    // email are the header logo and the financing-section logos).
    const lineItemTable = html.slice(html.indexOf("Living Room"), html.indexOf("In-House Payment Plan"));
    expect(lineItemTable).not.toContain("<img");
    expect(lineItemTable).toContain("Honeycomb Shades");
    expect(lineItemTable).toContain(">Style</td>");
    expect(lineItemTable).toContain(">Cordless</td>");
    expect(lineItemTable).toContain(">Mount Type</td>");
    expect(lineItemTable).toContain(">Inside mount</td>");
    expect(lineItemTable).not.toMatch(/Catalog Product|Catalog Manufacturer|Quote Lab/);
    expect(text).toContain("Contract items:");
    expect(text).toContain("Living Room\nQuantity: 2\nPrice: $4,250.00");
    expect(text).toContain("Honeycomb Shades\n  Mount Type: Inside mount\n  Style: Cordless");
    expect(text).not.toMatch(/Catalog Product|Catalog Manufacturer|Quote Lab/);
    expect(text).not.toContain('72" W');
  });

  it("renders contract-style selection rows without internal catalog metadata", () => {
    const { html, text } = buildQuoteEmail("Jane Smith", "https://x/quote/abc", 527, {
      lines: [
        {
          room: "Living Room",
          productName: "Shutters",
          quantity: 1,
          lineTotal: 527,
          showDesignOptions: true,
          designOptions: [
            {
              id: "design-c",
              label: "C",
              productName: "Shutters — Poly Composite",
              options: [
                "Supplier: Onyx",
                "Material: Poly Composite",
                'Louver Size: 3 1/2"',
                "Tilt Type: H2 - Hidden Tiltrod Notch On Louver",
                "Hinge Color: Match",
                "Panel Config: LR",
                "Color: 100_ Pure White",
                "Frame Type: VZ Fine FS",
                "Onyx Mount: IM",
                "Frame Sides: 4",
                "Catalog Product Id: onyx_shutters",
                "Catalog Manufacturer: Onyx",
                "Catalog Product Type: Shutters",
                "Quote Lab Product Id: onyx_shutters",
              ],
            },
          ],
        },
      ],
    });

    expect(html).toContain("Living Room");
    expect(html).toContain("Shutters — Poly Composite");
    expect(html).toContain("Louver Size");
    expect(html).toContain("100_ Pure White");
    expect(html).toContain("Frame Type");
    expect(html).not.toContain("Catalog Product");
    expect(html).not.toContain("Catalog Manufacturer");
    expect(html).not.toContain("Quote Lab");
    expect(html).not.toContain(" | ");
    expect(text).toContain("Living Room\nQuantity: 1\nPrice: $527.00");
    expect(text).not.toMatch(/Supplier|Onyx/);
    expect(text).not.toContain("Catalog Product");
    expect(text).not.toContain("Quote Lab");
  });

  it("renders legacy/source total deltas as a generic contract adjustment", () => {
    const { html } = buildQuoteEmail("Jane Smith", "https://x/quote/abc", 4350, {
      subtotal: 4250,
      sourceTotalAdjustment: 100,
    });

    expect(html).toContain("Contract adjustment");
    expect(html).toContain("$100.00");
    expect(html).not.toContain("MTS");
    expect(html).not.toContain("source");
    expect(html).not.toContain("internal");
  });

  it("calls out every grouped quote and its price", () => {
    const { html, text } = buildQuoteEmail("Susan", "https://x/quote/abc", 3627, {
      versions: [
        { label: "A", total: 2181 },
        { label: "B", total: 2679 },
        { label: "C", total: 3627, current: true },
      ],
    });

    expect(text).toContain("This link includes 3 quotes to compare");
    expect(text).toContain("Quote A: $2,181.00");
    expect(text).toContain("Quote B: $2,679.00");
    expect(text).toContain("Quote C: $3,627.00");
    expect(html).toContain("3 quotes included");
    expect(html).toContain('padding:7px 12px 7px 0');
    expect(html).toContain('padding:7px 0 7px 12px');
    expect(html).not.toContain('display:flex;justify-content:space-between;gap:16px');
    expect(html).toContain("large tabs at the top");
    expect(html.match(/Review and approve your quote here/g)).toHaveLength(2);
    expect(html).not.toContain("Review and approve contract");
    expect(html.match(/background:#dc2626/g)).toHaveLength(2);
    expect(html.indexOf("Review and approve your quote here")).toBeLessThan(html.indexOf("3 quotes included"));
    expect(html.lastIndexOf("Review and approve your quote here")).toBeGreaterThan(html.indexOf("3 quotes included"));
  });
});

describe("financing options section", () => {
  it("appears in the quote email with only the in-house plan and the customer's monthly example", () => {
    const mail = buildQuoteEmail("Susan Milani", "https://example.com/q/abc", 6174, {
      quoteNumber: "Q-1042",
      depositDue: 3087,
      balanceDue: 3087,
      logoUrl: "https://www.805shutters.com/brand/805-shutters-logo-exact-transparent.png"
    });
    expect(mail.html).toContain("In-House Payment Plan");
    expect(mail.html).not.toMatch(/wisetack|application link|Option [12]/i);
    expect(mail.text).not.toMatch(/wisetack|application link|Option [12]/i);
    expect(mail.html).toContain("805 In-House Plan");
    // 3087 / 3 * 1.03 = 1059.87 -> $1,543.50/mo
    expect(mail.html).toContain("$1,543.50");
    expect(mail.html).toContain("two balance payments");
    expect(mail.html).not.toContain("6 payments");
    expect(mail.html).not.toContain("6 monthly");
    expect(mail.html).toContain("/brand/805-shutters-logo-exact-transparent.png");
    expect(mail.html).toContain("sms:+18058069344");
    expect(mail.html).toContain("Q-1042");
    expect(mail.html).not.toContain("subject to credit approval");
    expect(mail.text).toContain("IN-HOUSE PAYMENT PLAN");
    expect(mail.text).toContain("Stripe checkout");
    expect(mail.text).toContain("two payments of 25%");
  });

  it("appears in the payment-link email and omits the monthly figure when no amounts are known", () => {
    const withAmounts = buildPaymentLinkEmail("Susan", "https://example.com/pay", {
      quoteNumber: "Q-1042",
      total: 6174,
      depositDue: 3087
    });
    expect(withAmounts.html).toContain("In-House Payment Plan");
    expect(withAmounts.html).toContain("$1,543.50");
    expect(withAmounts.html).toContain("two balance payments");
    expect(withAmounts.html + withAmounts.text).not.toMatch(/wisetack|Option [12]/i);

    const noAmounts = buildQuoteEmail("Susan", "https://example.com/q/abc", 0, {});
    expect(noAmounts.html).toContain("In-House Payment Plan");
    expect(noAmounts.html).toContain("0% Interest");
    expect(noAmounts.html).toContain("Three payments");
    expect(noAmounts.html).not.toContain("/mo</span>");
  });
});

describe("buildPaymentLinkEmail", () => {
  it("includes card, Zelle, amount due, and the payment anchor link", () => {
    const { subject, html, text } = buildPaymentLinkEmail("Jane Smith", "https://x/quote/abc#payment", {
      depositDue: 2125,
      quoteNumber: "Q-100",
    });

    expect(subject).toContain("$2,125");
    expect(subject).toContain("deposit payment link");
    expect(html).toContain("https://x/quote/abc#payment");
    expect(html).toContain("Here is a payment link to pay the deposit");
    expect(html).toContain("new window coverings");
    expect(html).toContain("Card payment");
    expect(html).not.toMatch(/venmo|ken-hill/i);
    expect(html).toContain("Zelle");
    expect(text).toContain("Hello Jane Smith");
    expect(text).toContain("Card payment: https://x/quote/abc#payment");
    expect(text).not.toMatch(/venmo|ken-hill/i);
    expect(text).toContain("Zelle");
    expect(text).toContain("Official 805 Shutters contact: 805Shutters.com | 805-806-9344");
    expect(html).toContain("805@805shutters.com");
  });
});

describe("sendEmail guards (never throws, no-ops without config)", () => {
  beforeEach(() => {
    delete process.env.RESEND_API_KEY;
    delete process.env.RESEND_FROM;
    delete process.env.BOOKING_EMAIL_FROM;
  });
  it("skips with no recipient", async () => {
    const r = await sendEmail({ to: "", subject: "s", html: "h", text: "t" });
    expect(r.sent).toBe(false);
    expect(r.skipped).toContain("recipient");
  });
  it("skips when Resend is not configured", async () => {
    const r = await sendEmail({ to: "a@b.com", subject: "s", html: "h", text: "t" });
    expect(r.sent).toBe(false);
    expect(r.skipped).toBe("resend not configured");
  });
  it("uses the default quote sender when only the Resend API key is configured", () => {
    process.env.RESEND_API_KEY = "test-key";
    expect(isResendConfigured()).toBe(true);
  });
  it("passes a deterministic idempotency key to Resend", async () => {
    process.env.RESEND_API_KEY = "test-key";
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ id: "email-1" }) });
    vi.stubGlobal("fetch", fetchMock);
    try {
      const result = await sendEmail({
        to: "customer@example.com",
        subject: "Paid in full",
        html: "<p>Thank you</p>",
        text: "Thank you",
        idempotencyKey: "customer-closeout-quote-1"
      });
      expect(result).toEqual({ sent: true, id: "email-1" });
      expect(JSON.parse(fetchMock.mock.calls[0][1].body)).not.toHaveProperty("cc");
      expect(fetchMock).toHaveBeenCalledWith(
        "https://api.resend.com/emails",
        expect.objectContaining({ headers: expect.objectContaining({ "Idempotency-Key": "customer-closeout-quote-1" }) })
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("buildSignedQuoteShopEmail", () => {
  it("flags the subject as signed and includes the customer, total, and link", () => {
    const { subject, html, text } = buildSignedQuoteShopEmail("Jane Smith", "https://x/quote/abc", 4250);
    expect(subject).toContain("Signed");
    expect(subject).toContain("$4,250");
    expect(subject).toContain("Jane Smith");
    expect(html).toContain("Signed");
    expect(html).toContain("https://x/quote/abc");
    expect(text).toContain("SIGNED");
  });
});

describe("contract communication payment options", () => {
  it.each([buildQuoteEmail, buildSignedQuoteShopEmail])("preserves contract details and Zelle in HTML and text without Venmo", (build) => {
    const mail = build("Jane Smith", "https://x/quote/abc", 4250, {
      quoteNumber: "Q-100", subtotal: 4250, depositDue: 2125, balanceDue: 2125,
      lines: [{ room: "Kitchen", productName: "Roller Shades", quantity: 2, lineTotal: 4250 }],
    });
    for (const body of [mail.html, mail.text]) {
      expect(body).not.toMatch(/venmo|ken-hill/i);
      expect(body).toContain("Zelle");
      expect(body).toContain("Jane");
      expect(body).toContain("https://x/quote/abc");
      expect(body).toContain("$4,250.00");
      expect(body).toContain("Roller Shades");
      expect(body).toContain("two payments of 25%");
    }
    expect(mail.html).toContain("$2,125.00");
  });
});

describe("buildQuoteEmail discount", () => {
  it("shows the discount in red with its percent and the customer's savings", () => {
    const mail = buildQuoteEmail("Jon Loring", "https://www.805shutters.com/quote/t", 1283.44, {
      quoteNumber: "805-231", subtotal: 1426.05, discount: 142.61, discountPercent: 10, savings: 142.61,
      depositDue: 641.72, balanceDue: 641.72,
    });
    expect(mail.html).toContain("Discount (10%)");
    expect(mail.html).toContain("color:#dc2626;font-weight:700\">Discount (10%)");
    expect(mail.html).toContain("- $142.61");
    expect(mail.html).toContain("You save");
    expect(mail.html).toContain("includes your $142.61 discount");
    expect(mail.text).toContain("Discount (10%): - $142.61");
    expect(mail.text).toContain("You save: $142.61");
  });

  it("adds no discount or savings rows when there is no discount", () => {
    const mail = buildQuoteEmail("Jane", "https://www.805shutters.com/quote/t", 1000, { subtotal: 1000 });
    expect(mail.html).not.toContain("Discount");
    expect(mail.html).not.toContain("You save");
    expect(mail.text).not.toContain("You save");
  });
});
