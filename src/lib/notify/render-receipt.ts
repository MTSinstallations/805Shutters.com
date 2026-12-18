import { createCanvas, GlobalFonts, loadImage } from "@napi-rs/canvas";
import { join } from "node:path";
import { bookingSource, bookingStyles, type BookingSource } from "./booking-source";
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

function tint(hex: string, amount: number) {
  const channels = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  return "rgb(" + channels.map(n => Math.round(n + (255 - n) * amount)).join(",") + ")";
}
const pacific = (raw: string, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { ...opts, timeZone: "America/Los_Angeles" }).format(new Date(raw));
const time = (raw: string) => pacific(raw, { hour: "numeric", minute: "2-digit" });

export function bookingLabels(card: Extract<OwnerReceipt, { kind: "booking" }>) {
  const source = bookingSource(card.source);
  const channel = source === "Repeat Customer" ? "Repeat customer" : source;
  const service = clean(card.service);
  const subtitle = [channel, service.charAt(0).toUpperCase() + service.slice(1)].filter(Boolean).join(" · ");
  const day = pacific(card.startAt, { weekday: "long", month: "short", day: "numeric" });
  const start = time(card.startAt);
  let hours = start;
  if (card.endAt && Number.isFinite(Date.parse(card.endAt))) {
    const end = time(card.endAt);
    const samePeriod = start.slice(-2) === end.slice(-2);
    hours = (samePeriod ? start.replace(/\s*[AP]M$/, "") : start) + "–" + end;
  }
  return { source, title: "New Booking", subtitle, day, hours };
}

export function stripeLabels(purpose: string, balance: number | null) {
  return {
    subject: purpose === "deposit" ? "DEPOSIT RECEIVED" : purpose === "balance" ? "BALANCE RECEIVED" : "PAYMENT RECEIVED",
    status: balance === 0 ? "Paid in full" : "Received",
  };
}

export async function renderReceipt(card: OwnerReceipt) {
  if (!sans || !serif) throw new Error("Receipt fonts unavailable");
  const socialLead = card.kind === "facebook" || card.kind === "instagram" || card.kind === "meta";
  const newBooking = card.kind === "booking" && (!card.action || card.action === "created");
  const canvas = createCanvas(900, socialLead || newBooking ? 4100 : card.kind === "question" ? 3200 : 2600);
  const c = canvas.getContext("2d");
  const paper = card.kind === "sold";
  const base = paper ? ink : navy;
  const width = 804;
  let y = 0;
  function rect(x: number, top: number, w: number, h: number, fill: string) {
    c.fillStyle = fill;
    c.fillRect(x, top, w, h);
  }
  function instagramIcon(cx: number, cy: number, radius: number) {
    c.save();
    c.strokeStyle = "#ffffff";
    c.lineWidth = radius * .2;
    c.beginPath();
    c.roundRect(cx - radius, cy - radius, radius * 2, radius * 2, radius * .6);
    c.stroke();
    c.beginPath(); c.arc(cx, cy, radius * .47, 0, 2 * Math.PI); c.stroke();
    c.fillStyle = "#ffffff";
    c.beginPath(); c.arc(cx + radius * .56, cy - radius * .56, radius * .13, 0, 2 * Math.PI); c.fill();
    c.restore();
  }
  function instagramGradient(w: number, h: number) {
    const gradient = c.createLinearGradient(w, 0, 0, h);
    gradient.addColorStop(0, "#5e39bb");
    gradient.addColorStop(.56, "#b21b80");
    gradient.addColorStop(.87, "#d23453");
    gradient.addColorStop(1, "#e97429");
    return gradient;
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
  function wrap(value: string | null | undefined, size: number, max: number, classic = false) {
    font(size, classic);
    const lines: string[] = [];
    let line = "";
    const emit = () => { lines.push(line); line = ""; };
    for (const word of clean(value).split(" ")) {
      if (line && c.measureText(line + " " + word).width > max) emit();
      if (line) line += " ";
      for (const char of word) {
        if (c.measureText(line + char).width > max) emit();
        line += char;
      }
    }
    if (line) emit();
    return lines;
  }
  function paragraph(value: string | null | undefined, size: number, color = base, classic = false, weight = 0, x = 48, max = width) {
    for (const line of wrap(value, size, max, classic)) {
      text(line, x, y + size * .65, size, color, "left", max, weight, classic);
      y += Math.ceil(size * 1.26);
    }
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
    } else if (card.kind !== "booking" || newBooking) {
      // Use the approved 460-unit layout, measuring content before placing the next row.
      const scale = 900 / 460;
      c.save();
      c.scale(scale, scale);
      const muted = "#536783";
      const plum = "#663faa";
      const forest = "#085e47";
      const white = "#ffffff";
      const dark = "#122344";
      function rounded(x: number, top: number, w: number, h: number, radius: number, fill: string) {
        c.beginPath();
        c.roundRect(x, top, w, h, radius);
        c.fillStyle = fill;
        c.fill();
      }
      function brand(color: string, w = 78, x = 434 - w, top = 19) {
        const stamp = createCanvas(312, 205);
        const mark = stamp.getContext("2d");
        mark.drawImage(logo, 0, 0, 312, 205);
        mark.globalCompositeOperation = "source-in";
        mark.fillStyle = color;
        mark.fillRect(0, 0, 312, 205);
        c.drawImage(stamp, x, top, w, w * 205 / 312);
      }
      function sourceHeader(source: BookingSource, height: number) {
        const accent = bookingStyles[source][0];
        const gradient = c.createLinearGradient(0, 0, 460, 0);
        gradient.addColorStop(0, source === "Facebook" ? "#1046b5" : accent);
        gradient.addColorStop(1, source === "Facebook" ? "#2382ff" : tint(accent, .18));
        c.fillStyle = source === "Instagram" ? instagramGradient(460, height) : gradient;
        c.fillRect(0, 0, 460, height);
        c.save();
        c.beginPath(); c.rect(0, 0, 460, height); c.clip();
        c.lineWidth = 1.6;
        c.strokeStyle = "#ffffff30";
        for (let i = 0; i < 4; i++) {
          c.beginPath(); c.arc(430, height + 102, 111 + i * 21, 0, 2 * Math.PI); c.stroke();
        }
        c.restore();
      }
      if (card.kind === "booking") {
        const { source, title, subtitle, day, hours } = bookingLabels(card);
        const accent = bookingStyles[source][0];
        const subLines = wrap(subtitle, 21, 416);
        const height = 179 + (subLines.length - 1) * 27;
        sourceHeader(source, height);
        text(title, 230, 56, 57, white, "center", 418, 2.6);
        subLines.forEach((line, i) => text(line, 230, 111 + i * 27, 21, white, "center", 416, .65));

        // Let the appointment overlap the source banner, independent of subtitle length.
        y = height - 34;
        rounded(27, y, 406, 107, 16, tint(accent, .78));
        rounded(28, y + 1, 404, 105, 15, white);
        text(day, 48, y + 31, 20, accent, "left", 300, .5);
        text(hours, 48, y + 71, 33, accent, "left", 303, 1.45);
        c.save();
        c.translate(363, y + 31);
        c.strokeStyle = accent;
        c.lineWidth = 3.5;
        c.lineJoin = c.lineCap = "round";
        c.beginPath(); c.roundRect(3, 7, 37, 33, 5); c.stroke();
        c.beginPath();
        c.moveTo(12, 3); c.lineTo(12, 11); c.moveTo(31, 3); c.lineTo(31, 11);
        c.moveTo(3, 17); c.lineTo(40, 17);
        c.moveTo(15, 28); c.lineTo(20, 33); c.lineTo(29, 24);
        c.stroke(); c.restore();

        y += 126;
        const top = y;
        const name = clean(card.name) || "Customer";
        const words = name.split(" ");
        const initials = words[0][0] + (words.length > 1 ? words[words.length - 1][0] : "");
        rounded(28, top, 74, 74, 37, tint(accent, .88));
        text(initials.toUpperCase(), 65, top + 37, 29, accent, "center", 61, 1.1);
        paragraph(name, 29, dark, false, 1.15, 115, 318);
        const address = clean(card.address).replace(/,\s*USA$/i, "");
        if (address) {
          y += 4;
          // Street on its own line, then city, state and ZIP beneath it.
          const split = address.indexOf(",");
          paragraph(split > 0 ? address.slice(0, split) : address, 18, muted, false, 0, 115, 318);
          if (split > 0) paragraph(address.slice(split + 1), 18, muted, false, 0, 115, 318);
        }
        y = Math.max(top + 74, y);
        for (const detail of card.details) {
          y += 6;
          paragraph(detail, 18, muted, false, 0, 115, 318);
        }
        y += 21;
        rect(28, y, 404, 1.2, "#dce4f3");
        brand(accent, 70, 28, y + 19);
        text(phone(card.phone) || "Not provided", 432, y + 42, 25, accent, "right", 300, 1);
        y += 85;
      } else if (socialLead) {
        const source = card.kind === "instagram" ? "Instagram" : card.kind === "meta" ? "Meta" : "Facebook";
        const title = "New " + source + " lead";
        const accent = bookingStyles[source][0];
        sourceHeader(source, 130);
        c.save();
        c.translate(44, 44); c.scale(.82, .82);
        if (source === "Instagram") instagramIcon(0, 0, 19);
        else {
          c.fillStyle = "#ffffff";
          c.beginPath(); c.arc(0, 0, 22, 0, 2 * Math.PI); c.fill();
          const icon = bookingStyles[source][1];
          text(icon, 0, source === "Facebook" ? 5 : 0, icon.length > 1 ? 22 : 34, accent, "center", 36, 1.5);
        }
        c.restore();
        text(title, 73, 44, 23, white, "left", 275, .9);
        brand(white, 75);
        rounded(27, 80, 102, 102, 51, white);
        rounded(34, 87, 88, 88, 44, source === "Instagram" ? "#ffe4f1" : source === "Facebook" ? "#dceaff" : tint(accent, .87));
        const name = clean(card.name) || "Customer";
        const words = name.split(" ");
        const initials = words[0][0] + (words.length > 1 ? words[words.length - 1][0] : "");
        text(initials.toUpperCase(), 78, 132, 29, accent, "center", 74, 1);
        y = 193;
        paragraph(name, 37, dark, false, 1.45, 29, 400);
        if (card.city) paragraph(card.city, 22, muted, false, 0, 30, 400);
        y += 18;
        rect(30, y, 400, 1.2, "#dce4f3");
        text("Phone", 30, y + 32, 21, muted);
        text(phone(card.phone) || "Not provided", 430, y + 31, 25, accent, "right", 295, 1);
        y += 69;
      } else if (card.kind === "question") {
        rect(0, 0, 460, canvas.height / scale, "#f8f6ff");
        rounded(29, 30, 34, 25, 9, plum);
        c.beginPath(); c.moveTo(35, 51); c.lineTo(35, 61); c.lineTo(45, 51); c.fill();
        for (let i = 0; i < 3; i++) rounded(37 + i * 7, 41, 3.5, 3.5, 1.75, white);
        text("Ask 805", 76, 44, 25, plum, "left", 240, 1);
        brand(plum);
        const lines = wrap(card.question, 23, 346);
        const bubbleHeight = 39 + lines.length * 36;
        rounded(28, 89, 386, bubbleHeight, 24, "#e6dffb");
        y = 89 + bubbleHeight;
        c.beginPath(); c.moveTo(58, y - 7); c.lineTo(38, y + 15); c.lineTo(40, y - 20); c.fill();
        lines.forEach((line, i) => text(line, 48, 125 + i * 36, 23, dark, "left", 346, .35));
        y += 25;
        if (card.page) {
          paragraph("From  " + card.page, 18, muted, false, 0, 30, 400);
          y += 15;
        }
        paragraph(card.name, 27, dark, false, 1, 30, 400);
        text(phone(card.phone), 30, y + 20, 22, plum, "left", 400, .7);
        y += 57;
      } else if (card.kind === "weekly") {
        rect(0, 0, 460, 416, "#faf9f0");
        rect(0, 0, 460, 7, forest);
        text("Weekly sales", 26, 51, 35, forest, "left", 310, .6, true);
        brand(forest);
        rect(28, 91, 404, 1.5, forest);
        rect(28, 96, 404, .75, forest);
        text(card.period + "   /   5 PM Pacific", 29, 123, 18, forest, "left", 402);
        text(cents(card.totalCents), 24, 179, 60, forest, "left", 410, 1.6);
        text("Verified gross sales this week", 29, 227, 20, forest, "left", 400, .6);
        for (let x = 29; x < 430; x += 9) rect(x, 254, 5, 1.4, "#98a997");
        text("Month to date", 29, 287, 20, forest, "left", 147, .6);
        text(cents(card.monthCents), 431, 287, 32, forest, "right", 246, 1);
        rect(29, 319, 402, 1, "#98a997");
        text(card.count + (card.count === 1 ? " verified sale" : " verified sales"), 29, 365, 21, dark, "left", 184, .6);
        if (card.review) {
          rounded(226, 342, 205, 46, 8, "#ffebcc");
          text(card.review + (card.review === 1 ? " needs review" : " need review"), 328, 365, 20, "#8d4a11", "center", 187, .55);
        }
        y = 416;
      } else if (card.kind === "reminders" && card.page) {
        rect(0, 0, 460, 1320, "#fffdf8");
        rect(0, 0, 460, 99, dark);
        text("Update Needed", 24, 34, 29, white, "left", 300, 1);
        brand(white, 70);
        text(card.date + "   /   " + card.total + " open", 25, 74, 17, "#dfebfb", "left", 290);
        text(card.page + " of " + card.pages, 432, 77, 16, "#dfebfb", "right", 95);
        y = 107;
        let previous = "";
        for (const [line, label] of card.rows) {
          if (label !== previous) {
            rounded(17, y + 7, 426, 36, 6, "#faeacb");
            text(label, 29, y + 25, 19, "#754509", "left", 390, .7);
            previous = label;
            y += 48;
          }
          const [name, reference, product] = line.split("\n");
          text(name, 29, y + 20, 19, dark, "left", reference ? 281 : 400, .3);
          text(reference || "", 431, y + 20, 16, muted, "right", 113);
          if (product) text(product, 29, y + 42, 16, muted, "left", 399);
          y += product ? 61 : 41;
          rect(28, y, 403, .7, "#d7dde4");
        }
        y += 18;
      } else if (card.kind === "reminders") {
        const step = card.rows.length > 12 ? 47 : 59;
        y = 119 + step * card.rows.length;
        rect(0, 0, 460, y, "#fffefb");
        rect(0, 0, 9, y, "#d79534");
        text("Staff reminders", 33, 43, 27, dark, "left", 310, 1.1);
        brand(dark);
        text(card.date + "   /   5 PM", 34, 83, 19, muted, "left", 269);
        text(card.total + " open", 429, 85, 19, "#9d5612", "right", 122, .7);
        card.rows.forEach(([name, action], i) => {
          const top = 112 + i * step;
          const mid = top + step / 2;
          rect(33, top, 396, 1.1, "#dce0e6");
          c.beginPath(); c.arc(45, mid, 9, 0, 2 * Math.PI);
          c.strokeStyle = "#c48b3b"; c.lineWidth = 1.6; c.stroke();
          text(name, 68, mid, 21, dark, "left", 202, .8);
          text(action, 429, mid, 20, muted, "right", 148);
        });
      }
      c.restore();
      y = Math.ceil(y * scale);
    } else {
      const cancelled = card.action === "canceled";
      const moved = card.action === "rescheduled";
      const [subject, accent] = cancelled ? ["CANCELLED", "#b41d32"] : ["RESCHEDULED", "#925008"];
      rect(0, 0, 900, 150, accent);
      const whiteLogo = createCanvas(195, 128);
      const mark = whiteLogo.getContext("2d");
      mark.drawImage(logo, 0, 0, 195, 128);
      mark.globalCompositeOperation = "source-in";
      mark.fillStyle = "#ffffff";
      mark.fillRect(0, 0, 195, 128);
      c.drawImage(whiteLogo, 42, 12);
      text(subject, 852, 74, 42, "#ffffff", "right", 565, 1.7);
      const end = card.endAt && Number.isFinite(Date.parse(card.endAt)) ? " – " + time(card.endAt) : "";
      c.strokeStyle = "#d9e1e5"; c.lineWidth = 3; c.strokeRect(48, 193, 161, 163);
      rect(48, 193, 161, 55, accent);
      text(pacific(card.startAt, { month: "short" }).toUpperCase(), 128, 220, 34, "#ffffff", "center", 151, 1);
      text(pacific(card.startAt, { day: "numeric" }), 128, 301, 77, navy, "center", 145, 2);
      text(pacific(card.startAt, { weekday: "long" }) + " · " + pacific(card.startAt, { year: "numeric" }), 250, 228, 40);
      text(time(card.startAt) + end, 250, 308, end ? 52 : 78, navy, "left", 602, 2.4);
      rect(48, 395, width, 3, "#dce4e9");
      y = 425;
      if (moved && card.previousStartAt) {
        const was = pacific(card.previousStartAt, { month: "short", day: "numeric", year: "numeric" });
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
      } else footer("New time", phone(card.phone), accent, "#fff2dc");
    }
  }
  if (y > canvas.height) throw new Error("Receipt too tall");
  const output = createCanvas(900, y);
  const out = output.getContext("2d");
  if (newBooking || socialLead || card.kind === "question" || card.kind === "reminders" || card.kind === "weekly") {
    out.beginPath(); out.roundRect(0, 0, 900, y, 33); out.clip();
  }
  out.drawImage(canvas, 0, 0);
  return output.encode("png");
}
