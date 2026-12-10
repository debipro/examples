import { debi, DebiApiError, type DebiBillingPortalConfiguration, type DebiCustomer } from "../../lib/debi.ts";

export type PortalStep = "portal_disabled" | "no_customer" | "create_portal" | "open_portal";

/** Which screen the portal page shows. Pure, so it's easy to test. */
export function portalStep(state: {
  portalEnabled: boolean;
  customer: DebiCustomer | null;
  configuration: DebiBillingPortalConfiguration | null;
}): PortalStep {
  if (!state.portalEnabled) {
    return "portal_disabled";
  }
  if (!state.customer) {
    return "no_customer";
  }
  return state.configuration ? "open_portal" : "create_portal";
}

/**
 * The customer this example works with: the first one in your Debi account.
 * In your app, it's the signed-in user.
 */
export async function firstCustomer(): Promise<DebiCustomer | null> {
  const [customer] = await debi.get<DebiCustomer[]>("/customers?limit=1");
  return customer ?? null;
}

/**
 * A customer with an active subscription, so the "change payment method" demo
 * shows subscriptions moving to the new method. Falls back to the first one.
 */
export async function customerWithSubscription(): Promise<DebiCustomer | null> {
  const [subscription] = await debi.get<{ customer: DebiCustomer | null }[]>(
    "/subscriptions?statuses[]=active&limit=1",
  );
  return subscription?.customer ?? firstCustomer();
}

/**
 * The configuration Debi uses for new portal sessions, or null when the
 * account has none yet. `enabled` is false when the billing portal isn't
 * turned on for the account: Debi answers 404 to every portal endpoint.
 */
export async function loadDefaultConfiguration(): Promise<{
  enabled: boolean;
  configuration: DebiBillingPortalConfiguration | null;
}> {
  try {
    const [configuration] = await debi.get<DebiBillingPortalConfiguration[]>(
      "/billing_portal/configurations?is_default=1",
    );
    return { enabled: true, configuration: configuration ?? null };
  } catch (error) {
    if (error instanceof DebiApiError && error.status === 404) {
      return { enabled: false, configuration: null };
    }
    throw error;
  }
}

/**
 * Creates the account's first portal configuration, which Debi makes the
 * default. Customers can update their data, see and retry payments, change
 * their payment method and cancel subscriptions; turn off what you don't want.
 */
export function createDefaultConfiguration(): Promise<DebiBillingPortalConfiguration> {
  return debi.post<DebiBillingPortalConfiguration>("/billing_portal/configurations", {
    login_page: { enabled: false },
    features: {
      customer_update: true,
      invoice_history: true,
      payment_method_update: true,
      subscription_cancel: true,
    },
  });
}
