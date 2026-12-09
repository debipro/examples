import { signups, toPublicSignup } from "@/lib/signups";

/** Polled by the subscription page while the first payment settles. Reads the local copy only. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const signup = await signups.get(id);
  if (!signup) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  return Response.json(toPublicSignup(signup));
}
