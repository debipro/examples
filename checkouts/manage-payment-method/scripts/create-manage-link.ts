/**
 * Prints a link a customer can use to manage their payment method.
 *
 *   npm run link -- CSxxxxxxxx
 *
 * In production you'd generate it from your backend, for example when Debi
 * sends a `payment.updated` webhook for a rejected renewal, and email it.
 */
import { createManageToken, manageLinkSecret } from "../lib/manage-link.ts";

const customerId = process.argv[2];
const appUrl = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");

if (!customerId) {
  console.error("Usage: npm run link -- <debi_customer_id>");
  process.exit(1);
}
if (!process.env.DEBI_SECRET_KEY) {
  console.error("Missing DEBI_SECRET_KEY in .env.local");
  process.exit(1);
}

console.log(`${appUrl}/manage/${createManageToken(customerId, manageLinkSecret())}`);
