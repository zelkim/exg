import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { auth } from "@/lib/auth";
import { createUser } from "@/test/factories";
import { resetDatabase } from "@/test/db";
import { GET } from "./route";

beforeEach(resetDatabase);
afterEach(() => vi.unstubAllEnvs());

const call = (as: string) => GET(new Request(`http://localhost:3000/api/dev/sign-in?as=${encodeURIComponent(as)}`));

describe("GET /api/dev/sign-in", () => {
  it.each(["test", "production", ""])("is a 404 when NODE_ENV is %j", async (nodeEnv) => {
    await createUser({ username: "sean" });
    vi.stubEnv("NODE_ENV", nodeEnv);
    const response = await call("sean");
    expect(response.status).toBe(404);
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("in development, signs in as the user and redirects home", async () => {
    const sean = await createUser({ username: "Sean" });
    vi.stubEnv("NODE_ENV", "development");
    const response = await call("sean");
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("http://localhost:3000/");
    const cookie = response.headers.get("set-cookie")!;
    expect(cookie).toMatch(/HttpOnly/);
    const session = await auth.api.getSession({ headers: new Headers({ cookie: cookie.split(";")[0] }) });
    expect(session?.user.id).toBe(sean.id);
  });

  it("in development, 404s for an unknown user", async () => {
    vi.stubEnv("NODE_ENV", "development");
    expect((await call("nobody")).status).toBe(404);
  });
});
