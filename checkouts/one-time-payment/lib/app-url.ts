/**
 * Public base URL of this app, used to build the URLs Debi sends the customer
 * back to. Set APP_URL when running behind a proxy or a tunnel.
 */
export function appUrl(request: Request): string {
  return (process.env.APP_URL ?? new URL(request.url).origin).replace(/\/$/, "");
}
