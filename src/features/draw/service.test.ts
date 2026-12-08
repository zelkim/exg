import { describe, expect, it } from "vitest";
import { assignSecretSantas, reshuffleSecretSantas, sattoloCycle } from "./service";

function followCycle(pairs: { giverId: string; receiverId: string }[]) {
  const next = new Map(pairs.map((p) => [p.giverId, p.receiverId]));
  const start = pairs[0].giverId;
  const seen = new Set<string>();
  let current = start;
  do {
    seen.add(current);
    current = next.get(current)!;
  } while (current !== start && !seen.has(current));
  return { returnedToStart: current === start, length: seen.size };
}

describe("sattoloCycle", () => {
  it("never leaves an element in place and forms one cycle", () => {
    for (let n = 2; n <= 50; n++) {
      for (let run = 0; run < 40; run++) {
        const perm = sattoloCycle(n);
        expect(perm.toSorted((a, b) => a - b)).toEqual([...Array(n).keys()]);
        let i = 0;
        let steps = 0;
        do {
          expect(perm[i]).not.toBe(i);
          i = perm[i];
          steps++;
        } while (i !== 0);
        expect(steps).toBe(n);
      }
    }
  });

  it("produces every cyclic permutation of 4 elements", () => {
    const seen = new Set<string>();
    for (let run = 0; run < 2000; run++) seen.add(sattoloCycle(4).join(","));
    // (n-1)! = 6 distinct 4-cycles.
    expect(seen.size).toBe(6);
  });
});

describe("assignSecretSantas", () => {
  it("rejects fewer than 3 people", () => {
    expect(() => assignSecretSantas(["a", "b"])).toThrow();
  });

  it("rejects duplicate ids", () => {
    expect(() => assignSecretSantas(["a", "b", "a"])).toThrow();
  });

  it("holds the draw properties for sizes 3-50 across many runs", () => {
    for (let size = 3; size <= 50; size++) {
      const ids = Array.from({ length: size }, (_, i) => `member-${i}`);
      for (let run = 0; run < 100; run++) {
        const pairs = assignSecretSantas(ids);
        expect(pairs).toHaveLength(size);
        // Nobody draws themselves.
        for (const p of pairs) expect(p.giverId).not.toBe(p.receiverId);
        // Everybody gives exactly once and receives exactly once.
        expect(new Set(pairs.map((p) => p.giverId))).toEqual(new Set(ids));
        expect(new Set(pairs.map((p) => p.receiverId))).toEqual(new Set(ids));
        // One single cycle through everyone.
        expect(followCycle(pairs)).toEqual({ returnedToStart: true, length: size });
      }
    }
  });
});

describe("reshuffleSecretSantas", () => {
  it("gives everyone someone new, in one closed loop, for groups of 3 to 30", () => {
    for (let size = 3; size <= 30; size++) {
      const ids = Array.from({ length: size }, (_, i) => `m${i}`);
      for (let run = 0; run < 40; run++) {
        const before = assignSecretSantas(ids);
        const after = reshuffleSecretSantas(ids, before);
        const old = new Map(before.map((p) => [p.giverId, p.receiverId]));
        for (const pair of after) {
          expect(pair.receiverId).not.toBe(pair.giverId);
          expect(pair.receiverId).not.toBe(old.get(pair.giverId));
        }
        expect(followCycle(after)).toEqual({ returnedToStart: true, length: size });
      }
    }
  });
});
