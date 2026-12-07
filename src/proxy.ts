import { NextResponse, type NextRequest } from "next/server";

/** Request header carrying the path being visited. Always overwritten here. */
export const PATH_HEADER = "x-exg-path";

/**
 * Passes the requested path to server components, so a signed-out visit to a
 * deep link (say /groups/abc) can return there after signing in.
 */
export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set(PATH_HEADER, request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  // Pages only: skip API routes, Next.js internals and files with an extension.
  matcher: ["/((?!api/|_next/|.*\\..*).*)"],
};
