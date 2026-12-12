"use client";

import { ContractPrintItems, type ItemsPerPage } from "./ContractPrintItems";

import { CommercialQuoteSchedule } from "./CommercialQuoteSchedule";

import { contractTotalSavings, contractLinePrices, type ContractLinePrice } from "@/lib/quote/contract-line-pricing";

import {IN_HOUSE_SCHEDULE,IN_HOUSE_TERMS,scheduleAmounts} from "@/lib/crm/payment-schedule";
import {unpaidCents,installmentStatus} from "@/lib/crm/in-house-plan-model";
import { customerQuoteText } from "@/lib/crm/customer-quote-branding";

import { useEffect, useId, useRef, useState } from "react";
import { QuoteLineItemCard } from "@/components/quote/QuoteLineItemCard";
import type { PublicQuote } from "@/lib/crm/public-quote";
import type { PaymentOptions } from "@/lib/finance/payment-options";
import type { QuotePaymentState, QuotePaymentType } from "@/lib/crm/quote-payment-state";
import { SignQuote } from "./SignQuote";
import { type QuoteWalletConfig } from "./QuoteWalletButtons";
import styles from "./QuoteSelection.module.css";
import { copyPaymentText } from "./copyPaymentText";
import {
  type CustomerContractTerms,
  PAYMENT_AT_INSTALLATION_SECTION,
  SHUTTER_MANUFACTURER_WARRANTY_SECTIONS,
} from "@/lib/crm/customer-contract-terms";

function money(n: number): string {
  return (Number(n) || 0).toLocaleString("en-US", { style: "currency", currency: "USD" });
}

function customerPhoneDisplay(phone: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  const local = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  if (local.length !== 10) return phone.trim();
  return `(${local.slice(0, 3)}) ${local.slice(3, 6)}-${local.slice(6)}`;
}

type LiveMoney = {
  subtotal: number;
  fees: number;
  discount: number;
  tax: number;
  total: number;
  depositDue: number;
  balanceDue: number;
  payment: QuotePaymentState;
};

/** Interactive line-item table + totals + sign block. Supports the "Purchase all
 *  / Purchase some" flow: the customer can check a subset of windows and the total
 *  recomputes (via the server engine) for only the chosen items. */
export function QuoteSelection({ printItemsPerPage = 1, quote, paymentOptions, previewOnly = false, contractTerms }: { printItemsPerPage?: ItemsPerPage; contractTerms?: CustomerContractTerms; quote: PublicQuote; paymentOptions?: PaymentOptions | null; walletConfig?: QuoteWalletConfig | null; previewOnly?: boolean }) {
  const isInHouse = quote.paymentSchedule === IN_HOUSE_SCHEDULE;
  const warrantySections = contractTerms?.sections.filter(section => section.heading !== "Payment at Installation" && section.heading !== IN_HOUSE_TERMS.heading) || SHUTTER_MANUFACTURER_WARRANTY_SECTIONS;
  const paymentSection = isInHouse ? contractTerms?.sections.find(section => section.heading === IN_HOUSE_TERMS.heading) || IN_HOUSE_TERMS : contractTerms?.sections.find(section => section.heading === "Payment at Installation") || PAYMENT_AT_INSTALLATION_SECTION;
  const fullFees = quote.fees.reduce((s, f) => s + f.amount, 0);
  const fullMoney: LiveMoney = {
    subtotal: quote.subtotal,
    fees: fullFees,
    discount: quote.discount,
    tax: quote.tax,
    total: quote.total,
    depositDue: quote.depositDue,
    balanceDue: quote.balanceDue,
    payment: quote.payment,
  };
  const [mode, setMode] = useState<"all" | "some">("all");
  const [selected, setSelected] = useState<Set<string>>(new Set(quote.lines.map((l) => l.id)));
  const [computedMoney, setLive] = useState<LiveMoney>(fullMoney);
  const selectionKey = mode === "all" ? "all" : JSON.stringify([...selected].sort());
  const [computedKey, setComputedKey] = useState("all");
  const [totalError, setTotalError] = useState<string | null>(null);
  const [totalRetry, setTotalRetry] = useState(0);
  const signatureFormId = useId();
  const [consented, setConsented] = useState(false);
  const [signingBusy, setSigningBusy] = useState(false);
  const live = mode === "all" ? fullMoney : computedMoney;
  const [computing, setComputing] = useState(false);
  const [cardBusy, setCardBusy] = useState<QuotePaymentType | null>(null);
  const [cardMessage, setCardMessage] = useState<string | null>(null);
  const [copiedPayment, setCopiedPayment] = useState<"zelle" | null>(null);
  const [copyFailed, setCopyFailed] = useState<"zelle" | null>(null);
  const [signedNow, setSignedNow] = useState(false);
  const checkoutPending = useRef(false);
  const reqId = useRef(0);
  const copyResetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (copyResetTimer.current) clearTimeout(copyResetTimer.current);
  }, []);

  useEffect(() => {
    const id = ++reqId.current;
    const controller = new AbortController();
    setTotalError(null);
    if (previewOnly || mode === "all" || selected.size === 0) {
      setComputing(false);
      return () => { ++reqId.current; controller.abort(); };
    }
    setComputing(true);
    const handle = setTimeout(async () => {
      const timeout = setTimeout(() => controller.abort(), 15_000);
      try {
        const res = await fetch(`/api/quote/${quote.token}/total`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ selectedLineIds: [...selected] }), signal: controller.signal,
        });
        const data = await res.json();
        if (!res.ok || !data || !["subtotal", "fees", "discount", "tax", "total", "depositDue", "balanceDue"]
          .every(key => typeof data[key] === "number" && Number.isFinite(data[key])) || !data.payment) {
          throw new Error("We couldn't verify the total for these items. Please try again.");
        }
        if (id === reqId.current) {
          setLive(data);
          setComputedKey(selectionKey);
        }
      } catch {
        if (id === reqId.current) setTotalError("We couldn't verify the total for these items. Please try again.");
      } finally {
        clearTimeout(timeout);
        if (id === reqId.current) setComputing(false);
      }
    }, 250);
    return () => { clearTimeout(handle); ++reqId.current; controller.abort(); };
  }, [mode, previewOnly, selected, quote.token, selectionKey, totalRetry]);

  const contractSigned = quote.signed || signedNow;
  const allowSelection = quote.status !== "sold" && !previewOnly && !quote.superseded && !contractSigned && !quote.wholeQuoteOffer && quote.lines.length > 1;
  const selectionEmpty = mode === "some" && selected.size === 0;
  const totalPending = mode === "some" && !selectionEmpty && (computing || computedKey !== selectionKey);
  const priceLines = quote.lines.filter(line => line.priceReady && (mode === "all" || selected.has(line.id)))
    .flatMap<ContractLinePrice>(line => line.showDesignOptions && line.designOptions.length > 1
      ? line.designOptions.map(option => ({ ...option, id: `${line.id}/${option.id}` })) : [line]);
  const linePricing = contractLinePrices(totalPending || totalError ? [] : priceLines, live.discount, live.fees, quote.adjustments.discountPercent);
  const totalSavings = totalPending || totalError ? 0 : contractTotalSavings(priceLines, live.discount);
  const actionBlocked = totalPending || Boolean(totalError) || signingBusy;
  const acknowledgedTotal = live.total;
  const selectedLineIds = mode === "some" ? [...selected] : undefined;
  const canSign = !quote.superseded && !["archived", "lost"].includes(quote.status) && !contractSigned && quote.allPriced && quote.total > 0;
  const showActionPanel = !previewOnly && !quote.superseded && (canSign || Boolean(paymentOptions));
  const nextInstallment=quote.inHousePlan?.installments.find(i=>unpaidCents(i)>0);
  const planCollectible=!quote.signed || ["waiting_deposit","active"].includes(quote.inHousePlan?.status||"");
  const paymentType = isInHouse ? !planCollectible ? null : nextInstallment ? nextInstallment.number===1?"deposit":"balance" : quote.signed?null:"deposit" : live.payment.available ? live.payment.dueType : null;
  const paymentAmount=isInHouse ? nextInstallment ? unpaidCents(nextInstallment)/100 : quote.signed?0:live.depositDue : live.payment.amountDue;
  const paymentLabel = isInHouse && nextInstallment ? `Payment ${nextInstallment.number} of 3 remaining` : paymentType === "deposit" ? "Deposit due" : paymentType === "balance" ? "Balance due" : null;
  const depositReady = contractSigned && paymentType === "deposit";
  const customerPhone = customerPhoneDisplay(quote.customerPhone);
  const customerInformation = [
    quote.customerName,
    quote.customerAddress,
    customerPhone,
    quote.customerEmail,
  ].filter((detail): detail is string => Boolean(detail));

  async function startCardCheckout(type: QuotePaymentType, installmentId?: string) {
    if (checkoutPending.current || actionBlocked || selectionEmpty) return;
    checkoutPending.current = true;
    setCardMessage(null);
    setCardBusy(type);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30_000);
    try {
      const res = await fetch(`/api/quote/${quote.token}/checkout`, {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...(isInHouse&&nextInstallment?{installmentId:installmentId||nextInstallment.id}:{}), paymentType: type, ...(selectedLineIds ? { selectedLineIds } : {}) }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && typeof data?.url === "string" && data.url.startsWith("https://")) {
        window.location.href = data.url;
        return;
      }
      throw new Error(data?.message || "Could not start secure checkout.");
    } catch (e) {
      setCardMessage(controller.signal.aborted
        ? "Secure checkout took too long to open. Please try again."
        : e instanceof TypeError
          ? "We couldn't connect to secure checkout. Check your connection and try again."
          : e instanceof Error ? e.message : "Secure checkout unavailable. Please try again.");
    } finally {
      clearTimeout(timeout);
      checkoutPending.current = false;
      setCardBusy(null);
    }
  }

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function chooseSome() {
    setMode("some");
    setSelected(new Set());
  }

  async function copyPaymentValue(kind: "zelle", value: string) {
    const copied = await copyPaymentText(value);

    setCopiedPayment(copied ? kind : null);
    setCopyFailed(copied ? null : kind);
    if (copyResetTimer.current) clearTimeout(copyResetTimer.current);
    copyResetTimer.current = setTimeout(() => {
      setCopiedPayment(null);
      setCopyFailed(null);
    }, 2400);
  }

  return (
    <>
      {quote.superseded ? <p className={styles.purchaseHelp}>Another option was accepted for this project. This proposal is retained as a Pending Quote. Contact us to revisit it.</p> : null}
      {quote.wholeQuoteOffer && !quote.signed ? <p className={styles.purchaseHelp}>Your savings offer applies to this complete quote. Contact us if you would like to change the project.</p> : null}
      {allowSelection ? (
        <div className={styles.purchaseSelector}>
          <span className={styles.purchaseHeading}>Purchase:</span>
          <label className={styles.purchaseOption} data-selected={mode === "all"}>
            <input className={styles.purchaseRadio} type="radio" disabled={signingBusy} name="purchase-mode" checked={mode === "all"} onChange={() => setMode("all")} />
            <span>All</span>
          </label>
          <label className={styles.purchaseOption} data-selected={mode === "some"}>
            <input className={styles.purchaseRadio} type="radio" disabled={signingBusy} name="purchase-mode" checked={mode === "some"} onChange={chooseSome} />
            <span>Some</span>
          </label>
          {mode === "some" ? (
            <span className={styles.purchaseHelp}>Please select the line items you wish to purchase.</span>
          ) : null}
        </div>
      ) : null}

      {showActionPanel ? (
        <nav className={`${styles.mobileActionBar} no-print`} aria-label="Contract actions">
          {canSign && (consented && !selectionEmpty ? (
            <button type="submit" form={signatureFormId} className={styles.mobileActionButton} disabled={actionBlocked}>
              {signingBusy ? "Submitting…" : "Approve contract"}
            </button>
          ) : (
            <a className={styles.mobileActionButton} href="#sign-contract">Go to signature</a>
          ))}
          {!quote.superseded && paymentOptions && paymentType ? (
            <a
              className={`${styles.mobileActionButton} ${styles.mobileActionButtonSecondary} ${depositReady ? styles.mobileActionButtonPaymentReady : ""}`}
              href="#payment"
            >
              {paymentType === "deposit" ? "Pay deposit here" : "Pay balance here"}
            </a>
          ) : null}
        </nav>
      ) : null}

      <div className={`${styles.contractLayout} ${showActionPanel ? styles.contractLayoutWithMobileActions : styles.contractLayoutSingle}`}>
        <section className={styles.orderSummary} aria-labelledby="order-summary-heading">
          <div className={styles.orderSummaryHeader}>
            <h2 id="order-summary-heading">{quote.quoteType === "commercial" ? "Commercial scope and pricing" : "Contract"}</h2>
            {contractSigned ? <span className={styles.signedBadge} role="status">Contract Signed</span> : null}
            <span className={styles.customerInformationInline} role="group" aria-label="Customer information">
              {customerInformation.map((detail, index) => (
                <span className={styles.customerInformationItem} key={`${index}-${detail}`}>
                  <span className={styles.customerInformationSeparator} aria-hidden="true">·</span>
                  <span>{detail}</span>
                </span>
              ))}
            </span>
          </div>

          {!previewOnly && !quote.signed && !quote.allPriced ? <p style={selectionNotice}>A few items are still being finalized. We&apos;ll notify you the moment this contract is ready to approve.</p> : null}

          <p style={{ margin: "0 0 10px", fontSize: 11, color: "#5b5b58" }}>Left and right are viewed from inside the room.</p>
          <div className={styles.orderLines}>
            {quote.quoteType === "commercial" ? (
              <CommercialQuoteSchedule lines={quote.lines} selected={selected} selectionEnabled={allowSelection && mode === "some"} disabled={signingBusy} onToggle={toggle} />
            ) : <ContractPrintItems count={printItemsPerPage} quote={quote} items={quote.lines.map((line, lineIndex) => {
              const isChecked = selected.has(line.id);
              const dimmed = mode === "some" && !isChecked;
              const configurations = line.priceReady && line.showDesignOptions && line.designOptions.length
                ? line.designOptions
                : [{ id: line.id, label: "", productName: line.productName, styleName: line.styleName, options: line.priceReady ? line.options : [], valanceArtId: line.valanceArtId, frameProfileId: line.frameProfileId, illustrationGeometry: line.illustrationGeometry, lineTotal: line.lineTotal, priceReady: line.priceReady }];
              return (
                <div key={line.id} style={{ opacity: dimmed ? 0.4 : 1, display: "grid", gap: 12 }}>
                  {configurations.map((configuration, configurationIndex) => (
                    <QuoteLineItemCard
                      key={configuration.id}
                      audience="customer"
                      lineNumber={lineIndex + 1}
                      room={line.room}
                      productType={configuration.productName}
                      optionLabel={configuration.label || undefined}
                      styleName={configuration.styleName}
                      options={configuration.options}
                      valanceArtId={configuration.valanceArtId}
                      frameProfileId={configuration.frameProfileId}
                      illustrationGeometry={configuration.illustrationGeometry}
                      price={configuration.priceReady ? money(configurations.length > 1 ? configuration.lineTotal : line.lineTotal) : "Pricing in progress"}
                      priceLabel={configurations.length > 1 ? "Option total" : "Item total"}
                      pricing={linePricing.get(configurations.length > 1 ? `${line.id}/${configuration.id}` : line.id)}
                      quantity={line.quantity}
                      notice={line.discountPercent > 0 ? `${line.discountPercent}% off applied` : undefined}
                      selection={allowSelection && mode === "some" && configurationIndex === 0 ? (
                        <label className={styles.lineSelect}>
                          <input type="checkbox" disabled={signingBusy} checked={isChecked} onChange={() => toggle(line.id)} aria-label={`Select item ${lineIndex + 1}: ${line.room}`} />
                          <span>Select item</span>
                        </label>
                      ) : undefined}
                    />
                  ))}
                  {configurations.length > 1 ? <div className={styles.orderLineHeader}>
                    <span>Item {String(lineIndex + 1).padStart(2, "0")} total · {line.room}</span>
                    <strong className={styles.linePrice}>{line.priceReady ? money(line.lineTotal) : "Pricing in progress"}</strong>
                  </div> : null}
                </div>
              );
            })} />}
            {quote.lines.length === 0 ? <p className={styles.emptyDetails}><em>This contract is still being prepared.</em></p> : null}
          </div>

          <div className={styles.orderTotals}>
            <PricingSummary quote={quote} live={live} computing={totalPending && !totalError} totalSavings={totalSavings} />
            {totalError ? <div role="alert"><p>{totalError}</p><button type="button" onClick={() => setTotalRetry(value => value + 1)}>Try updating total again</button></div> : null}
          </div>
        </section>

        {showActionPanel ? (
          <aside className={`${styles.actionPanel} no-print`} aria-label="Sign contract and make a payment">
            <div className={styles.actionPanelHeader}>
              <strong>{contractSigned ? "Contract Signed" : "Sign contract here"}</strong>
            </div>

            {canSign || signedNow ? (
              <section
                id="sign-contract"
                className={styles.actionSection}
                aria-label={signedNow ? "Contract signed" : undefined}
                aria-labelledby={signedNow ? undefined : "sign-contract-heading"}
              >
                {signedNow ? (
                  <SignQuote
                    token={quote.token}
                    customerName={quote.customerName}
                    total={acknowledgedTotal}
                    selectedLineIds={selectedLineIds}
                    done
                    placement="top"
                    compact
                  />
                ) : (
                  <>
                    <div className={styles.actionStep}><span>1</span><strong id="sign-contract-heading">Sign the contract</strong></div>
                    {selectionEmpty ? (
                      <p className={styles.actionNotice}>Select at least one item below before signing.</p>
                    ) : (
                      <SignQuote
                        token={quote.token}
                        customerName={quote.customerName}
                        total={acknowledgedTotal}
                        selectedLineIds={selectedLineIds}
                        formId={signatureFormId}
                        onConsentChange={setConsented}
                        onSigned={() => setSignedNow(true)}
                        onBusyChange={setSigningBusy}
                        disabled={actionBlocked}
                        placement="top"
                        compact
                      />
                    )}
                  </>
                )}
              </section>
            ) : null}

            {paymentOptions ? (
              <section
                id="payment"
                className={`${styles.actionSection} ${depositReady ? styles.actionSectionPaymentReady : ""}`}
                aria-labelledby="payment-heading"
                data-payment-ready={depositReady || undefined}
              >
                <div className={styles.actionStep}>
                  <span>{canSign || signedNow ? "2" : "1"}</span>
                  <strong id="payment-heading">{paymentType === "deposit" ? "Make a deposit" : "Make a payment"}</strong>
                </div>
                {!live.payment.available ? (
                  <p className={styles.actionNotice}>We couldn&apos;t verify the current amount due. Please refresh or call {quote.business.phone}.</p>
                ) : paymentType && paymentLabel ? (
                  <>
                    <div className={styles.amountDue}>
                      <span>{paymentLabel}</span>
                      <strong>{money(paymentAmount)}</strong>
                    </div>
                    <button
                      type="button"
                      className={styles.cardPaymentButton}
                      disabled={cardBusy !== null || selectionEmpty || actionBlocked}
                      onClick={() => startCardCheckout(paymentType)}
                    >
                      {cardBusy === paymentType ? "Opening secure card checkout…" : `Pay ${paymentType} with card`}
                    </button>
                    {cardMessage ? <p role="alert" className={styles.paymentError}>{cardMessage}</p> : null}
                    <div className={styles.peerPayments}>
                      <div className={styles.peerPaymentDetails} aria-live="polite">
                        <button
                          type="button"
                          className={styles.copyPaymentButton}
                          onClick={() => copyPaymentValue("zelle", paymentOptions.zelleDestination)}
                          aria-label={`Copy Zelle phone number ${paymentOptions.zelleDestination}`}
                        >
                          <span>Zelle</span>
                          <strong>{paymentOptions.zelleDestination}</strong>
                          <small>{copiedPayment === "zelle" ? "Copied to clipboard ✓" : copyFailed === "zelle" ? "Couldn’t copy — press and hold" : "Tap to copy"}</small>
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <p className={styles.paidMessage}>{isInHouse&&!planCollectible?"Payment collection is paused. Please call or text 805-806-9344 for help.":"No payment is currently due."}</p>
                )}
              </section>
            ) : null}
          </aside>
        ) : null}

        <div className={styles.contractContent}>
          {!isInHouse && !previewOnly && !quote.superseded && paymentOptions && live.payment.available && live.payment.outstanding > 0 ? (
            <div className="no-print" style={financingBox}>
              <FinancingOptions
                quoteNumber={quote.quoteNumber}
                financeAmount={live.payment.outstanding}
              />
            </div>
          ) : null}

      {quote.hasOnyxShutters ? (
        <details open style={termsBox}>
          <summary style={summaryStyle}>{warrantySections[0].heading}</summary>
          <div style={{ marginTop: 10 }}>
            <p style={{ margin: "0 0 10px" }}>{warrantySections[0].paragraphs?.[0]}</p>
            <strong style={{ color: "#0b0b0b" }}>{warrantySections[1].heading}</strong>
            <ul style={termsList}>
              {warrantySections[1].bullets?.map((term) => <li key={term}>{term}</li>)}
            </ul>
            <p style={{ margin: "10px 0 0" }}>{warrantySections[1].paragraphs?.[0]}</p>
            <strong style={{ display: "block", marginTop: 12, color: "#0b0b0b" }}>
              {warrantySections[2].heading}
            </strong>
            <ul style={termsList}>
              {warrantySections[2].bullets?.map((term) => <li key={term}>{term}</li>)}
            </ul>
            <strong style={{ display: "block", marginTop: 12, color: "#0b0b0b" }}>
              {warrantySections[3].heading}
            </strong>
            <p style={{ margin: "6px 0 0" }}>{warrantySections[3].paragraphs?.[0]}</p>
            <p style={{ margin: "10px 0 0" }}>{warrantySections[3].paragraphs?.[1]}</p>
          </div>
        </details>
      ) : null}

      {isInHouse&&<section style={termsBox} aria-label="Three-payment schedule"><strong>Payment schedule</strong>{(quote.inHousePlan?.installments||(live.total>=0.03?scheduleAmounts(live.total):[0,0,0]).map((c,n)=>({id:String(n),plan_id:"",number:n+1,amount_cents:c,paid_cents:0,due_date:null}))).map(i=><p key={i.id}>Payment {i.number} of 3: {money(i.amount_cents/100)} · Received {money(i.paid_cents/100)} · Remaining {money(unpaidCents(i)/100)}<br/>{i.due_date?`Due ${i.due_date}`:i.number===1?"Upon acceptance":`${i.number-1} calendar month${i.number===3?"s":""} after full deposit`} · {installmentStatus(i)}{"paid_at" in i&&i.paid_at?` · Receipt date ${i.paid_at}`:""}{"payment_method" in i&&i.payment_method?` · ${i.payment_method}`:""}{quote.signed&&planCollectible&&unpaidCents(i)>0&&<><br/><button type="button" disabled={cardBusy!==null||actionBlocked} className={styles.cardPaymentButton} onClick={()=>startCardCheckout(i.number===1?"deposit":"balance",i.id)}>Pay payment {i.number} of 3</button></>}</p>)}{quote.inHousePlan&&<p>{quote.inHousePlan.status==="waiting_deposit"?"Waiting for full deposit":quote.inHousePlan.status}</p>}</section>}
      {/* Balance terms — shown above the sign section */}
      <div style={termsBox}>
        <strong style={{ color: "#0b0b0b" }}>{paymentSection.heading}</strong>
        <p style={{ margin: "6px 0 0" }}>{paymentSection.paragraphs?.[0]}</p>
        <p style={{ margin: "10px 0 0" }}>{paymentSection.paragraphs?.[1]}</p>
      </div>

        </div>
      </div>
    </>
  );
}

function PricingSummary({ quote, live, computing, totalSavings }: { quote: PublicQuote; live: LiveMoney; computing: boolean; totalSavings: number }) {
  const depositSatisfied = live.payment.available && live.depositDue > 0 && live.payment.depositPaid >= live.depositDue;
  return <div style={pricingSummary}>
    <Row label="Subtotal" value={money(live.subtotal)} />
    {quote.fees.map((fee, i) => <Row key={i} label={customerQuoteText(fee.name) || "Additional fee"} value={money(fee.amount)} />)}
    {live.discount > 0 ? <div style={{ color: "#dc2626", fontWeight: 700 }} data-discount-row><Row label={contractDiscountLabel(quote.adjustments)} value={`- ${money(live.discount)}`} /></div> : null}
    {live.tax > 0 ? <Row label="Tax" value={money(live.tax)} /> : null}
    {quote.sourceTotalAdjustment ? <Row label="Contract adjustment" value={`${quote.sourceTotalAdjustment > 0 ? "" : "- "}${money(Math.abs(quote.sourceTotalAdjustment))}`} /> : null}
    <div style={{ borderTop: "2px solid #0b0b0b", marginTop: 8, paddingTop: 8 }}><Row label="Total" value={money(live.total)} strong /></div>
    {live.depositDue > 0 ? <Row label={depositSatisfied ? "Deposit paid" : "Deposit"} value={money(live.depositDue)} highlight={!depositSatisfied && live.payment.dueType === "deposit"} /> : null}
    {live.balanceDue > 0 ? <Row label="Balance" value={money(live.balanceDue)} /> : null}
    {totalSavings > 0 ? <div style={{ color: "#047857", borderTop: "1px solid #d1d5db", marginTop: 8, paddingTop: 8 }} data-total-savings><Row label="Total You Save" value={money(totalSavings)} strong /></div> : null}
    {computing ? <p style={{ fontSize: 12, opacity: 0.6, margin: "6px 0 0" }}>Updating total…</p> : null}
  </div>;
}

/** Name the percent only when it alone produced the discount. */
export function contractDiscountLabel(adj: Pick<PublicQuote["adjustments"], "discountPercent" | "discountFlat">): string {
  const percent = Number(adj.discountPercent) || 0;
  return percent > 0 && !(Number(adj.discountFlat) > 0) ? `Discount (${Number(percent.toFixed(2))}%)` : "Discount";
}

function Row({ label, value, strong, highlight }: { label: string; value: string; strong?: boolean; highlight?: boolean }) {
  return (
    <div style={highlight ? depositDueRow : { display: "flex", justifyContent: "space-between", padding: "4px 0", fontSize: strong ? 20 : 15 }}>
      <span style={{ opacity: highlight ? 1 : 0.8 }}>{label}</span>
      <span style={{ fontWeight: strong || highlight ? 700 : 500 }}>{value}</span>
    </div>
  );
}

const selectionNotice = { margin: "0 0 16px", padding: "14px 16px", border: "1px solid #b8b6ae", borderRadius: 10, background: "#f4f4f2", color: "#4d4d49" } as const;
const pricingSummary = { width: "100%", marginLeft: "auto" } as const;
const financingBox = {
  border: "1px solid #d8d8d2",
  borderRadius: 10,
  padding: 16,
  marginTop: 16,
  background: "#fbfbfa",
} as const;
const depositDueRow = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  marginTop: 6,
  padding: "8px 10px",
  border: "2px solid #dc2626",
  borderRadius: 8,
  background: "#fff1f2",
  color: "#991b1b",
  fontSize: 15,
  fontWeight: 700,
} as const;
const termsBox = {
  marginTop: 20,
  padding: 14,
  border: "1px solid #d8d8d2",
  borderRadius: 8,
  background: "#fbfbfa",
  fontSize: 13,
  lineHeight: 1.6,
  color: "#4d4d49",
} as const;
const summaryStyle = {
  cursor: "pointer",
  fontSize: 15,
  fontWeight: 700,
  color: "#0b0b0b",
} as const;
const termsList = {
  margin: "6px 0 0",
  paddingLeft: 20,
} as const;
const discountTag = {
  display: "inline-block",
  marginTop: 4,
  fontSize: 12,
  fontWeight: 600,
  color: "#6b530a",
  background: "#faf3d6",
  border: "1px solid #b9a23e",
  borderRadius: 999,
  padding: "2px 8px",
} as const;

const FINANCING_SMS_NUMBER = "+18058069344";

function financingSmsHref(body: string) {
  return `sms:${FINANCING_SMS_NUMBER}?&body=${encodeURIComponent(body)}`;
}

function FinancingOptions({ quoteNumber, financeAmount }: { quoteNumber: string | null; financeAmount: number }) {
  const monthly = financeAmount > 0 ? Math.round((financeAmount / 2) * 100) / 100 : 0;
  const quoteRef = quoteNumber ? ` for quote ${quoteNumber}` : "";

  const card = {
    border: "2px solid #0b0b0b",
    background: "#ffffff",
    flex: "1 1 250px",
    minWidth: 240,
    display: "flex",
    flexDirection: "column",
  } as const;
  const bar = {
    background: "#0b0b0b",
    color: "#ffffff",
    padding: "9px 13px",
    fontSize: 11,
    letterSpacing: "0.12em",
    textTransform: "uppercase",
    fontWeight: 700,
  } as const;
  const inner = { padding: "14px 13px 13px", display: "flex", flexDirection: "column", flex: 1 } as const;
  const logoRow = {
    height: 84,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderBottom: "1px solid #d8d8d2",
    marginBottom: 10,
    paddingBottom: 8,
  } as const;
  const big = { fontSize: 26, fontWeight: 700, lineHeight: 1.05, color: "#0b0b0b" } as const;
  const bigSub = {
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: "0.08em",
    color: "#6b6b66",
    margin: "4px 0 10px",
  } as const;
  const checkLine = { fontSize: 13, lineHeight: 1.5, padding: "2px 0", color: "#0b0b0b" } as const;
  const cta = {
    display: "block",
    textAlign: "center",
    background: "#0b0b0b",
    color: "#ffffff",
    textDecoration: "none",
    padding: "11px 13px",
    borderRadius: 4,
    fontSize: 13,
    fontWeight: 700,
    marginTop: "auto",
  } as const;

  return (
    <div style={{ borderTop: "1px solid #d8d8d2", marginTop: 20, paddingTop: 16 }}>
      <div
        style={{
          textAlign: "center",
          fontSize: 12,
          letterSpacing: "0.16em",
          textTransform: "uppercase",
          fontWeight: 700,
          color: "#0b0b0b",
        }}
      >
        In-House Payment Plan
      </div>
      <p style={{ textAlign: "center", fontSize: 13, color: "#6b6b66", margin: "6px 0 14px" }}>
        Ask about spreading your remaining balance over monthly payments.
      </p>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "stretch" }}>
        <div style={card}>
          <div style={bar}>805 In-House Plan</div>
          <div style={inner}>
            <div style={logoRow}>
              <img src="/brand/805-shutters-logo-exact-transparent.png" alt="805 Shutters" style={{ height: 76, width: "auto" }} />
            </div>
            <div style={big}>
              {monthly > 0 ? (
                <>
                  {money(monthly)}
                  <span style={{ fontSize: 13, fontWeight: 400 }}>/mo</span>
                </>
              ) : (
                "0% Interest"
              )}
            </div>
            <div style={bigSub}>{monthly > 0 ? "After 50% deposit · two balance payments · 0% interest" : "Three payments · no credit application"}</div>
            <div style={checkLine}>&#10003;&nbsp; 50% deposit, then two payments of 25%</div>
            <div style={checkLine}>&#10003;&nbsp; Balance payments due one and two months after the full deposit</div>
            <div style={{ height: 12 }} />
            <a style={cta} href={financingSmsHref(`Hi! I'd like to set up the 805 in-house payment plan${quoteRef}.`)}>
              I&rsquo;m interested &mdash; text 805 Shutters
            </a>
          </div>
        </div>
      </div>
      <p style={{ fontSize: 10.5, lineHeight: 1.5, color: "#6b6b66", margin: "10px 0 0" }}>
        In-house card payments use secure Stripe checkout. Payment amounts and dates are shown on your signed contract.
      </p>
    </div>
  );
}
