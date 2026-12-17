import { NextRequest, NextResponse } from "next/server";
import { createClient, User } from "@supabase/supabase-js";
import { getSupabaseServiceClient } from "@/lib/supabase-server";
import { maintainCrmProfile } from "./profile-maintenance";
import { allowedCrmEmails, isAllowedCrmEmail, isKenCrmEmail, normalizeCrmEmail } from "@/lib/crm/allowed-users";
import {
  QUOTER_SERVICE_DENIED_MESSAGE,
  QuoterServiceAuthError,
  isQuoterFrontDoorRoute,
  quoterFrontDoorDb,
  quoterInstantPriceDb,
  quoterInstantPriceQuoteId,
  quoterServiceTokenMatches,
  resolveQuoterStaffActor,
  type InstantPriceDb,
  type QuoterDb,
  type QuoterProfileClient,
} from "@/lib/crm/quoter-service-auth";

export class CrmAuthError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function getAllowedCrmEmails() {
  return [...allowedCrmEmails];
}

export function isReadOnlyCrmMutation(email: string | null | undefined, method: string) {
  const normalizedMethod = method.toUpperCase();
  return isKenCrmEmail(email) && normalizedMethod !== "GET" && normalizedMethod !== "HEAD";
}

export function isKenCrmRequestAllowed(email: string | null | undefined, method: string, pathname: string) {
  if (!isKenCrmEmail(email)) return true;
  return (method.toUpperCase() === "GET" || method.toUpperCase() === "HEAD")
    && ["/api/crm/session", "/api/crm/ken-payoff"].includes(pathname.replace(/\/$/, ""));
}

function isQuoteBuildError(error: unknown): error is { message: string; status: number } {
  return error instanceof Error
    && error.name === "QuoteBuildError"
    && "status" in error
    && typeof error.status === "number";
}

function getBearerToken(request: NextRequest) {
  const authorization = request.headers.get("authorization") || "";
  const [scheme, token] = authorization.split(" ");
  return scheme?.toLowerCase() === "bearer" && token ? token : null;
}

async function getUserFromToken(token: string): Promise<User> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new CrmAuthError(503, "Dedicated Supabase auth is not configured.");
  }

  const authClient = createClient(url, anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });

  const { data, error } = await authClient.auth.getUser(token);

  if (error || !data.user?.email) {
    throw new CrmAuthError(401, "CRM session is required.");
  }

  return data.user;
}

export async function requireCrmUser(request: NextRequest) {
  const token = getBearerToken(request);

  if (!token) {
    throw new CrmAuthError(401, "CRM session is required.");
  }

  if (quoterServiceTokenMatches(token)) {
    throw new CrmAuthError(403, QUOTER_SERVICE_DENIED_MESSAGE);
  }

  const user = await getUserFromToken(token);
  const email = user.email ? normalizeCrmEmail(user.email) : "";

  if (!email || !isAllowedCrmEmail(email)) {
    throw new CrmAuthError(403, "This CRM account is not allowed for the 805 CRM.");
  }

  if (!isKenCrmRequestAllowed(email, request.method, request.nextUrl.pathname)) {
    throw new CrmAuthError(403, "Ken's CRM login is restricted to read-only payoff access.");
  }

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    throw new CrmAuthError(503, "Dedicated Supabase database is not configured.");
  }

  const displayName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : typeof user.user_metadata?.name === "string"
        ? user.user_metadata.name
        : null;

  await maintainCrmProfile(JSON.stringify([process.env.NEXT_PUBLIC_SUPABASE_URL, user.id, email, displayName]), async () => {
    const { error } = await supabase.from("crm_profiles").upsert(
      {
        id: user.id,
        email,
        display_name: displayName,
        last_seen_at: new Date().toISOString()
      },
      { onConflict: "id" }
    );

    if (error) {
      throw new CrmAuthError(502, "CRM profile setup failed. Run the 805 CRM Supabase migration.");
    }
  });

  return {
    supabase,
    user,
    email,
    displayName
  };
}

/**
 * Staff sessions use requireCrmUser. A matching Quoter service token is accepted
 * only on the quote front-door routes. It does not upsert crm_profiles. The draft
 * actor is the active profile named by QUOTER_SERVICE_ACTOR_EMAIL.
 */
export async function requireQuoteFrontDoorActor(request: NextRequest): Promise<{
  supabase: QuoterDb;
  email: string;
  userId: string | null;
  kind: "quoter-service" | "staff";
}> {
  const token = getBearerToken(request);
  if (token && quoterServiceTokenMatches(token)) {
    if (!isQuoterFrontDoorRoute(request.nextUrl.pathname)) {
      throw new CrmAuthError(403, QUOTER_SERVICE_DENIED_MESSAGE);
    }
    const supabase = getSupabaseServiceClient();
    if (!supabase) {
      throw new CrmAuthError(503, "Dedicated Supabase database is not configured.");
    }
    const actor = await resolveQuoterStaffActor(supabase as unknown as QuoterProfileClient);
    return {
      supabase: quoterFrontDoorDb(supabase as unknown as QuoterDb, actor.id),
      email: actor.email,
      userId: actor.id,
      kind: "quoter-service",
    };
  }

  const staff = await requireCrmUser(request);
  return {
    supabase: staff.supabase as unknown as QuoterDb,
    email: staff.email,
    userId: staff.user.id,
    kind: "staff",
  };
}

/**
 * Staff sessions use requireCrmUser. A matching Quoter service token is accepted
 * only on /api/crm/sales-quotes/[id]/instant-price. It does not upsert crm_profiles.
 * The price actor is the active profile named by QUOTER_SERVICE_ACTOR_EMAIL.
 * The database handle can read that quote's line and save its instant price.
 */
export async function requireSalesQuoteInstantPriceActor(request: NextRequest): Promise<{
  supabase: InstantPriceDb;
  user: { id: string };
  email: string;
  kind: "quoter-service" | "staff";
}> {
  const token = getBearerToken(request);
  const quoteId = quoterInstantPriceQuoteId(request.nextUrl.pathname);
  if (token && quoterServiceTokenMatches(token)) {
    if (!quoteId) {
      throw new CrmAuthError(403, QUOTER_SERVICE_DENIED_MESSAGE);
    }
    const supabase = getSupabaseServiceClient();
    if (!supabase) {
      throw new CrmAuthError(503, "Dedicated Supabase database is not configured.");
    }
    const actor = await resolveQuoterStaffActor(supabase as unknown as QuoterProfileClient);
    return {
      supabase: quoterInstantPriceDb(supabase as unknown as InstantPriceDb, actor.id, quoteId),
      user: { id: actor.id },
      email: actor.email,
      kind: "quoter-service",
    };
  }

  const staff = await requireCrmUser(request);
  return {
    supabase: staff.supabase as unknown as InstantPriceDb,
    user: { id: staff.user.id },
    email: staff.email,
    kind: "staff",
  };
}

export function crmAuthErrorResponse(error: unknown) {
  if (error instanceof CrmAuthError || error instanceof QuoterServiceAuthError || isQuoteBuildError(error)) {
    return NextResponse.json({ message: error.message }, { status: error.status });
  }

  console.error(error);
  return NextResponse.json({ message: "CRM request failed." }, { status: 500 });
}
