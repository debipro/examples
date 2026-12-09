import { createHmac, timingSafeEqual } from "node:crypto";

const DEFAULT_TTL_SECONDS = 7 * 24 * 60 * 60;

/**
 * Signed, expiring tokens for "update your payment method" links, like the
 * ones you'd email to a customer whose card was rejected. The token carries
 * the Debi customer id; without the link secret nobody can forge one.
 *
 * If your app has logins, you don't need this: take the customer id from the
 * signed-in user instead.
 */

/**
 * The key that signs manage links, derived from your Debi secret key so
 * there's nothing else to configure. Rotating the Debi key invalidates every
 * link already sent.
 */
export function manageLinkSecret(debiSecretKey: string | undefined = process.env.DEBI_SECRET_KEY): string {
  if (!debiSecretKey) {
    throw new Error("Missing DEBI_SECRET_KEY. Copy .env.example to .env.local and fill it in.");
  }
  return createHmac("sha256", debiSecretKey).update("manage-payment-method-link").digest("base64url");
}

export function createManageToken(
  customerId: string,
  secret: string,
  ttlSeconds: number = DEFAULT_TTL_SECONDS,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): string {
  const payload = Buffer.from(JSON.stringify({ customerId, expiresAt: nowSeconds + ttlSeconds })).toString("base64url");
  return `${payload}.${sign(payload, secret)}`;
}

/** Returns the customer id, or null when the token is forged, malformed or expired. */
export function readManageToken(
  token: string,
  secret: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): string | null {
  const [payload, signature, ...rest] = token.split(".");
  if (!payload || !signature || rest.length > 0) {
    return null;
  }

  const expected = Buffer.from(sign(payload, secret));
  const actual = Buffer.from(signature);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return null;
  }

  try {
    const { customerId, expiresAt } = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof customerId !== "string" || typeof expiresAt !== "number" || expiresAt < nowSeconds) {
      return null;
    }
    return customerId;
  } catch {
    return null;
  }
}

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}
