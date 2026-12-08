import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { groupIconArt } from "./index";
import { groupIconSets, groupIconSlugs } from "./manifest";

describe("group icons", () => {
  it("has artwork for every icon in the manifest, and no artwork left out of it", () => {
    expect(Object.keys(groupIconArt).sort()).toEqual([...groupIconSlugs].sort());
    const files = readdirSync(__dirname)
      .filter((f) => f.endsWith(".tsx") && !f.startsWith("_"))
      .map((f) => f.replace(/\.tsx$/, ""));
    expect(files.sort()).toEqual([...groupIconSlugs].sort());
  });

  it("uses each slug once", () => {
    expect(new Set(groupIconSlugs).size).toBe(groupIconSlugs.length);
    expect(groupIconSets.every((set) => set.icons.length > 0)).toBe(true);
  });
});
