import { createCanvas, GlobalFonts, loadImage } from "@napi-rs/canvas";
import { join } from "node:path";
import type { OwnerReceipt } from "./owner-receipt";

const root = process.cwd();
const sans = GlobalFonts.registerFromPath(join(root, "node_modules/next/dist/compiled/@vercel/og/Geist-Regular.ttf"), "ReceiptSans");
const serif = GlobalFonts.registerFromPath(join(root, "src/fonts/theano-didot-latin.woff2"), "ReceiptDidot");
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const cents = (v: number | null) => v == null ? "Unavailable" : money.format(v / 100);
const clean = (s?: string | null) => (s || "").replace(/\s+/g, " ").trim();
const phone = (s?: string | null) => clean(s).replace(/^\+?1?(\d{3})(\d{3})(\d{4})$/, "($1) $2-$3");
const navy = "#162647";
const green = "#08654c";
const teal = "#125767";
const ink = "#28221b";

export function stripeLabels(purpose: string, balance: number | null) {
  return {
    subject: purpose === "deposit" ? "DEPOSIT RECEIVED" : purpose === "balance" ? "BALANCE RECEIVED" : "PAYMENT RECEIVED",
    status: balance === 0 ? "Paid in full" : "Received",
  };
}

export async function renderReceipt(card: OwnerReceipt) {
  if (!sans || !serif) throw new Error("Receipt fonts unavailable");
  const canvas = createCanvas(900, 2600);
  const c = canvas.getContext("2d");
  const paper = card.kind === "sold";
  const base = paper ? ink : navy;
  const width = 804;
  let y = 0;
  function rect(x: number, top: number, w: number, h: number, fill: string) {
    c.fillStyle = fill;
    c.fillRect(x, top, w, h);
  }
  function font(size: number, classic = false) {
    c.font = size + "px " + (classic ? "ReceiptDidot" : "ReceiptSans");
  }
  function text(s: string, x: number, top: number, size: number, color = base,
    align: "left" | "center" | "right" = "left", max = width, weight = 0, classic = false) {
    font(size, classic);
    c.fillStyle = color;
    c.textAlign = align;
    c.textBaseline = "middle";
    c.fillText(s, x, top, max);
    if (weight) {
      c.lineWidth = weight;
      c.strokeStyle = color;
      c.lineJoin = "round";
      c.strokeText(s, x, top, max);
    }
  }
  function paragraph(value: string | null | undefined, size: number, color = base, classic = false, weight = 0) {
    font(size, classic);
    let line = "";
    const emit = () => {
      text(line, 48, y + size * .65, size, color, "left", width, weight, classic);
      y += Math.ceil(size * 1.26);
      line = "";
    };
    for (const word of clean(value).split(" ")) {
      if (line && c.measureText(line + " " + word).width > width) emit();
      if (line) line += " ";
      for (const char of word) {
        if (c.measureText(line + char).width > width) emit();
        line += char;
      }
    }
    if (line) emit();
  }
  function row(label: string, value: string, color = base) {
    text(label, 48, y + 30, 38, color, "left", 325);
    text(value, 852, y + 30, 40, color, "right", 460, 1.2);
    y += 64;
  }
  function footer(label: string, right: string, color: string, fill: string) {
    rect(0, y, 900, 118, fill);
    c.strokeStyle = color;
    c.lineWidth = 3.5;
    c.beginPath();
    c.arc(70, y + 59, 21, 0, 2 * Math.PI);
    c.moveTo(60, y + 59); c.lineTo(67, y + 66); c.lineTo(80, y + 51);
    c.stroke();
    text(label, 110, y + 59, 38, color, "left", 320, 1);
    text(right, 852, y + 59, 41, color, "right", 410, 1.5);
    y += 118;
  }
  rect(0, 0, 900, canvas.height, paper ? "#fffcf4" : "#ffffff");
  if (card.kind === "stripe") {
    const labels = stripeLabels(card.purpose, card.balanceCents);
    const gradient = c.createLinearGradient(0, 0, 900, 130);
    gradient.addColorStop(0, "#4333c3"); gradient.addColorStop(.55, "#6855fc"); gradient.addColorStop(1, "#5120a2");
    c.fillStyle = gradient; c.fillRect(0, 0, 900, 145);
    c.fillStyle = "#db83ff5b";
    c.beginPath(); c.moveTo(0, 145); c.lineTo(409, 0); c.lineTo(730, 0); c.lineTo(270, 145); c.fill();
    c.fillStyle = "#54d6ff55";
    c.beginPath(); c.moveTo(312, 145); c.lineTo(638, 0); c.lineTo(765, 0); c.lineTo(437, 145); c.fill();
    text("stripe", 48, 67, 86, "#ffffff", "left", 225, 4.8);
    text(labels.subject, 852, 73, 37, "#ffffff", "right", 528, 1.7);
    y = 185;
    paragraph(card.name || "Customer", 51, navy, false, 1);
    text(cents(card.amountCents), 44, y + 70, 99, navy, "left", width, 3.7);
    y += 187;
    for (let x = 48; x < 850; x += 16) rect(x, y, 9, 3, "#c6ccdf");
    y += 27;
    row("Sale total", cents(card.totalCents));
    row("Balance left", cents(card.balanceCents));
    y += 30;
    footer(labels.status, clean(card.reference), green, "#e9faf2");
  } else {
    const logo = await loadImage(join(root, "public/brand/805-shutters-logo-header.png"));
    if (paper) {
      c.drawImage(logo, 42, 12, 195, 128);
      text("Contract sold", 852, 75, 57, ink, "right", 560, 1, true);
      rect(48, 154, width, 2, "#998e78"); rect(48, 161, width, 2, "#998e78");
      y = 193;
      paragraph(card.name || "Customer", 63, ink, true, 1);
      y += 8;
      text(phone(card.customerPhone), 48, y + 27, 37, ink, "left", 492);
      c.save(); c.translate(736, y + 25); c.rotate(-.07);
      c.strokeStyle = green; c.lineWidth = 4; c.strokeRect(-113, -29, 226, 58);
      text(card.signed ? "S I G N E D" : "S O L D", 0, 0, 31, green, "center", 200, 1.4);
      c.restore();
      y += 69;
      const address = clean(card.customerAddress);
      const split = address.indexOf(",");
      if (split > 0) {
        paragraph(address.slice(0, split), 37);
        paragraph(address.slice(split + 1), 37);
      } else paragraph(address, 37);
      y += 18;
      row("Contract total", money.format(card.total));
      row("Deposit", money.format(card.deposit));
      if (card.reference) row("Reference", clean(card.reference));
      y += 24;
      rect(0, y, 900, 178, "#ede6d6");
      y += 25;
      row("This week", card.week);
      row("This month", card.month);
      y += 25;
    } else {
      const cancelled = card.kind === "booking" && card.action === "canceled";
      const moved = card.kind === "booking" && card.action === "rescheduled";
      const [subject, accent] = cancelled ? ["CANCELLED", "#b41d32"]
        : moved ? ["RESCHEDULED", "#925008"]
        : card.kind === "facebook" ? ["FACEBOOK LEAD", "#155bcb"]
        : card.kind === "question" ? ["ASK 805", "#5a3c8f"]
        : card.kind === "weekly" ? ["WEEKLY SALES", green]
        : card.kind === "reminders" ? ["STAFF REMINDERS", navy]
        : ["NEW BOOKING", teal];
      rect(0, 0, 900, 150, accent);
      const whiteLogo = createCanvas(195, 128);
      const mark = whiteLogo.getContext("2d");
      mark.drawImage(logo, 0, 0, 195, 128);
      mark.globalCompositeOperation = "source-in";
      mark.fillStyle = "#ffffff";
      mark.fillRect(0, 0, 195, 128);
      c.drawImage(whiteLogo, 42, 12);
      text(subject, 852, 74, 42, "#ffffff", "right", 565, 1.7);
      y = 190;
      if (card.kind === "weekly") {
        paragraph(card.period, 40);
        y += 28;
        text("Gross sales", 48, y + 24, 38, green, "left", width, 1);
        text(cents(card.totalCents), 44, y + 117, 100, navy, "left", width, 3.7);
        y += 219;
        rect(48, y, width, 3, "#dce4e9");
        y += 24;
        row("Verified sales", String(card.count));
        if (card.review) row("Needs review", String(card.review), "#974e09");
        y += 21;
        rect(0, y, 900, 105, "#e9faf2");
        text("Sunday cutoff", 48, y + 52, 38, green);
        text("5 PM Pacific", 852, y + 52, 38, green, "right", 400, 1);
        y += 105;
      } else if (card.kind === "reminders") {
        text(card.date, 48, y + 32, 39, navy, "left", 520, 1);
        text(card.total + " open", 852, y + 32, 41, teal, "right", 257, 1.4);
        y += 96;
        for (const [name, action] of card.rows) {
          rect(48, y, width, 2, "#dce4e9");
          text(name, 48, y + 43, 38, navy, "left", 421, 1);
          text(action, 852, y + 43, 35, teal, "right", 360);
          y += 86;
        }
        y += 23;
        rect(0, y, 900, 102, "#edf2fa");
        text("Daily list", 48, y + 51, 36);
        text("5 PM Pacific", 852, y + 51, 36, navy, "right", 400, 1);
        y += 102;
      } else if (card.kind === "facebook" || card.kind === "question") {
        paragraph(card.name, 58, navy, false, 2);
        y += 22;
        if (card.kind === "question") {
          rect(48, y, width, 3, "#e0dbea");
          y += 24;
          paragraph(card.question, 43);
          if (card.page) { y += 22; paragraph(card.page, 34, accent); }
        } else {
          paragraph(card.city, 42, accent);
          y += 31;
          rect(48, y, width, 3, "#dce4e9");
          y += 20;
          row("Source", "Facebook Lead Ads");
        }
        y += 36;
        rect(0, y, 900, 120, card.kind === "question" ? "#f3eefc" : "#edf5ff");
        text(card.kind === "question" ? "Text back" : "Phone", 48, y + 60, 39, accent);
        text(phone(card.phone) || "Not provided", 852, y + 60, 46, accent, "right", 524, 1.6);
        y += 120;
      } else {
        const format = (raw: string, opts: Intl.DateTimeFormatOptions) =>
          new Intl.DateTimeFormat("en-US", { ...opts, timeZone: "America/Los_Angeles" }).format(new Date(raw));
        const time = (raw: string) => format(raw, { hour: "numeric", minute: "2-digit" });
        const end = card.endAt && Number.isFinite(Date.parse(card.endAt)) ? " – " + time(card.endAt) : "";
        c.strokeStyle = "#d9e1e5"; c.lineWidth = 3; c.strokeRect(48, 193, 161, 163);
        rect(48, 193, 161, 55, accent);
        text(format(card.startAt, { month: "short" }).toUpperCase(), 128, 220, 34, "#ffffff", "center", 151, 1);
        text(format(card.startAt, { day: "numeric" }), 128, 301, 77, navy, "center", 145, 2);
        text(format(card.startAt, { weekday: "long" }) + " · " + format(card.startAt, { year: "numeric" }), 250, 228, 40);
        text(time(card.startAt) + end, 250, 308, end ? 52 : 78, navy, "left", 602, 2.4);
        rect(48, 395, width, 3, "#dce4e9");
        y = 425;
        if (moved && card.previousStartAt) {
          const was = format(card.previousStartAt, { month: "short", day: "numeric", year: "numeric" });
          const priorEnd = card.previousEndAt && Number.isFinite(Date.parse(card.previousEndAt)) ? " – " + time(card.previousEndAt) : "";
          text("Previously", 48, y + 25, 36, accent);
          text(was + " · " + time(card.previousStartAt) + priorEnd, 852, y + 25, 35, accent, "right", 590, 1);
          y += 88;
        }
        paragraph(card.name || "Customer", 55, navy, false, 1.8);
        y += 16;
        paragraph(card.address, 39);
        for (const detail of card.details) { y += 8; paragraph(detail, 37, teal); }
        y += 39;
        if (cancelled) {
          rect(0, y, 900, 118, "#ffe8eb");
          text("Cancelled", 48, y + 59, 41, accent, "left", 360, 1.6);
          text(phone(card.phone), 852, y + 59, 41, accent, "right", 410, 1.5);
          y += 118;
        } else footer(moved ? "New time" : "Booked", phone(card.phone), accent, moved ? "#fff2dc" : "#e4f4f6");
      }
    }
  }
  if (y > canvas.height) throw new Error("Receipt too tall");
  const output = createCanvas(900, y);
  output.getContext("2d").drawImage(canvas, 0, 0);
  return output.encode("png");
}
