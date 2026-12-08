import { createHmac } from "node:crypto";
import { usernameKeyOf } from "@/features/auth/contract";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

const notFound = () => new Response("Not found", { status: 404 });

/**
 * Development-only shortcut: GET /api/dev/sign-in?as=<username> creates a real
 * Better Auth session for a seeded user and redirects to `/`.
 * Returns 404 unless NODE_ENV is exactly "development".
 */
export async function GET(request: Request) {
  if (process.env.NODE_ENV !== "development") return notFound();

  const as = new URL(request.url).searchParams.get("as");
  const username = as ? usernameKeyOf(as) : "";
  if (!username) return new Response("Add ?as=<username>", { status: 400 });
  const user = await db.user.findUnique({ where: { usernameKey: username }, select: { id: true } });
  if (!user) return new Response(`No user named "${username}". Run pnpm db:seed first.`, { status: 404 });

  const ctx = await auth.$context;
  const session = await ctx.internalAdapter.createSession(user.id);
  const { name, attributes } = ctx.authCookies.sessionToken;
  // Same format Better Auth's setSignedCookie writes: "<token>.<base64 HMAC-SHA256>".
  const signature = createHmac("sha256", ctx.secret).update(session.token).digest("base64");
  const cookie = [
    `${name}=${encodeURIComponent(`${session.token}.${signature}`)}`,
    `Path=${attributes.path ?? "/"}`,
    `Max-Age=${attributes.maxAge ?? 60 * 60 * 24 * 7}`,
    "HttpOnly",
    `SameSite=${attributes.sameSite ?? "Lax"}`,
    ...(attributes.secure ? ["Secure"] : []),
  ].join("; ");

  return new Response(null, {
    status: 303,
    headers: { location: new URL("/", request.url).toString(), "set-cookie": cookie, "cache-control": "no-store" },
  });
}
