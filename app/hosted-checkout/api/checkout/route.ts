import { findItem } from "@/app/hosted-checkout/catalog";
import { appUrl } from "@/lib/app-url";
import { debi, type DebiSession } from "@/lib/debi";

/**
 * Receives the "Comprar" form, creates a Debi checkout session and redirects
 * the customer to it. Debi's checkout collects the customer's data and payment
 * method, shows the result, lets them retry, and finally sends them to
 * `success_url` with `?session_id=` appended.
 */
export async function POST(request: Request) {
  const home = `${appUrl(request)}/hosted-checkout`;
  const form = await request.formData();
  const item = findItem(String(form.get("itemId") ?? ""));
  if (!item) {
    return Response.redirect(`${home}?error=item`, 303);
  }

  try {
    const session = await debi.post<DebiSession>("/sessions", {
      kind: item.kind,
      amount: item.amount,
      description: item.title,
      success_url: `${home}/order`,
      ...(item.editableAmount ? { editable_amount: true } : {}),
      ...(item.kind === "subscription" ? { interval_unit: item.intervalUnit, interval: 1 } : {}),
    });
    return Response.redirect(session.public_uri, 303);
  } catch (error) {
    console.error(`[checkout] could not create the session for ${item.id}: ${error}`);
    return Response.redirect(`${home}?error=checkout`, 303);
  }
}
