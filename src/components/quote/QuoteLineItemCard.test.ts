import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { getQuoteDesignDetails } from "@mts/lib/quoteDesignDetails";
import type { SalesQuoteDesign } from "@mts/types/quote";
import { QuoteLineItemCard } from "./QuoteLineItemCard";

const base = { lineNumber: 1, room: "Living room", productType: "Honeycomb Shades", optionLabel: "A", price: "$498.95", quantity: 2 };
const render = (options: string[] = []) => renderToStaticMarkup(createElement(QuoteLineItemCard, { ...base, options }));

describe("approved quote line item card", () => {
  it("pairs actual item, room, product, quantity and price with the option artwork", () => {
    const html = render(["Lift System: Cordless TDBU", "Fabric Color: Natural Tan", "Cell Size: 3/8 inch single cell"]);
    expect(html).toContain('data-quote-line-card="805-light"');
    expect(html).toContain("Item 01");
    expect(html).toContain("Option A");
    expect(html).toContain("Living room");
    expect(html).toContain("Honeycomb Shades");
    expect(html).toContain("Quantity <strong>2</strong>");
    expect(html).toContain("honeycomb-tdbu.webp");
    const artworkIndex = html.indexOf('data-contract-illustration="c-v1"');
    expect(html.indexOf("Living room")).toBeLessThan(artworkIndex);
    expect(html).toContain("$498.95");
    expect(html.match(/Natural Tan/g)).toHaveLength(1);
    expect(html).toContain('data-contract-layout="grouped"');
    expect(html).not.toContain("Hide details");
    expect(html).not.toContain("Selection recap");
  });

  it("preserves actions and selection with original artwork while omitting opening height", () => {
    const html=renderToStaticMarkup(createElement(QuoteLineItemCard,{...base,productType:'Shutters',dimensions:'70" × 45"',options:['Panel Config: LR','Tilt Type: Hidden Tilt','Split Tilt: Yes','Mount Type: Inside mount'],actions:createElement('button',null,'Save price'),selection:createElement('input',{type:'checkbox','aria-label':'Select item'}),notice:'10% off applied'}));
    for(const value of ['Save price','Select item','10% off applied','Inside mount','70″','/c-v1/shutter-hidden-split.webp']) expect(html).toContain(value);
    expect(html).toContain('<summary>Edit price</summary>');
    expect(html).not.toContain('details open');
    expect(html.match(/<h2/g)).toHaveLength(1);
    expect(html).not.toContain('(Inside mount)');
    expect(html).not.toContain('45″');
    expect(html).not.toContain('45&quot;');
    expect(html).not.toContain('Width × height');
  });

  it("shows the complimentary shade once, only if the saved option includes it", () => {
    expect(render()).not.toContain("temporary-shade.webp");
    const html = render(["Lift System: Cordless TDBU", "Complementary temporary paper shade: Free"]);
    expect(html.match(/data-temporary-shade="included"/g)).toHaveLength(1);
    expect(html.match(/Complimentary temporary paper shade/g)).toHaveLength(1);
    expect(html).toContain("No charge");
    expect(render(["Temporary Shade: Yes", "Temporary Shade: No"])).not.toContain("temporary-shade.webp");
  });

  it("keeps notes after included accessories", () => {
    const html = render(["Lift System: Cordless", "Temporary Shade: Yes", "Notes: Keep sill clear"]);
    expect(html.indexOf('data-contract-notes=')).toBeGreaterThan(html.indexOf('data-temporary-shade="included"'));
    expect(html.match(/Keep sill clear/g)).toHaveLength(1);
  });

  it("hides catch-all specifications on the customer card and keeps them for staff", () => {
    const options = ["Customer request: Keep the existing hardware"];
    const customer = renderToStaticMarkup(createElement(QuoteLineItemCard, { ...base, productType: "Custom treatment", options }));
    expect(customer).not.toContain("Keep the existing hardware");
    expect(customer).not.toContain("Additional details");
    expect(customer).toContain('data-contract-illustration="c-v1"');
    expect(customer).toContain('data-official-sketch-required="true"');
    expect(customer).toContain('Official 805 sketch required');
    expect(customer).not.toContain("Natural Tan");
    const staff = renderToStaticMarkup(createElement(QuoteLineItemCard, { ...base, audience: "internal", productType: "Custom treatment", options }));
    expect(staff).toContain("Keep the existing hardware");
    expect(staff).toContain("Additional details");
  });

  it("omits shade flags and the additional-details box from the customer contract", () => {
    const flags = "COST_BASIS: GRID_SHEET, MARGIN: 2.5 by mike, ASSUMED: = fabric PG3, ASSUMED: 1 remote per shade (shared remote would save 45.00 cost), PORTAL_CHECK: motor min width at 28in not confirmed";
    const note = "roller shade, Desert Beige fabric, motorized with wireless wand battery motor and charging wand, 1 basic remote per shade, 4 1/2in fabric-wrapped valance, inside mount";
    const options = [
      "Material: Fabric",
      "Fabric: Desert Beige",
      "Valance: 4 1/2in fabric-wrapped valance",
      "Mount Type: Inside Mount",
      "Control Type: Motorized",
      "Motor Type: wireless wand battery motor + charging wand",
      "Remote Type: Basic remote, 1 per shade",
      `Flags: ${flags}`,
      `FLAGS: ${flags}`,
      "Billable Sqft: 16.23",
      "T Post: 0",
      "Configuration: LR",
      `Notes: ${note}`,
    ];
    const html = renderToStaticMarkup(createElement(QuoteLineItemCard, {
      ...base, room: "Stairway", productType: "Roller Shades", options,
    }));
    for (const text of [
      "Additional details", "Flags", "FLAGS", "flags", "COST_BASIS", "GRID_SHEET", "MARGIN",
      "2.5 by mike", "fabric PG3", "PORTAL_CHECK", "motor min width", "45.00", "shared remote",
      "Billable", "16.23", "T Post", "Configuration",
    ]) expect(html, text).not.toContain(text);
    expect(html).toContain("Desert Beige");
    expect(html).toContain("Inside Mount");
    expect(html).toContain("Motorized");
    expect(html).toContain("4 1/2in fabric-wrapped valance");
    expect(html).toContain('aria-label="Valance"');
    expect(html).toContain("Design &amp; color");
    expect(html).toContain("Operation");
    expect(html).toContain("Construction &amp; fit");
    expect(html).toContain(note);
    expect(html).toContain('data-contract-notes="true"');
    const staff = renderToStaticMarkup(createElement(QuoteLineItemCard, {
      ...base, audience: "internal", room: "Stairway", productType: "Roller Shades", options,
    }));
    expect(staff).toContain("Additional details");
    expect(staff).toContain("COST_BASIS");
    expect(staff).toContain("GRID_SHEET");
    expect(staff).toContain("PORTAL_CHECK");
    expect(staff).toContain(note);
  });

  it("hides internal roller flags, request ID, and price group on the contract card", () => {
    const design = {
      id: "design", line_item_id: "line", variant: "A", product_type: "Roller Shades",
      supplier: "Sundance", material: null, louver_size: null, tilt_type: null, hinge_color: null,
      panel_config: null, mount_type: "Inside Mount", shade_type: null, lift_system: "Motorized",
      valance: null, fabric: "Sample Screen 5% White Linen", motor_type: null, remote_type: null,
      hard_surface_install: false, ladder_over_15ft: false, requires_takedown: false, unit_price: 1234.56,
      notes: "Sundance roller shade, Sample Screen 5% White Linen (priced as Example Fabric, Group 7), fabric-wrapped large round cassette with fabric insert, Example 24V motor, inside mount.",
      options_json: {
        req: "TEST-REQUEST-42",
        flags: [
          "COST_BASIS: GRID_SHEET",
          "FABRIC_CHECK: sample fabric needs review",
          "CASSETTE: example specification",
          "MOTOR: 98.76 net",
          "FREIGHT: example vendor freight",
          "FREIGHT_CHECK: pending confirmation",
        ],
        motor: "Example 24V",
        line_ref: "TEST-LINE-1",
        price_group: "7",
        fabric_color_name: "White Linen",
        sundance_shade_top: "Large Round Cassette, Fabric Wrapped",
        sundance_shade_control: "Motorized",
      },
      created_at: "",
    } as SalesQuoteDesign;
    const options = getQuoteDesignDetails(design).map((detail) => `${detail.label}: ${detail.value}`);
    const html = renderToStaticMarkup(createElement(QuoteLineItemCard, {
      lineNumber: 1, room: "Living Room", productType: "Roller Shades", options, price: "$1,234.56", quantity: 1,
    }));
    for (const text of ["Additional details", "TEST-REQUEST", "COST_BASIS", "FABRIC_CHECK", "FREIGHT_CHECK", "GRID_SHEET", "line_ref", "TEST-LINE-1", "Price Group", "98.76", "priced as"]) {
      expect(html, text).not.toContain(text);
    }
    expect(html).toContain("White Linen");
    expect(html).toContain("Inside Mount");
    expect(html).toContain("Motorized");
    expect(html).toContain('aria-label="Valance"');
    expect(html).toContain("Large Round Cassette, Fabric Wrapped");
    expect(html).not.toContain("Open roll, no valance");
    expect(html).toContain("Sundance roller shade, Sample Screen 5% White Linen, fabric-wrapped large round cassette");
    const staff = renderToStaticMarkup(createElement(QuoteLineItemCard, {
      audience: "internal", lineNumber: 1, room: "Living Room", productType: "Roller Shades", options, price: "$1,234.56", quantity: 1,
    }));
    expect(staff).toContain("Additional details");
    expect(staff).toContain("COST_BASIS");
    expect(staff).toContain("TEST-REQUEST");
    expect(staff).toContain("priced as Example Fabric, Group 7");
  });

  it("omits shutter flags from every customer line while keeping the purchased groups", () => {
    const options = [
      "Material: Poly", "Color: Pure White", "Hinge Color: White",
      "Tilt Type: Hidden tilt", "Split Tilt: Yes", "Panel Config: LR", "Panel Count: 2",
      "Louver Size: 4 1/2 inch", "Mount Type: Inside Mount", "Frame Type: L Frame",
      "Flags: ASSUMED: 4-sided L frame, ASSUMED: config LR, HIDDEN_TILT: upcharge not added (provisional, conflicting source)",
      "T Post: 0", "Billable Sqft: 16.23", "Configuration: LR",
      "Notes: poly shutter, Pure White, L frame 4 sides, inside mount, hidden tilt, white hinges.",
    ];
    const html = renderToStaticMarkup(createElement(QuoteLineItemCard, { ...base, productType: "Shutters", options }));
    for (const text of ["Additional details", "Flags", "ASSUMED", "HIDDEN_TILT", "upcharge not added", "Billable", "16.23", "T Post", ">Configuration<"]) {
      expect(html, text).not.toContain(text);
    }
    expect(html).toContain("Pure White");
    expect(html).toContain("Hidden tilt");
    expect(html).toContain("Inside Mount");
    expect(html).toContain("poly shutter, Pure White");
    const staff = renderToStaticMarkup(createElement(QuoteLineItemCard, { ...base, audience: "internal", productType: "Shutters", options }));
    expect(staff).toContain("Additional details");
    expect(staff).toContain("upcharge not added");
    expect(staff).toContain("16.23");
  });

  it("renders the special divider location and saved height on the customer contract", () => {
    const html = renderToStaticMarkup(createElement(QuoteLineItemCard, { ...base, productType: "Shutters", options: [
      "Divider rail: Yes", "Divider rail location: Custom", "Divider rail height: 32.625",
    ] }));
    expect(html).toContain("Divider rail location");
    expect(html).toContain("Custom");
    expect(html).toContain("Divider rail height");
    expect(html).toContain("32.625&quot;");
    expect(html).not.toContain("measurement not recorded");
  });
});

describe("line item discount disclosure", () => {
  it("prints all three amounts next to the product", () => {
    const html = renderToStaticMarkup(createElement(QuoteLineItemCard, { ...base,
      price: "$900.00", pricing: { originalPrice: 1000, discountedPrice: 900, savings: 100 } }));
    for (const text of ["Original price", "$1,000.00", "Discounted price", "$900.00", "You saved", "$100.00"]) expect(html).toContain(text);
    expect(html).toContain('data-line-savings="true"');
  });
  it("keeps the ordinary item total when no savings apply", () => {
    const html = renderToStaticMarkup(createElement(QuoteLineItemCard, { ...base,
      pricing: { originalPrice: 498.95, discountedPrice: 498.95, savings: 0 } }));
    expect(html).toContain("Item total");
    expect(html).not.toContain("You saved");
    expect(html).not.toContain("Original price");
  });
});
