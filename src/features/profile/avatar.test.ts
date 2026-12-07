import sharp from "sharp";
import { beforeEach, describe, expect, it } from "vitest";
import { GET as getImage } from "@/app/api/images/[...key]/route";
import { db } from "@/lib/db";
import { getObject } from "@/lib/s3";
import { createUser } from "@/test/factories";
import { resetDatabase } from "@/test/db";
import { AVATAR_FIELD, AVATAR_MAX_BYTES } from "./contract";
import { removeAvatar, uploadAvatar } from "./service";

beforeEach(resetDatabase);

async function png(width: number, height: number) {
  return sharp({ create: { width, height, channels: 3, background: { r: 200, g: 30, b: 60 } } }).png().toBuffer();
}

function form(file: File | string | null) {
  const data = new FormData();
  if (file !== null) data.set(AVATAR_FIELD, file);
  return data;
}

const fetchImage = (key: string) =>
  getImage(new Request(`http://localhost/api/images/${key}`), { params: Promise.resolve({ key: key.split("/") }) });

describe("uploadAvatar", () => {
  it("stores a 512px WebP under a random key and serves it", async () => {
    const me = await createUser();
    const result = await uploadAvatar(me.id, form(new File([await png(1200, 900)], "me.png", { type: "image/png" })));
    if (!result.ok) throw new Error(result.error.message);
    expect(result.data.avatarUrl).toMatch(/^\/api\/images\/avatars\/[a-f0-9]{32}\.webp$/);

    const key = result.data.avatarUrl.replace("/api/images/", "");
    expect((await db.user.findUniqueOrThrow({ where: { id: me.id } })).avatarKey).toBe(key);

    const response = await fetchImage(key);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/webp");
    expect(response.headers.get("cache-control")).toContain("immutable");
    const meta = await sharp(Buffer.from(await response.arrayBuffer())).metadata();
    expect(meta).toMatchObject({ format: "webp", width: 512, height: 512 });
  });

  it("replaces and deletes the previous picture", async () => {
    const me = await createUser();
    const first = await uploadAvatar(me.id, form(new File([await png(64, 64)], "a.png", { type: "image/png" })));
    const second = await uploadAvatar(me.id, form(new File([await png(64, 64)], "b.png", { type: "image/png" })));
    if (!first.ok || !second.ok) throw new Error();
    expect(await getObject(first.data.avatarUrl.replace("/api/images/", ""))).toBeNull();

    expect((await removeAvatar(me.id)).ok).toBe(true);
    expect((await db.user.findUniqueOrThrow({ where: { id: me.id } })).avatarKey).toBeNull();
    expect(await getObject(second.data.avatarUrl.replace("/api/images/", ""))).toBeNull();
  });

  it("rejects missing, wrong-type, oversized and unreadable files", async () => {
    const me = await createUser();
    expect(await uploadAvatar(me.id, form(null))).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
    expect(await uploadAvatar(me.id, form("text"))).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
    expect(
      await uploadAvatar(me.id, form(new File(["gif"], "a.gif", { type: "image/gif" }))),
    ).toMatchObject({ ok: false, error: { code: "VALIDATION", message: expect.stringContaining("JPEG") } });
    expect(
      await uploadAvatar(me.id, form(new File([new Uint8Array(AVATAR_MAX_BYTES + 1)], "big.png", { type: "image/png" }))),
    ).toMatchObject({ ok: false, error: { code: "VALIDATION", message: expect.stringContaining("8 MB") } });
    expect(
      await uploadAvatar(me.id, form(new File(["not an image"], "x.png", { type: "image/png" }))),
    ).toMatchObject({ ok: false, error: { code: "VALIDATION", message: expect.stringContaining("couldn't read") } });
  });
});

describe("GET /api/images/[...key]", () => {
  it.each([
    "../etc/passwd",
    "avatars/../../secret",
    "avatars/%2e%2e/x.webp",
    "other/0123456789abcdef0123456789abcdef.webp",
    "avatars/0123456789abcdef0123456789abcdef.png",
    "avatars/sub/0123456789abcdef0123456789abcdef.webp",
  ])("rejects %s", async (key) => {
    expect((await fetchImage(key)).status).toBe(404);
  });

  it("404s for a well-formed key that does not exist", async () => {
    expect((await fetchImage("avatars/0123456789abcdef0123456789abcdef.webp")).status).toBe(404);
  });
});
