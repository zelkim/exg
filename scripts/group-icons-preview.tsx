// Renders group icons to a PNG contact sheet (and optionally a JSON file of
// SVG markup) so artwork can be checked outside the browser.
//
//   pnpm tsx scripts/group-icons-preview.tsx --out sheet.png slug-a slug-b
//   pnpm tsx scripts/group-icons-preview.tsx --json icons.json slug-a slug-b
import { writeFileSync } from "node:fs";
import { createElement, type ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { illoPalette } from "../src/illustrations/theme";

const TILE = { light: "#e8e9e3", dark: "#232926" };
const CARD = { light: "#ffffff", dark: "#171b19" };
const INK = { light: "#171c19", dark: "#f1f3ef" };
// librsvg does not read the space-separated rgb() form the tokens use.
const SHADOW = { light: "rgba(23,28,25,0.12)", dark: "rgba(0,0,0,0.45)" };

type Mode = "light" | "dark";

function resolve(svg: string, mode: Mode): string {
  return svg.replace(/var\(--ill-([a-z0-9-]+),\s*(?:[^()]|\([^()]*\))*\)/g, (_, key: string) =>
    key === "shadow" ? SHADOW[mode] : (illoPalette[mode] as Record<string, string>)[key] ?? "#ff00ff",
  );
}

/** The icon as a nested <svg> placed at x, y with the given size. */
function place(svg: string, x: number, y: number, size: number): string {
  return svg.replace("<svg ", `<svg x="${x}" y="${y}" width="${size}" height="${size}" `);
}

function tile(svg: string, mode: Mode, x: number, y: number, size: number): string {
  const pad = size * 0.14;
  const r = size * 0.24;
  return (
    `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${r}" fill="${TILE[mode]}"/>` +
    place(resolve(svg, mode), x + pad, y + pad, size - pad * 2)
  );
}

async function main() {
  const args = process.argv.slice(2);
  let out: string | null = null;
  let json: string | null = null;
  const slugs: string[] = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--out") out = args[++i];
    else if (args[i] === "--json") json = args[++i];
    else slugs.push(args[i]);
  }
  if (slugs.length === 0 || (!out && !json)) {
    console.error("usage: group-icons-preview.tsx (--out sheet.png | --json icons.json) <slug...>");
    process.exit(1);
  }

  const icons: { slug: string; svg: string }[] = [];
  for (const slug of slugs) {
    const mod = (await import(`../src/illustrations/groups/${slug}.tsx`)) as { default: ComponentType };
    icons.push({ slug, svg: renderToStaticMarkup(createElement(mod.default)) });
  }

  if (json) writeFileSync(json, JSON.stringify(Object.fromEntries(icons.map((i) => [i.slug, i.svg]))));

  if (out) {
    // One row per icon: light 200, 56 and 40, then the same on dark.
    const rowH = 232;
    const half = 420;
    const width = half * 2;
    const height = rowH * icons.length;
    let body = "";
    (["light", "dark"] as const).forEach((mode, m) => {
      body += `<rect x="${m * half}" y="0" width="${half}" height="${height}" fill="${CARD[mode]}"/>`;
    });
    icons.forEach(({ slug, svg }, row) => {
      const y = row * rowH;
      (["light", "dark"] as const).forEach((mode, m) => {
        const x = m * half;
        body += tile(svg, mode, x + 16, y + 16, 200);
        body += tile(svg, mode, x + 240, y + 16, 56);
        body += tile(svg, mode, x + 320, y + 16, 40);
        body += `<text x="${x + 240}" y="${y + 120}" font-family="Helvetica, Arial, sans-serif" font-size="13" fill="${INK[mode]}">${slug}</text>`;
        body += `<text x="${x + 240}" y="${y + 140}" font-family="Helvetica, Arial, sans-serif" font-size="11" fill="${INK[mode]}" opacity="0.6">200 / 56 / 40 px</text>`;
      });
    });
    const sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`;
    await sharp(Buffer.from(sheet), { density: 144 }).png().toFile(out);
    console.log(`wrote ${out} (${icons.length} icons)`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
