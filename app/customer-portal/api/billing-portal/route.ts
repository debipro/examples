import { appUrl } from "@/lib/app-url";
import { customerIdFromToken } from "@/app/customer-portal/customer-account";
import { debi, type DebiBillingPortalSession } from "@/lib/debi";

/**
 * Sends the customer to Debi's billing portal, where they can see their
 * payments and update their payment method without any UI of yours. The
 * customer comes from the signed token, never from a plain id in the form.
 */
export async function POST(request: Request) {
  const form = await request.formData();
  const token = String(form.get("token") ?? "");
  const customerId = customerIdFromToken(token);
  const home = `${appUrl(request)}/customer-portal`;
  const backTo = form.get("from") === "home" ? home : `${home}/manage/${encodeURIComponent(token)}`;
  if (!customerId) {
    return Response.redirect(backTo, 303);
  }

  try {
    const session = await debi.post<DebiBillingPortalSession>("/billing_portal/sessions", {
      customer_id: customerId,
      return_url: backTo,
    });
    return Response.redirect(session.url, 303);
  } catch (error) {
    console.error(`[billing-portal] could not open the portal for customer ${customerId}: ${error}`);
    return Response.redirect(`${backTo}?error=portal`, 303);
  }
}
