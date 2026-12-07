import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { testOutbox } from "@/lib/email";
import { resetDatabase } from "@/test/db";
import { auth } from "./auth";

beforeEach(resetDatabase);

describe("magic link sign-in", () => {
  it("emails a link that signs a new user in", async () => {
    const response = await auth.handler(
      new Request("http://localhost:3000/api/auth/sign-in/magic-link", {
        method: "POST",
        headers: { "content-type": "application/json", origin: "http://localhost:3000" },
        body: JSON.stringify({ email: "New.Person@Example.com", callbackURL: "/groups/abc" }),
      }),
    );
    expect(response.status).toBe(200);
    expect(testOutbox).toHaveLength(1);
    const message = testOutbox[0];
    expect(message.to.toLowerCase()).toBe("new.person@example.com");
    const link = message.text.match(/https?:\/\/\S+/)?.[0];
    expect(link).toContain("/api/auth/magic-link/verify?token=");
    expect(message.html).toContain("Sign in");

    const verify = await auth.handler(new Request(link!, { headers: { origin: "http://localhost:3000" } }));
    expect(verify.status).toBe(302);
    expect(verify.headers.get("location")).toContain("/groups/abc");
    const cookie = verify.headers.get("set-cookie") ?? "";
    expect(cookie).toContain("session_token");

    const user = await db.user.findUniqueOrThrow({ where: { email: "new.person@example.com" } });
    expect(user.username).toBeNull();

    const session = await auth.api.getSession({ headers: new Headers({ cookie: cookie.split(";")[0] }) });
    expect(session?.user.id).toBe(user.id);
  });
});
