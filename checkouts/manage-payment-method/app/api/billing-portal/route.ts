import { appUrl } from "@/lib/app-url";
import { customerIdFromToken } from "@/lib/customer-account";
import { debi, type DebiBillingPortalSession } from "@/lib/debi";

/**
 * Sends the customer to Debi's billing portal, where they can see their
 * payments and update their payment method without any UI of yours. Debi
 * answers 404 when the portal isn't enabled on the account.
 */
export async function POST(request: Request) {
  const form = await request.formData();
  const token = String(form.get("token") ?? "");
  const customerId = customerIdFromToken(token);
  const managePage = `${appUrl(request)}/manage/${encodeURIComponent(token)}`;
  if (!customerId) {
    return Response.redirect(managePage, 303);
  }

  try {
    const session = await debi.post<DebiBillingPortalSession>("/billing_portal/sessions", {
      customer_id: customerId,
      return_url: managePage,
    });
    return Response.redirect(session.url, 303);
  } catch (error) {
    console.error("[billing-portal] could not open the portal", { customerId, error });
    return Response.redirect(`${managePage}?error=portal`, 303);
  }
}
