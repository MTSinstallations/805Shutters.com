"use client";
import { catalogSketchProduct } from '@/lib/quote/contract-product-family';
import { contractTotalSavings, contractLinePrices, originalContractLineTotal } from "@/lib/quote/contract-line-pricing";
import { SchedulePreview, InHousePayments } from "@/components/crm/InHousePayments";
import { QuoteWindowPhotos } from "@/components/crm/QuoteWindowPhotos";
import { incompleteQuoteLineIds, shouldCheckQuoteCompleteness } from "@/lib/quote/quote-completeness";
import { calculateQuoteFixedCharges } from "@/mts-quote/lib/quoteTotals";
import { LineItemPriceInput } from "./LineItemPriceInput";
import { isQuotePriceLocked } from "@mts/lib/quotePriceLock";
import { createQuoteRevision, saveQuoteLinePrice, mutateQuoteV2Structure, priceQuoteV2 } from "@mts/lib/quoteV2ServerClient";
import { quoteMerchandisePriceForEditor } from "@mts/lib/quotePricingDisplay";
import { valanceIllustration, valanceSurchargeIds } from "@/lib/quote/valance-illustrations";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useRef } from "react";
import { useIsMutating, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@mts/integrations/supabase/client";
import { projectAcceptedQuote } from "@mts/lib/acceptedQuoteProjection";
import { queryKeys } from "@mts/lib/queryKeys";
import { contractDesignQueryKey, contractGroupQueryKeys } from "@mts/lib/quoteContractQueryKeys";
import { useQuoteBuilderStore } from "@mts/stores/quoteBuilderStore";
import { Card, CardContent, CardHeader, CardTitle } from "@mts/components/ui/card";
import { Button } from "@mts/components/ui/button";
import { Input } from "@mts/components/ui/input";
import { AddressAutocomplete } from "@/components/address/AddressAutocomplete";
import { Label } from "@mts/components/ui/label";
import { Switch } from "@mts/components/ui/switch";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@mts/components/ui/accordion";
import { InPersonSigning } from "./InPersonSigning";
import {
  FileText,
  CreditCard,
  Zap,
  Banknote,
  CheckCircle2,
  Link as LinkIcon,
  Pencil,
  User,
  Mail,
  Phone,
  MapPin,
  Eye,
  DollarSign,
  Plus,
  Send,
  X,
} from "lucide-react";
import { cn } from "@mts/lib/utils";
import { toast } from "sonner";
import { formatDimensionsOrNull } from "@mts/types/quote";
import { formatQuoteDesignDimensions } from "@mts/lib/quotePricingDimensions";
import { formatCurrency, getQuoteDesignDetails } from "@mts/lib/quoteDesignDetails";
import { customerQuoteText } from "@/lib/crm/customer-quote-branding";
import {
  calculateLineItemDesignTotal,
  calculateQuoteDesignSubtotal,
  calculateQuoteTotalBreakdown,
  buildQuoteInstallerNotesMeta,
  getQuoteEmailNote,
  getQuoteBuilderNote,
  parseQuoteAdminControls,
  selectedQuoteTotalDesigns,
  shouldPersistQuoteDesignSubtotal,
  type QuoteAdminControls,
  type QuoteExtraFee,
} from "@mts/lib/quoteTotals";
import {
  hasCompletePersistedDesignSelections,
  projectPersistedDesignSelections,
} from "@/lib/quote-v2/selected-design";
import { getAccountName, ACCOUNT_IDS } from "@mts/lib/accounts";
import { PAYMENT_METHODS, getQuoteColor } from "@mts/lib/quoteConstants";
import { getQuoteType } from "@mts/lib/quoteType";
import { CommercialQuoteSchedule } from "./CommercialQuoteSchedule";
import { QuoteLineItemCard } from "@/components/quote/QuoteLineItemCard";
import { QuoteGroupTabs } from "./QuoteGroupTabs";
import { SendQuoteDialog } from "./SendQuoteDialog";
import type { SalesQuote, SalesQuoteLineItem, SalesQuoteDesign } from "@mts/types/quote";
import {
  historicalUnitPrice,
  shouldUseHistoricalQuotePriceLock,
  type HistoricalQuotePriceLock,
} from "@/lib/crm/historical-quote-price-lock";

const paymentIcons: Record<string, typeof FileText> = {
  check: FileText,
  card_ach: CreditCard,
  zelle: Zap,
  cash: Banknote,
};

function hasOnyxShutterProducts(
  lineItems: SalesQuoteLineItem[],
  designs: SalesQuoteDesign[]
): boolean {
  return designs.some((design) => {
    const lineItem = lineItems.find((item) => item.id === design.line_item_id);
    if (!lineItem) return false;
    const supplier = design.supplier?.trim().toLowerCase();
    const productType = (design.product_type || lineItem?.product_type || "").trim().toLowerCase();

    return supplier === "onyx" && productType === "shutters";
  });
}

function effectiveContractDesigns(
  lineItems: SalesQuoteLineItem[],
  designs: SalesQuoteDesign[],
): { designs: SalesQuoteDesign[]; selectionAware: boolean } {
  const projected = projectPersistedDesignSelections(designs, lineItems);
  if (!hasCompletePersistedDesignSelections(lineItems, designs)) {
    return { designs: projected, selectionAware: false };
  }
  return {
    designs: selectedQuoteTotalDesigns(projected),
    selectionAware: true,
  };
}

export function projectHistoricalContractDesigns(input: {
  quote: Pick<SalesQuote, "id" | "quote_v2_backend" | "quote_v2_status"> | null | undefined;
  activeQuoteId: string | null | undefined;
  lineItems: SalesQuoteLineItem[];
  designs: SalesQuoteDesign[];
  historicalPriceLock?: HistoricalQuotePriceLock | null;
}): SalesQuoteDesign[] {
  const { quote, activeQuoteId, lineItems, designs, historicalPriceLock } = input;
  if (
    !quote ||
    quote.id !== activeQuoteId ||
    !shouldUseHistoricalQuotePriceLock({
      quoteV2Backend: quote.quote_v2_backend === true,
      quoteV2Status: quote.quote_v2_status,
      priceLock: historicalPriceLock,
    }) ||
    !historicalPriceLock
  ) {
    return designs;
  }

  const activeLineIds = new Set(
    lineItems
      .filter((lineItem) => lineItem.quote_id === activeQuoteId)
      .map((lineItem) => lineItem.id),
  );
  return designs.map((design) => {
    if (!design.line_item_id || !activeLineIds.has(design.line_item_id)) return design;
    const lockedUnitPrice =
      historicalPriceLock.designUnitPrices[design.id] ??
      historicalPriceLock.lineUnitPrices[design.line_item_id];
    const projected = historicalUnitPrice(design.unit_price, lockedUnitPrice);
    return projected.fromHistoricalLock
      ? { ...design, unit_price: projected.amount }
      : design;
  });
}

// Account-specific contract header branding
const CONTRACT_HEADERS: Record<
  string,
  {
    title: string;
    phone: string;
    website: string;
    email: string;
    logoUrl: string;
    logoAlt: string;
    logoPanelClass: string;
  }
> = {
  [ACCOUNT_IDS.SHUTTERS_805]: {
    title: "805 SHUTTERS",
    phone: "(805) 806-9344",
    website: "805shutters.com",
    email: "805@805shutters.com",
    logoUrl: "/brand/805-shutters-logo-header.png",
    logoAlt: "805 Shutters logo",
    logoPanelClass: "bg-white",
  },
};

export function QuoteContract({
  historicalPriceLock,
}: {
  historicalPriceLock?: HistoricalQuotePriceLock | null;
} = {}) {
  const { activeQuoteId, setActiveTab, setActiveQuote } = useQuoteBuilderStore();
  const queryClient = useQueryClient();
  const revisionInFlightRef = useRef(false);
  const quoteDesignMutationKey = ["sales-quote-designs", activeQuoteId || ""];
  const pendingQuoteDesignWrites = useIsMutating({ mutationKey: quoteDesignMutationKey });
  const designWritesPending = pendingQuoteDesignWrites > 0;
  const [editingInfo, setEditingInfo] = useState(false);
  const [adminPanelOpen, setAdminPanelOpen] = useState(false);
  const [showSendDialog, setShowSendDialog] = useState(false);
  const [adminControls, setAdminControls] = useState<QuoteAdminControls>({
    showExtras: false,
    showDiscount: false,
    showTax: false,
    extraFees: [],
    discountPercent: 0,
    taxPercent: 0,
    depositPercent: 50,
    progressPercent: 0,
  });

  // Fetch quote
  const { data: quote, isPending: quotePending, isError: quoteError } = useQuery({
    queryKey: queryKeys.salesQuotes.detail(activeQuoteId || ""),
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("sales_quotes")
        .select("*")
        .eq("id", activeQuoteId!)
        .single();
      if (error) throw error;
      return data as SalesQuote;
    },
    enabled: !!activeQuoteId,
  });

  // Fetch line items
  const { data: lineItems = [], isPending: linesPending, isError: linesError } = useQuery({
    queryKey: [...queryKeys.salesQuotes.detail(activeQuoteId || ""), "line-items"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("sales_quote_line_items")
        .select("*")
        .is("archived_at", null)
        .eq("quote_id", activeQuoteId!)
        .order("sort_order");
      if (error) throw error;
      return (data || []) as SalesQuoteLineItem[];
    },
    enabled: !!activeQuoteId,
  });

  // Fetch designs
  const lineItemIds = lineItems.map((i) => i.id);
  const { data: designs = [], isPending: designsPending, isError: designsError } = useQuery({
    queryKey: contractDesignQueryKey(activeQuoteId || "", lineItemIds),
    queryFn: async () => {
      if (lineItemIds.length === 0) return [];
      const { data, error } = await (supabase as any)
        .from("sales_quote_designs")
        .select("*")
        .in("line_item_id", lineItemIds);
      if (error) throw error;
      return (data || []) as SalesQuoteDesign[];
    },
    enabled: lineItemIds.length > 0 && !designWritesPending,
  });

  // Fetch all quotes in the same group for multi-quote display
  const groupId = quote?.quote_group_id;
  const { data: groupQuotes = [], isPending: groupQuotesPending, isError: groupQuotesError } = useQuery({
    queryKey: [...queryKeys.salesQuotes.all, "group", groupId],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("sales_quotes")
        .select("*")
        .eq("quote_group_id", groupId!)
        .order("quote_letter");
      if (error) throw error;
      return (data || []) as SalesQuote[];
    },
    enabled: !!groupId,
  });

  // Fetch line items + designs for all sibling quotes (for contract display)
  const groupQueryKeys = contractGroupQueryKeys(groupId, groupQuotes, quote);
  const siblingQuoteIds = groupQueryKeys.quoteIds;
  const { data: allGroupLineItems = [], isPending: groupLinesPending, isError: groupLinesError } = useQuery({
    queryKey: groupQueryKeys.lines,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("sales_quote_line_items")
        .select("*")
        .is("archived_at", null)
        .in("quote_id", siblingQuoteIds)
        .order("sort_order");
      if (error) throw error;
      return (data || []) as SalesQuoteLineItem[];
    },
    enabled: siblingQuoteIds.length > 0,
  });

  const allGroupLineItemIds = allGroupLineItems.map((i) => i.id);
  const { data: allGroupDesigns = [], isPending: groupDesignsPending, isError: groupDesignsError } = useQuery({
    queryKey: groupQueryKeys.designs(allGroupLineItemIds),
    queryFn: async () => {
      if (allGroupLineItemIds.length === 0) return [];
      const { data, error } = await (supabase as any)
        .from("sales_quote_designs")
        .select("*")
        .in("line_item_id", allGroupLineItemIds);
      if (error) throw error;
      return (data || []) as SalesQuoteDesign[];
    },
    enabled: allGroupLineItemIds.length > 0 && !designWritesPending,
  });

  const acceptedProjection = projectAcceptedQuote(quote, lineItems);
  const displayLineItems = acceptedProjection.lineItems;
  // Prefer the active record's newest acceptance over an older group-list cache.
  const displayGroupQuotes = acceptedProjection.accepted && quote
    ? [quote]
    : groupQuotes.map((sibling) => sibling.id === quote?.id ? quote : sibling);
  const hasMultipleQuotes = displayGroupQuotes.length > 1;
  const groupProjections = new Map(displayGroupQuotes.map((sibling) => [sibling.id,
    projectAcceptedQuote(sibling, allGroupLineItems.filter((line) => line.quote_id === sibling.id)),
  ]));
  const displayGroupLineItems = [...groupProjections.values()].flatMap((projection) => projection.lineItems);
  const hasAcceptedQuote = acceptedProjection.accepted || [...groupProjections.values()].some((projection) => projection.accepted);
  const acceptanceError = acceptedProjection.error || (hasMultipleQuotes && [...groupProjections.values()].find((projection) => projection.error)?.error);

  const displayDesigns = projectHistoricalContractDesigns({
    quote,
    activeQuoteId,
    lineItems,
    designs,
    historicalPriceLock,
  });
  const displayGroupDesigns = projectHistoricalContractDesigns({
    quote,
    activeQuoteId,
    lineItems: allGroupLineItems,
    designs: allGroupDesigns,
    historicalPriceLock,
  });

  // Load admin controls from quote
  useEffect(() => {
    if (quote) {
      setAdminControls(parseQuoteAdminControls(quote));
    }
  }, [quote]);

  // Update quote
  const updateQuote = useMutation({
    mutationFn: async (updates: Partial<SalesQuote>) => {
      const { error } = await (supabase as any)
        .from("sales_quotes")
        .update(updates)
        .eq("id", activeQuoteId!);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.salesQuotes.detail(activeQuoteId || ""),
      });
    },
  });

  // Mark as sold
  const markAsSold = useMutation({
    mutationFn: async () => {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Your CRM session expired. Sign in again and retry.");
      const response = await fetch(
        `/api/crm/sales-quotes/${encodeURIComponent(activeQuoteId!)}/sold`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ expectedRevision: quote?.quote_v2_revision, acknowledgedTotal: totalAmount }),
        },
      );
      const result = (await response.json().catch(() => ({}))) as {
        message?: string;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(result.message || result.error || "The contract could not be marked sold.");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.salesQuotes.all });
      toast.success("Quote marked sold and handed off to the CRM workflow.");
      setActiveTab("dashboard");
    },
    onError: (error: Error) => {
      toast.error(error.message || "The contract could not be marked sold.");
    },
  });

  const calculateControlledTotal = (
    items: SalesQuoteLineItem[],
    quoteDesigns: SalesQuoteDesign[],
    controls: QuoteAdminControls
  ) => {
    const effective = effectiveContractDesigns(items, quoteDesigns);
    const controlledSubtotal = calculateQuoteDesignSubtotal(items, effective.designs, {
      mode: effective.selectionAware ? "authoritative_v2" : "legacy",
    });
    return calculateQuoteTotalBreakdown(controlledSubtotal, controls, calculateQuoteFixedCharges(items, effective.designs, { mode: effective.selectionAware ? "authoritative_v2" : "legacy" })).total;
  };

  // Admin controls functions
  const saveAdminControls = async (controls: QuoteAdminControls) => {
    if (hasAcceptedQuote) throw new Error("Accepted contract pricing is immutable.");
    const updates: Partial<SalesQuote> = {
      installer_notes: buildQuoteInstallerNotesMeta(quote ?? { installer_notes: null }, {
        __adminControls: controls,
      }),
    };

    const effective = effectiveContractDesigns(lineItems, designs);
    if (
      shouldPersistQuoteDesignSubtotal(effective.designs, {
        mode: effective.selectionAware ? "authoritative_v2" : "legacy",
      })
    ) {
      updates.total_amount = calculateControlledTotal(lineItems, designs, controls);
    }

    await updateQuote.mutateAsync(updates);
    setAdminControls(controls);
  };

  const updateAdminControl = <K extends keyof QuoteAdminControls>(
    key: K,
    value: QuoteAdminControls[K]
  ) => {
    const updated = { ...adminControls, [key]: value };
    setAdminControls(updated);
    saveAdminControls(updated);
  };

  const applyDiscount = (percent: number) => {
    const updated = {
      ...adminControls,
      showDiscount: percent > 0,
      discountPercent: percent,
    };
    setAdminControls(updated);
    saveAdminControls(updated);
  };

  const addExtraFee = () => {
    const newFee: QuoteExtraFee = {
      id: Math.random().toString(36).substring(7),
      name: "Extra Fee",
      amount: 0,
    };
    const updated = { ...adminControls, extraFees: [...adminControls.extraFees, newFee] };
    setAdminControls(updated);
    saveAdminControls(updated);
  };

  const removeExtraFee = (id: string) => {
    const updated = {
      ...adminControls,
      extraFees: adminControls.extraFees.filter((f) => f.id !== id),
    };
    setAdminControls(updated);
    saveAdminControls(updated);
  };

  const createEditableRevision = async (quoteId: string, input: Parameters<typeof createQuoteRevision>[2]) => {
    if (useQuoteBuilderStore.getState().activeQuoteId !== activeQuoteId) {
      throw new Error("The active quote changed. Apply this edit to the current quote.");
    }
    if (revisionInFlightRef.current) throw new Error("A revised quote is being created. Wait for it before another edit.");
    revisionInFlightRef.current = true;
    try {
      const revision = await createQuoteRevision(supabase, quoteId, input);
      if (useQuoteBuilderStore.getState().activeQuoteId === activeQuoteId) {
        setActiveQuote(revision.quoteId);
        setActiveTab("builder");
      }
      return revision;
    } finally {
      revisionInFlightRef.current = false;
    }
  };

  const updateDesignPrice = useMutation({
    mutationKey: quoteDesignMutationKey,
    mutationFn: async ({
      quoteId,
      designId,
      unitPrice,
    }: {
      quoteId: string;
      designId: string;
      unitPrice: number;
    }) => {
      const quoteDesigns = hasMultipleQuotes ? allGroupDesigns : designs;
      const design = quoteDesigns.find(row => row.id === designId);
      const targetQuote = quoteId === quote?.id ? quote : groupQuotes.find(row => row.id === quoteId);
      if (!design || !targetQuote) throw new Error("Reload the contract before editing this price.");
      const input = { lineItemId: design.line_item_id, variant: design.variant, unitPrice,
        expectedRevision: targetQuote.quote_v2_backend ? Number(targetQuote.quote_v2_revision) : null,
        requestId: crypto.randomUUID() };
      if (isQuotePriceLocked(targetQuote)) {
        await createEditableRevision(quoteId, { ...input, action: "manual-price" });
        toast.success("New draft revision created. Original quote preserved.");
      } else {
        await saveQuoteLinePrice(supabase, quoteId, input);
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.salesQuotes.all });
      toast.success("Line item price updated");
    },
  });

  const deleteContractLine = useMutation({
    mutationKey: quoteDesignMutationKey,
    mutationFn: async ({ quoteId, lineItemId }: { quoteId: string; lineItemId: string }) => {
      const target = quoteId === quote?.id ? quote : groupQuotes.find(row => row.id === quoteId);
      if (!target) throw new Error("Reload the quote before deleting this line.");
      if (isQuotePriceLocked(target)) {
        await createEditableRevision(quoteId, {
          action: "delete", lineItemId, expectedRevision: target.quote_v2_backend ? Number(target.quote_v2_revision) : null,
          requestId: crypto.randomUUID(),
        });
        toast.success("Line deleted in a new draft revision. Original quote preserved.");
      } else if (target.quote_v2_backend) {
        const changed = await mutateQuoteV2Structure(supabase, quoteId, Number(target.quote_v2_revision), [{ type: "line.delete", lineItemId }]);
        const selected = Object.entries(changed.selectedDesigns).find((entry): entry is [string, string] => Boolean(entry[1]));
        if (changed.lineCount > 0 && selected) await priceQuoteV2(supabase, quoteId, {
          lineItemId: selected[0], designId: selected[1], expectedRevision: changed.revision,
        });
      } else {
        const { error } = await (supabase as any).from("sales_quote_line_items")
          .update({ archived_at: new Date().toISOString() }).eq("id", lineItemId).eq("quote_id", quoteId).is("archived_at", null);
        if (error) throw error;
        const { data: savedLines, error: linesError } = await supabase.from("sales_quote_line_items")
          .select("*").eq("quote_id", quoteId).is("archived_at", null);
        if (linesError) throw linesError;
        const remaining = (savedLines ?? []) as SalesQuoteLineItem[];
        const { data: savedDesigns, error: designsError } = remaining.length
          ? await supabase.from("sales_quote_designs").select("*").in("line_item_id", remaining.map(line => line.id))
          : { data: [], error: null };
        if (designsError) throw designsError;
        const selection = effectiveContractDesigns(remaining, (savedDesigns ?? []) as SalesQuoteDesign[]);
        const mode = selection.selectionAware ? "authoritative_v2" : "legacy";
        const subtotal = calculateQuoteDesignSubtotal(remaining, selection.designs, { mode });
        const fixed = calculateQuoteFixedCharges(remaining, selection.designs, { mode });
        const total = calculateQuoteTotalBreakdown(subtotal, parseQuoteAdminControls(target), fixed).total;
        const { error: totalError } = await supabase.from("sales_quotes").update({ total_amount: total }).eq("id", quoteId);
        if (totalError) throw totalError;
      }
    },
    // Deletion may commit before a separate pricing request fails. Always reload saved rows.
    onSettled: async () => { await queryClient.invalidateQueries({ queryKey: queryKeys.salesQuotes.all }); },
    onError: error => toast.error(error instanceof Error ? error.message : "Line item could not be deleted."),
  });

  // Calculate totals with admin controls
  const effectiveActiveDesigns = effectiveContractDesigns(displayLineItems, displayDesigns);
  const subtotal = acceptedProjection.acceptedTotal ?? calculateQuoteDesignSubtotal(displayLineItems, effectiveActiveDesigns.designs, {
    mode: effectiveActiveDesigns.selectionAware ? "authoritative_v2" : "legacy",
  });
  const totals = calculateQuoteTotalBreakdown(subtotal, adminControls, calculateQuoteFixedCharges(displayLineItems, effectiveActiveDesigns.designs, { mode: effectiveActiveDesigns.selectionAware ? "authoritative_v2" : "legacy" }));
  const totalAmount = acceptedProjection.acceptedTotal ?? totals.total;

  // Payment schedule
  const depositPercent = 50;
  const balancePercent = 50;
  const totalCents = Math.round(totalAmount * 100);
  const depositCents = adminControls.paymentSchedule === "in_house_three_month_v1" ? Math.floor(totalCents / 3) : Math.round(totalCents * 0.5);
  const depositAmount = depositCents / 100;
  const balanceAmount = (totalCents - depositCents) / 100;
  const customerEmailNote = quote ? getQuoteEmailNote(quote) : "";

  const companyName = quote ? getAccountName(quote.account_id) : "805 Shutters";
  const headerInfo = quote ? CONTRACT_HEADERS[quote.account_id] : undefined;
  const contractLineItems = hasMultipleQuotes ? displayGroupLineItems : displayLineItems;
  const contractDesigns = hasMultipleQuotes
    ? displayGroupDesigns
    : effectiveActiveDesigns.designs;
  const includesOnyxShutters = hasOnyxShutterProducts(contractLineItems, contractDesigns);
  const workmanshipWarrantyNumber = includesOnyxShutters ? 3 : 2;
  const serviceFeesNumber = workmanshipWarrantyNumber + 1;
  const claimsNumber = serviceFeesNumber + 1;
  const exclusionsNumber = claimsNumber + 1;

  if (activeQuoteId && quotePending) {
    return <p role="status" className="p-6">Loading saved quote pricing...</p>;
  }
  if (activeQuoteId && quoteError) {
    return <p role="alert" className="p-6">The saved quote could not be loaded. Reload the quote to try again.</p>;
  }
  if (!activeQuoteId || !quote) {
    return (
      <div className="p-6 text-center text-muted-foreground">
        Select or create a quote from the Dashboard.
      </div>
    );
  }

  // Missing query data is not evidence that saved windows are unpriced.
  // Disabled empty-line design queries remain pending, so only wait for them
  // when there are actual lines to load.
  if (linesError || designsError || (groupId && groupQuotesError) ||
    (hasMultipleQuotes && (groupLinesError || groupDesignsError))) {
    return <p role="alert" className="m-6 rounded-xl border border-red-200 bg-red-50 p-4 text-red-950">Saved quote pricing could not be loaded. Reload the quote to try again. Your saved prices have not changed.</p>;
  }
  if (linesPending || (lineItems.length > 0 && designsPending) ||
    (groupId && groupQuotesPending) ||
    (hasMultipleQuotes && (groupLinesPending || (allGroupLineItems.length > 0 && groupDesignsPending)))) {
    return <p role="status" className="p-6">Loading saved quote pricing...</p>;
  }
  if (acceptanceError) {
    return <p role="alert" className="m-6 rounded-xl border border-red-200 bg-red-50 p-4 text-red-950">{acceptanceError}</p>;
  }

  if (designWritesPending) {
    return (
      <div className="p-6 text-center text-muted-foreground">
        Saving quote changes before loading contract...
      </div>
    );
  }

  const incompleteDraft = acceptedProjection.acceptedTotal == null && shouldCheckQuoteCompleteness(quote, effectiveActiveDesigns.designs, quote.quote_v2_backend === true) &&
    (lineItems.length === 0 || incompleteQuoteLineIds(lineItems, effectiveActiveDesigns.designs, quote.quote_v2_backend === true).length > 0);
  if (incompleteDraft) {
    const pending = new Set(incompleteQuoteLineIds(lineItems, effectiveActiveDesigns.designs, quote.quote_v2_backend === true));
    return <section className="mx-auto max-w-4xl space-y-4 p-4 sm:p-6" aria-label="Unfinished contract draft">
      <header className="space-y-2">
        <h2 className="text-xl font-bold">Contract draft · {quote.quote_number}</h2>
        <p className="font-semibold">{quote.customer_name}</p>
        <p>Selections incomplete. Your saved windows are ready to finish in the quote builder.</p>
        <p>Complete pricing for every window before sending or signing.</p>
        <Button onClick={() => setActiveTab("builder")}>Return to quote builder</Button>
      </header>
      {lineItems.map((line, index) => {
        const lineTotal = calculateLineItemDesignTotal(line, effectiveActiveDesigns.designs.filter((row) => row.line_item_id === line.id), {
          mode: quote.quote_v2_backend === true || effectiveActiveDesigns.selectionAware ? "authoritative_v2" : "legacy",
        });
        return <article key={line.id} className="rounded-xl border bg-white p-4 space-y-2">
          <h3 className="font-bold">{line.room_name || `Window ${index + 1}`}</h3>
          <p>{formatDimensionsOrNull(line) || "Measurements pending"}</p>
          <p>{line.product_type || "Selections incomplete"}</p>
          <p>{pending.has(line.id) ? "Not priced" : formatCurrency(lineTotal)}</p>
          <QuoteWindowPhotos quoteId={quote.id} lineItemId={line.id} />
        </article>;
      })}
    </section>;
  }

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto relative">
      <InHousePayments salesQuoteId={quote.id}/>
      {/* Admin Panel Toggle */}
      <Button
        variant="outline"
        size="sm"
        disabled={hasAcceptedQuote}
        onClick={() => setAdminPanelOpen(!adminPanelOpen)}
        className="sticky top-16 z-30 ml-auto flex shadow-lg"
      >
        <Eye className="h-4 w-4 mr-2" />
        Admin Controls
      </Button>

      {/* Admin Panel Sidebar */}
      {adminPanelOpen && !hasAcceptedQuote && (
        <div className="rounded-2xl border bg-background p-6 shadow-2xl space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold flex items-center gap-2">
              <DollarSign className="h-5 w-5" />
              Admin Controls
            </h3>
            <Button variant="ghost" size="sm" onClick={() => setAdminPanelOpen(false)}>
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Extra Fees */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Show Extra Fees</Label>
              <Switch
                checked={adminControls.showExtras}
                onCheckedChange={(v) => updateAdminControl("showExtras", v)}
              />
            </div>
            {adminControls.showExtras && (
              <div className="space-y-2">
                {adminControls.extraFees.map((fee) => (
                  <div key={fee.id} className="flex items-center gap-2">
                    <Input
                      placeholder="Fee name"
                      value={fee.name}
                      onChange={(e) => {
                        const updated = {
                          ...adminControls,
                          extraFees: adminControls.extraFees.map((f) =>
                            f.id === fee.id ? { ...f, name: e.target.value } : f
                          ),
                        };
                        setAdminControls(updated);
                        saveAdminControls(updated);
                      }}
                      className="flex-1"
                    />
                    <Input
                      type="number"
                      placeholder="Amount"
                      value={fee.amount}
                      onChange={(e) => {
                        const updated = {
                          ...adminControls,
                          extraFees: adminControls.extraFees.map((f) =>
                            f.id === fee.id ? { ...f, amount: parseFloat(e.target.value) || 0 } : f
                          ),
                        };
                        setAdminControls(updated);
                        saveAdminControls(updated);
                      }}
                      className="w-24"
                    />
                    <Button variant="ghost" size="sm" onClick={() => removeExtraFee(fee.id)}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                <Button variant="outline" size="sm" onClick={addExtraFee} className="w-full">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Fee
                </Button>
              </div>
            )}
          </div>

          {/* Discount */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Show Discount</Label>
              <Switch
                checked={adminControls.showDiscount}
                onCheckedChange={(v) => updateAdminControl("showDiscount", v)}
              />
            </div>
            {adminControls.showDiscount && (
              <div className="space-y-2">
                <Label>Discount %</Label>
                <Input
                  type="number"
                  value={adminControls.discountPercent}
                  onChange={(e) =>
                    updateAdminControl("discountPercent", parseFloat(e.target.value) || 0)
                  }
                />
                <div className="grid grid-cols-3 gap-2">
                  <Button
                    type="button"
                    variant={adminControls.discountPercent === 10 ? "default" : "outline"}
                    size="sm"
                    onClick={() => applyDiscount(10)}
                  >
                    10% Off
                  </Button>
                  <Button
                    type="button"
                    variant={adminControls.discountPercent === 20 ? "default" : "outline"}
                    size="sm"
                    onClick={() => applyDiscount(20)}
                  >
                    20% Off
                  </Button>
                  <Button type="button" variant="ghost" size="sm" onClick={() => applyDiscount(0)}>
                    Clear
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Tax */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Show Tax</Label>
              <Switch
                checked={adminControls.showTax}
                onCheckedChange={(v) => updateAdminControl("showTax", v)}
              />
            </div>
            {adminControls.showTax && (
              <div className="space-y-1">
                <Label>Tax %</Label>
                <Input
                  type="number"
                  value={adminControls.taxPercent}
                  onChange={(e) =>
                    updateAdminControl("taxPercent", parseFloat(e.target.value) || 0)
                  }
                />
              </div>
            )}
          </div>

          {/* Payment Schedule */}
          <div className="space-y-3 border-t pt-3">
            <h4 className="font-medium">Payment Schedule</h4>
            <div className="text-sm text-muted-foreground">
              {adminControls.paymentSchedule === "in_house_three_month_v1" ? "Three payments: deposit upon acceptance, then one and two calendar months after the full deposit is received." : "Fixed customer schedule: 50% deposit and 50% balance."}
            </div>
          </div>
        </div>
      )}

      {/* Contract Header */}
      {getQuoteType(quote) === "commercial" ? (
        <header className="border-y-2 border-slate-900 bg-white px-6 py-7">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">{headerInfo?.title || getAccountName(quote.account_id)}</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">Commercial bid proposal</h1>
          <div className="mt-5 grid gap-4 border-t border-slate-200 pt-4 text-sm sm:grid-cols-2">
            <div><p className="text-xs uppercase tracking-wide text-slate-500">Prepared for</p><p className="mt-1 font-semibold">{quote.customer_name}</p>{quote.customer_address ? <p className="mt-1 text-slate-600">{quote.customer_address}</p> : null}</div>
            <div><p className="text-xs uppercase tracking-wide text-slate-500">Quote reference</p><p className="mt-1 font-semibold">{quote.quote_number}</p></div>
          </div>
        </header>
      ) : headerInfo && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="grid gap-0 md:grid-cols-[240px_1fr]">
            <div className={cn("flex items-center justify-center p-6", headerInfo.logoPanelClass)}>
              <img
                src={headerInfo.logoUrl}
                alt={headerInfo.logoAlt}
                className="max-h-20 w-auto max-w-full object-contain"
              />
            </div>
            <div className="flex flex-col justify-center border-t border-slate-200 p-6 md:border-l md:border-t-0">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
                Customer contract
              </p>
              <h1 className="mt-2 text-2xl font-black tracking-wide uppercase text-gray-900">
                {headerInfo.title}
              </h1>
              <div className="mt-3 flex flex-col gap-2 text-sm text-gray-600 sm:flex-row sm:items-center sm:gap-4">
                <span className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5" />
                  {headerInfo.phone}
                </span>
                <span className="hidden text-gray-300 sm:inline">|</span>
                <span className="flex items-center gap-1.5">
                  <LinkIcon className="h-3.5 w-3.5" />
                  {headerInfo.website}
                </span>
                <span className="hidden text-gray-300 sm:inline">|</span>
                <span className="flex items-center gap-1.5">{headerInfo.email}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Customer Information */}
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Customer Information
          </CardTitle>
          <Button variant="ghost" size="sm" onClick={() => setEditingInfo(!editingInfo)}>
            <Pencil className="h-4 w-4 mr-1" />
            Edit
          </Button>
        </CardHeader>
        <CardContent>
          {editingInfo ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Name</Label>
                <Input
                  defaultValue={quote.customer_name}
                  onBlur={(e) => updateQuote.mutate({ customer_name: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Email</Label>
                <Input
                  type="email"
                  defaultValue={quote.customer_email || ""}
                  onBlur={(e) => updateQuote.mutate({ customer_email: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Phone</Label>
                <Input
                  defaultValue={quote.customer_phone || ""}
                  onBlur={(e) => updateQuote.mutate({ customer_phone: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Address</Label>
                <AddressAutocomplete
                  inputAs={Input}
                  defaultValue={quote.customer_address || ""}
                  onBlur={(e) => updateQuote.mutate({ customer_address: e.target.value })}
                  onResolved={(address) =>
                    updateQuote.mutate({ customer_address: address.fullAddress })
                  }
                />
              </div>
              <div className="col-span-full space-y-1">
                <Label>Installer Notes</Label>
                <Input
                  defaultValue={getQuoteType(quote) === "commercial" ? getQuoteBuilderNote(quote) : quote.installer_notes || ""}
                  onBlur={(e) => updateQuote.mutate({
                    installer_notes: getQuoteType(quote) === "commercial"
                      ? buildQuoteInstallerNotesMeta(quote, { __quoteBuilderNote: e.target.value })
                      : e.target.value,
                  })}
                  placeholder="Optional notes..."
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-start gap-2">
                <User className="h-4 w-4 mt-0.5 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Name</p>
                  <p className="font-medium">{quote.customer_name || "—"}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Mail className="h-4 w-4 mt-0.5 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Email</p>
                  <p className="font-medium">{quote.customer_email || "—"}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Phone className="h-4 w-4 mt-0.5 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Phone</p>
                  <p className="font-medium">{quote.customer_phone || "—"}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="h-4 w-4 mt-0.5 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Address</p>
                  <p className="font-medium">{quote.customer_address || "—"}</p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quote Group Tabs */}
      {hasMultipleQuotes && (
        <div className="flex justify-center">
          <QuoteGroupTabs />
        </div>
      )}

      {/* Quote Summary — show each grouped quote */}
      {(hasMultipleQuotes ? displayGroupQuotes : [quote]).map((gq) => {
        const accepted = hasMultipleQuotes ? groupProjections.get(gq.id)! : acceptedProjection;
        const color = getQuoteColor(gq.quote_letter || "A");
        const gqLineItems = hasMultipleQuotes
          ? displayGroupLineItems.filter((li) => li.quote_id === gq.id)
          : displayLineItems;
        const rawGqDesigns = hasMultipleQuotes
          ? displayGroupDesigns.filter((d) => gqLineItems.some((li) => li.id === d.line_item_id))
          : displayDesigns;
        const effectiveGqDesigns = effectiveContractDesigns(gqLineItems, rawGqDesigns);
        const gqDesigns = effectiveGqDesigns.designs;
        if (!accepted.accepted && shouldCheckQuoteCompleteness(gq, gqDesigns, gq.quote_v2_backend === true) &&
          (gqLineItems.length === 0 || incompleteQuoteLineIds(gqLineItems, gqDesigns, gq.quote_v2_backend === true).length > 0)) {
          return <Card key={gq.id}><CardContent className="p-6" role="alert">
            <h3 className="font-bold">Quote {gq.quote_letter || "A"}: Pricing incomplete</h3>
            <p>Complete pricing for every selected window before reviewing this contract.</p>
          </CardContent></Card>;
        }
        const gqSubtotal = accepted.acceptedTotal ?? calculateQuoteDesignSubtotal(gqLineItems, gqDesigns, {
          mode: effectiveGqDesigns.selectionAware ? "authoritative_v2" : "legacy",
        });
        const gqTotals = calculateQuoteTotalBreakdown(gqSubtotal, adminControls, calculateQuoteFixedCharges(gqLineItems, gqDesigns, { mode: effectiveGqDesigns.selectionAware ? "authoritative_v2" : "legacy" }));
        const gqDiscountAmt = gqTotals.discountAmount;
        const gqTaxAmt = gqTotals.taxAmount;
        const gqTotal = accepted.acceptedTotal ?? gqTotals.total;
        const pricingMode = effectiveGqDesigns.selectionAware ? "authoritative_v2" : "legacy";
        const pricingLines = gqLineItems.flatMap(item => {
          const itemDesigns = gqDesigns.filter(design => design.line_item_id === item.id);
          if (!itemDesigns.length) return [{ id: item.id, lineTotal: accepted.lineTotals.get(item.id) ?? 0 }];
          return itemDesigns.map(design => {
            const lineTotal = itemDesigns.length === 1
              ? accepted.lineTotals.get(item.id) ?? calculateLineItemDesignTotal(item, [design], { mode: pricingMode })
              : calculateLineItemDesignTotal(item, [design], { mode: "legacy" });
            return {
              id: design.id, lineTotal,
              originalLineTotal: originalContractLineTotal(lineTotal, item.quantity, design.options_json),
              fixedCharges: calculateQuoteFixedCharges([item], [design], { mode: pricingMode }),
            };
          });
        });
        const totalSavings = contractTotalSavings(pricingLines, accepted.accepted ? 0 : gqDiscountAmt);
        const linePricing = contractLinePrices(pricingLines, accepted.accepted ? 0 : gqDiscountAmt, gqTotals.extrasTotal, adminControls.discountPercent);


        return (
          <Card
            key={gq.id}
            className={cn(hasMultipleQuotes && `border-l-4`)}
            style={hasMultipleQuotes ? { borderLeftColor: color.hex } : undefined}
          >
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {hasMultipleQuotes && (
                  <span
                    className={`w-7 h-7 rounded-full ${color.bg} text-white flex items-center justify-center text-xs font-black`}
                  >
                    {gq.quote_letter}
                  </span>
                )}
                <FileText className="h-5 w-5" />
                {hasMultipleQuotes ? `Quote ${gq.quote_letter}` : "Quote Summary"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {getQuoteType(gq) === "commercial" ? (
                <CommercialQuoteSchedule items={gqLineItems} designs={gqDesigns} lineTotals={accepted.lineTotals} mode={pricingMode} />
              ) : gqLineItems.map((item, itemIndex) => {
                const itemDesigns = gqDesigns.filter((d) => d.line_item_id === item.id);
                const itemTotal = accepted.lineTotals.get(item.id) ?? calculateLineItemDesignTotal(item, itemDesigns, {
                  mode: effectiveGqDesigns.selectionAware ? "authoritative_v2" : "legacy",
                });
                const itemDimensions = formatDimensionsOrNull(item);
                return (
                  <div key={item.id} className="space-y-3">
                    <div className="flex justify-end">
                      <Button variant="ghost" size="sm" aria-label={`Delete ${item.room_name} line item`} disabled={deleteContractLine.isPending}
                        onClick={() => deleteContractLine.mutate({ quoteId: gq.id, lineItemId: item.id })}>
                        Delete line
                      </Button>
                    </div>
                    {itemDesigns.length === 0 ? <QuoteLineItemCard
                      audience="customer"
                      lineNumber={itemIndex + 1} room={item.room_name} productType={item.product_type}
                      price={formatCurrency(itemTotal)} pricing={linePricing.get(item.id)} quantity={item.quantity} dimensions={itemDimensions}
                      notice={!itemDimensions ? "Size missing - add in Builder" : undefined}
                    /> : itemDesigns.map((design) => {
                      const designDimensions = formatQuoteDesignDimensions(item, design);
                      const options = getQuoteDesignDetails(design).map((detail) => `${detail.label}: ${detail.value}`);
                      return <QuoteLineItemCard
                        key={design.id}
                        audience="customer"
                        lineNumber={itemIndex + 1} room={item.room_name}
                        productType={catalogSketchProduct(design.product_type || item.product_type, design.options_json?.catalog_product_id)}
                        optionLabel={design.variant || "A"}
                        options={options}
                        valanceArtId={valanceIllustration(design.product_type || item.product_type, options, undefined, valanceSurchargeIds(design.options_json?.surcharges))}
                        price={itemDesigns.length === 1 ? formatCurrency(itemTotal) : formatCurrency(calculateLineItemDesignTotal(item, [design], { mode: "legacy" }))}
                        pricing={linePricing.get(design.id)}
                        priceLabel={itemDesigns.length === 1 ? "Item total" : "Option total"}
                        quantity={item.quantity} dimensions={designDimensions}
                        notice={!designDimensions ? "Size missing - add in Builder" : undefined}
                        actions={<>
                          <div className="flex flex-wrap items-center justify-end gap-1 text-xs text-muted-foreground">
                            <span>Unit price</span>
                              <LineItemPriceInput
                                key={design.id}
                                value={quoteMerchandisePriceForEditor(design)}
                                label="Custom merchandise price each"
                                roomName={item.room_name}
                                onSave={async (unitPrice) => { await updateDesignPrice.mutateAsync({
                                  quoteId: gq.id, designId: design.id, unitPrice,
                                }); }}
                              />
                          </div>
                        </>}
                      />;
                    })}
                    {itemDesigns.length > 0 ? <div className="flex flex-wrap items-center justify-between gap-3 px-2 text-xs text-muted-foreground">
                      <span>{itemDesigns.length > 1 ? `Item ${String(itemIndex + 1).padStart(2, "0")} total: ${formatCurrency(itemTotal)}` : `Item ${String(itemIndex + 1).padStart(2, "0")}`}</span>
                    </div> : null}
                  </div>
                );
              })}

              {getQuoteType(gq) !== "commercial" && gqLineItems.length === 0 && (
                <div className="text-center text-muted-foreground text-sm py-4">
                  No items in this quote yet.
                </div>
              )}

              {/* Pricing Breakdown */}
              <div className="border-t pt-3 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-medium">
                    ${gqSubtotal.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </span>
                </div>

                {!accepted.accepted && adminControls.showExtras &&
                  adminControls.extraFees.map((fee) => (
                    <div key={fee.id} className="flex justify-between text-sm">
                      <span className="text-muted-foreground">{customerQuoteText(fee.name) || "Additional fee"}</span>
                      <span className="font-medium">
                        ${fee.amount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  ))}

                {!accepted.accepted && adminControls.showDiscount && (
                  <div className="flex justify-between text-sm text-emerald-600">
                    <span>Discount ({adminControls.discountPercent}%)</span>
                    <span className="font-medium">
                      -${gqDiscountAmt.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                )}

                {!accepted.accepted && adminControls.showTax && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Tax ({adminControls.taxPercent}%)</span>
                    <span className="font-medium">
                      ${gqTaxAmt.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                )}

                <div
                  className="flex justify-between text-lg font-bold border-t pt-2"
                  style={hasMultipleQuotes ? { color: color.hex } : undefined}
                >
                  <span>{hasMultipleQuotes ? `Quote ${gq.quote_letter} Total` : "Total"}</span>
                  <span>${gqTotal.toLocaleString("en-US", { minimumFractionDigits: 2 })}</span>
                </div>
                {totalSavings > 0 && <div className="flex justify-between text-sm font-semibold text-emerald-700" data-total-savings>
                  <span>Total You Save</span>
                  <span>${totalSavings.toLocaleString("en-US", { minimumFractionDigits: 2 })}</span>
                </div>}
              </div>
            </CardContent>
          </Card>
        );
      })}

      {/* Payment */}
      <Card>
        <CardContent className="pt-6 space-y-4">
          <div className="flex justify-between items-center p-3 bg-muted/50 rounded-lg">
            <span className="text-muted-foreground">Total Paid</span>
            <span className="text-muted-foreground">Remaining</span>
          </div>
          <div className="flex justify-between items-center px-3">
            <span className="text-2xl font-bold text-emerald-600">
              $
              {(quote.deposit_paid + quote.balance_paid).toLocaleString("en-US", {
                minimumFractionDigits: 2,
              })}
            </span>
            <span className="text-2xl font-bold text-orange-600">
              $
              {Math.max(0, totalAmount - quote.deposit_paid - quote.balance_paid).toLocaleString(
                "en-US",
                { minimumFractionDigits: 2 }
              )}
            </span>
          </div>

          <div className="p-3 bg-blue-50 dark:bg-blue-950/30 rounded-lg flex justify-between">
            <span>{adminControls.paymentSchedule === "in_house_three_month_v1" ? "1 of 3" : `${depositPercent}%`} Deposit:</span>
            <span className="font-bold">
              ${depositAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </span>
          </div>

          <div>
            <p className="text-sm font-medium mb-3">Payment Schedule</p>
            {adminControls.paymentSchedule === "in_house_three_month_v1" ? <SchedulePreview total={totalAmount}/> : <div className="grid grid-cols-2 gap-3">
              <div className="p-3 border rounded-lg">
                <p className="text-sm font-medium">{depositPercent}% Deposit</p>
                <p className="text-lg font-bold">
                  ${depositAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                </p>
              </div>
              <div className="p-3 border rounded-lg">
                <p className="text-sm font-medium">{balancePercent}% Balance</p>
                <p className="text-lg font-bold">
                  ${balanceAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                </p>
              </div>
            </div>}
          </div>

          <div>
            <p className="text-sm font-medium mb-3">Payment Method</p>
            <div className="grid grid-cols-5 gap-2">
              {PAYMENT_METHODS.map((method) => {
                const Icon = paymentIcons[method.id] || FileText;
                return (
                  <button
                    key={method.id}
                    onClick={() => updateQuote.mutate({ payment_method: method.id })}
                    className={cn(
                      "flex flex-col items-center gap-1 p-3 rounded-lg border text-sm transition-all",
                      quote.payment_method === method.id
                        ? "border-primary bg-primary/5 text-primary"
                        : "border-border hover:bg-muted"
                    )}
                  >
                    <Icon className="h-5 w-5" />
                    <span className="text-xs">{method.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Warranty */}
      <Card>
        <CardHeader>
          <CardTitle>Warranty, Service & Lifetime Service Plan</CardTitle>
        </CardHeader>
        <CardContent>
          <Accordion type="multiple" className="w-full">
            <AccordionItem value="manufacturer">
              <AccordionTrigger>1. Manufacturer Product Warranty</AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground space-y-2">
                <p>
                  All products sold by {companyName} are covered by the manufacturer's warranty,
                  which may include a lifetime or limited warranty against defects in materials and
                  workmanship, as defined by the manufacturer.
                </p>
              </AccordionContent>
            </AccordionItem>
            {includesOnyxShutters && (
              <AccordionItem value="onyx-shutters">
                <AccordionTrigger>2. Shutter Manufacturer Warranty</AccordionTrigger>
                <AccordionContent className="space-y-3 text-sm text-muted-foreground">
                  <p>
                    Your shutters include manufacturer warranty coverage for the
                    original purchaser when the shutters are properly installed, properly operated,
                    and properly maintained.
                  </p>
                  <div>
                    <p className="font-semibold text-foreground">Manufacturer warranty coverage:</p>
                    <ul className="mt-2 list-disc space-y-1 pl-5">
                      <li>Limited lifetime warranty on shutter mechanisms.</li>
                      <li>7-year warranty on paint color fastness.</li>
                      <li>7-year warranty against warping and cracking.</li>
                      <li>2-year warranty on color fastness for stained wood shutters.</li>
                    </ul>
                  </div>
                  <p>
                    Warranty coverage begins from the original date of purchase and applies to the
                    original purchaser.
                  </p>
                  <div>
                    <p className="font-semibold text-foreground">Manufacturer exclusions:</p>
                    <ul className="mt-2 list-disc space-y-1 pl-5">
                      <li>Improper installation, operation, or maintenance.</li>
                      <li>Abuse, misuse, customer-performed repairs, accidents, or alterations.</li>
                      <li>Acts of God and normal wear and tear.</li>
                    </ul>
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">Color matching:</p>
                    <p className="mt-2">
                      Custom color matches and color matches between separate orders are not
                      guaranteed due to material, finish, dye lot, and production variations. Once a
                      custom color sample has been approved, resulting color variation is not covered
                      by the manufacturer warranty.
                    </p>
                  </div>
                  <p>
                    If a warranty concern arises, please contact {companyName}. We will review the
                    concern, request photos if needed, and help coordinate the claim process with
                    the manufacturer. Manufacturer warranty approval, repair, replacement, or remake
                    decisions are subject to the manufacturer's review and warranty terms.
                  </p>
                </AccordionContent>
              </AccordionItem>
            )}
            <AccordionItem value="workmanship">
              <AccordionTrigger>
                {workmanshipWarrantyNumber}. {companyName} Installation Workmanship Warranty (First
                12 Months)
              </AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground">
                <p>
                  {companyName} warrants all installation workmanship for 12 months from the date of
                  installation. During this period, we will address any issues related to our
                  installation at no additional cost.
                </p>
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="service-fees">
              <AccordionTrigger>
                {serviceFeesNumber}. Service & Labor Fees (After 12 Months)
              </AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground">
                <p>
                  After the 12-month workmanship warranty period, service calls and labor for
                  repairs, adjustments, or reinstallation will be subject to standard service fees.
                </p>
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="claims">
              <AccordionTrigger>{claimsNumber}. Warranty Claim & Service Process</AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground">
                <p>
                  To initiate a warranty claim or service request, please contact {companyName}. We
                  will coordinate with the manufacturer as needed to resolve your issue.
                </p>
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="exclusions">
              <AccordionTrigger>{exclusionsNumber}. Exclusions & Limitations</AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground">
                <p>
                  Warranties do not cover damage caused by normal wear and tear, misuse, abuse,
                  accidents, alterations, improper maintenance, or environmental exposure.
                </p>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
          <p className="text-xs text-muted-foreground italic mt-4">
            By proceeding with this contract, you acknowledge that you have read and agree to the
            warranty and service terms outlined above.
          </p>
        </CardContent>
      </Card>

      {/* Customer Email Note */}
      <Card>
        <CardHeader>
          <CardTitle>Customer Email Note</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <Label htmlFor="customer-email-note">Message shown in the quote email</Label>
          <textarea
            id="customer-email-note"
            defaultValue={customerEmailNote}
            onBlur={(e) =>
              updateQuote.mutate({
                installer_notes: buildQuoteInstallerNotesMeta(quote, {
                  __customerEmailNote: e.target.value.trim(),
                }),
              })
            }
            placeholder="Example: Hi Sarah, I included the Honeycomb option we discussed for the office. Let me know if you want to compare blackout fabric."
            className="min-h-[96px] w-full rounded-md border border-input bg-white px-3 py-2 text-sm text-gray-900 shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <p className="text-xs text-muted-foreground">
            This note is customer-facing and appears near the top of the email.
          </p>
        </CardContent>
      </Card>

      {/* Customer Signature */}
      <Card>
        <CardHeader>
          <CardTitle>Customer Signature</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <InPersonSigning
            key={quote.id}
            quote={quote}
            measureDecision="not_needed"
            disabled={designWritesPending || updateQuote.isPending || markAsSold.isPending}
          />
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => setShowSendDialog(true)}>
            <Send className="h-4 w-4 mr-2" />
            Send Quote
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              const link = `${window.location.origin}/quote/${quote.share_token}`;
              navigator.clipboard.writeText(link);
              toast.success("Shareable link copied to clipboard");
            }}
          >
            <LinkIcon className="h-4 w-4 mr-2" />
            Copy Share Link
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="lg"
            onClick={() => markAsSold.mutate()}
            disabled={markAsSold.isPending || designWritesPending || updateQuote.isPending}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            <CheckCircle2 className="h-5 w-5 mr-2" />
            {quote.status === "sold" ? "Retry Sold Handoff" : "Mark as Sold"}
          </Button>
        </div>
      </div>

      <SendQuoteDialog
        open={showSendDialog}
        onClose={() => setShowSendDialog(false)}
        quote={quote}
      />
    </div>
  );
}
