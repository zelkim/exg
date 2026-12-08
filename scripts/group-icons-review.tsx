// Builds the review page for the group icons: one HTML file with every icon
// from src/illustrations/groups/manifest.ts, grouped by set.
//
//   pnpm tsx scripts/group-icons-review.tsx <out.html>
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { createElement, type ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { groupIconSets } from "../src/illustrations/groups/manifest";
import { illoPalette } from "../src/illustrations/theme";

// The app's own tokens (src/app/globals.css), so the page shows the icons on
// the surfaces they will sit on.
const app = {
  light: {
    bg: "#f2f2ee",
    surface: "#ffffff",
    fill: "#e8e9e3",
    separator: "#d6d9d2",
    ink: "#171c19",
    "ink-2": "#565e59",
    accent: "#1e5a43",
    "on-accent": "#ffffff",
    "accent-tint": "#e3eee8",
    berry: "#9c1d45",
    "berry-tint": "#f6e4ea",
    focus: "#1660d0",
  },
  dark: {
    bg: "#0b0e0c",
    surface: "#171b19",
    fill: "#232926",
    separator: "#2e3531",
    ink: "#f1f3ef",
    "ink-2": "#a4aca7",
    accent: "#86d1ac",
    "on-accent": "#08261a",
    "accent-tint": "#1c2e26",
    berry: "#f390ae",
    "berry-tint": "#3a1722",
    focus: "#78aeff",
  },
} as const;

type Mode = "light" | "dark";

const vars = (mode: Mode) =>
  [
    ...Object.entries(app[mode]).map(([k, v]) => `--${k}:${v}`),
    ...Object.entries(illoPalette[mode]).map(([k, v]) => `--ill-${k}:${v}`),
  ].join(";");

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

async function render(slug: string): Promise<string | null> {
  const file = resolve(__dirname, `../src/illustrations/groups/${slug}.tsx`);
  if (!existsSync(file)) return null;
  const mod = (await import(file)) as { default: ComponentType };
  return renderToStaticMarkup(createElement(mod.default));
}

function tile(svg: string | null, cls: string): string {
  return `<span class="tile ${cls}">${svg ?? '<span class="missing">Not drawn</span>'}</span>`;
}

async function main() {
  const out = process.argv[2];
  if (!out) {
    console.error("usage: group-icons-review.tsx <out.html>");
    process.exit(1);
  }

  let total = 0;
  let missing = 0;
  const sections: string[] = [];
  const nav: string[] = [];
  const index: { slug: string; name: string; label: string }[] = [];

  for (const set of groupIconSets) {
    const cards: string[] = [];
    for (const icon of set.icons) {
      const svg = await render(icon.slug);
      total++;
      if (!svg) missing++;
      index.push({ slug: icon.slug, name: icon.name, label: icon.label });
      const chip = (mode: Mode) =>
        `<span class="chip on-${mode}">${tile(svg, "t40")}<span class="chip-text"><span class="chip-name">${esc(icon.name)}</span><span class="chip-sub">${mode === "light" ? "Light" : "Dark"} · 40px</span></span></span>`;
      cards.push(
        `<li class="card" data-slug="${icon.slug}" data-state="">
  <div class="card-top">
    ${tile(svg, "t112")}
    <div class="card-text">
      <h3>${esc(icon.name)}</h3>
      <p class="label">${esc(icon.label)}</p>
      <p class="slug">${icon.slug}</p>
    </div>
  </div>
  <div class="chips">${chip("light")}${chip("dark")}</div>
  <div class="verdict">
    <button type="button" class="v keep" data-v="keep" aria-pressed="false">Keep</button>
    <button type="button" class="v redo" data-v="redo" aria-pressed="false">Redo</button>
    <label class="sr" for="note-${icon.slug}">Note for ${esc(icon.name)}</label>
    <input id="note-${icon.slug}" class="note" type="text" maxlength="200" placeholder="Note (optional)" autocomplete="off">
  </div>
</li>`,
      );
    }
    nav.push(`<a href="#${set.key}">${esc(set.title)}</a>`);
    sections.push(
      `<section id="${set.key}" class="set">
  <header class="set-head"><h2>${esc(set.title)}</h2><p>${esc(set.about)} · ${set.icons.length} icons</p></header>
  <ul class="grid">
${cards.join("\n")}
  </ul>
</section>`,
    );
  }

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Group Icon Review</title>
<meta name="claude:search" content="A review board for ${total} holiday-themed group icons for a Secret Santa app, arranged in ${groupIconSets.length} named sets. Each icon is shown large and at 40 pixels on light and dark tiles, with its holiday name and the kind of group it stands for. Mark each icon Keep or Redo, add a note, filter by verdict and copy the review as text. An icon gallery, contact sheet or illustration sign-off page.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Young+Serif&display=swap" rel="stylesheet">
<style>
/* Layout: one column of named sets, each a grid of icon cards; a bar at the foot keeps the tally and the copy button in reach. */
:root{color-scheme:light;${vars("light")};
  --display:"Young Serif",Georgia,"Times New Roman",serif;
  --ui:-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,Helvetica,Arial,sans-serif;
  --mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){color-scheme:dark;${vars("dark")}}}
:root[data-theme="dark"]{color-scheme:dark;${vars("dark")}}
.on-light{${vars("light")}}
.on-dark{${vars("dark")}}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:400 16px/1.45 var(--ui);padding:0 0 96px}
.wrap{max-width:1120px;margin:0 auto;padding:0 20px}
.top{padding:40px 0 20px}
h1{font:400 34px/1.1 var(--display);margin:0 0 8px;text-wrap:balance}
.lede{margin:0;max-width:62ch;color:var(--ink-2)}
.sets{display:flex;flex-wrap:wrap;gap:8px;margin:20px 0 0;padding:0}
.sets a{display:inline-flex;align-items:center;min-height:36px;padding:0 14px;border-radius:999px;background:var(--surface);color:var(--ink);text-decoration:none;font-size:14px;border:1px solid var(--separator)}
.sets a:hover{border-color:var(--accent)}
.filters{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:16px 0 0}
.filters span{font-size:14px;color:var(--ink-2);margin-right:4px}
.f{min-height:36px;padding:0 14px;border-radius:999px;border:1px solid var(--separator);background:transparent;color:var(--ink);font:inherit;font-size:14px;cursor:pointer}
.f[aria-pressed="true"]{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.set{padding:28px 0 4px;scroll-margin-top:12px}
.set-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 14px;margin:0 0 14px}
h2{font:400 24px/1.2 var(--display);margin:0}
.set-head p{margin:0;color:var(--ink-2);font-size:14px}
.grid{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px}
.card{background:var(--surface);border-radius:18px;padding:16px;display:flex;flex-direction:column;gap:14px;border:2px solid transparent;min-width:0}
.card[data-state="keep"]{border-color:var(--accent)}
.card[data-state="redo"]{border-color:var(--berry)}
.card[hidden]{display:none}
.card-top{display:flex;gap:14px;align-items:center;min-width:0}
.card-text{min-width:0}
h3{font:400 19px/1.2 var(--display);margin:0 0 4px;text-wrap:balance}
.label{margin:0;color:var(--ink-2);font-size:14px}
.slug{margin:4px 0 0;font:12px/1.3 var(--mono);color:var(--ink-2);overflow-wrap:anywhere}
.tile{display:inline-flex;flex:none;align-items:center;justify-content:center;background:var(--fill)}
.tile svg{display:block;width:72%;height:72%}
.t112{width:112px;height:112px;border-radius:26px}
.t40{width:40px;height:40px;border-radius:10px}
.missing{font-size:10px;color:var(--ink-2);text-align:center}
.chips{display:grid;grid-template-columns:1fr;gap:8px}
.chip{display:flex;align-items:center;gap:10px;min-width:0;padding:10px;border-radius:14px;background:var(--surface);color:var(--ink);border:1px solid var(--separator)}
.chip-text{display:flex;flex-direction:column;min-width:0}
.chip-name{font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.chip-sub{font-size:11px;color:var(--ink-2)}
.verdict{display:flex;gap:8px;align-items:center}
.v{flex:none;min-height:40px;padding:0 14px;border-radius:12px;border:1px solid var(--separator);background:transparent;color:var(--ink);font:inherit;font-size:14px;font-weight:600;cursor:pointer}
.v.keep[aria-pressed="true"]{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
.v.redo[aria-pressed="true"]{background:var(--berry);border-color:var(--berry);color:var(--bg)}
.note{flex:1;min-width:0;min-height:40px;padding:0 12px;border-radius:12px;border:1px solid var(--separator);background:var(--bg);color:var(--ink);font:inherit;font-size:14px}
.note::placeholder{color:var(--ink-2)}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.empty{margin:24px 0;color:var(--ink-2)}
.bar{position:fixed;left:0;right:0;bottom:0;background:var(--surface);border-top:1px solid var(--separator);padding:12px 0 calc(12px + env(safe-area-inset-bottom,0px))}
.bar .wrap{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;justify-content:space-between}
.tally{margin:0;font-size:14px;font-variant-numeric:tabular-nums}
.tally b{font-weight:600}
.copy{min-height:44px;padding:0 20px;border-radius:12px;border:0;background:var(--accent);color:var(--on-accent);font:inherit;font-weight:600;cursor:pointer}
.status{font-size:14px;color:var(--ink-2);margin:0 12px 0 0}
.bar-actions{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
@media (max-width:420px){.grid{grid-template-columns:1fr}.t112{width:88px;height:88px;border-radius:20px}}
</style>
</head>
<body>
<div class="wrap">
  <header class="top">
    <h1>Group icon review</h1>
    <p class="lede">${total} icons a group can pick for itself, in ${groupIconSets.length} sets. Each is shown large, then at 40 pixels on the light and dark group card, which is where it will mostly be seen. Mark each one Keep or Redo, add a note where it helps, then copy the review.${missing ? ` ${missing} are not drawn yet.` : ""}</p>
    <nav class="sets" aria-label="Sets">${nav.join("")}</nav>
    <div class="filters" role="group" aria-label="Show">
      <span>Show</span>
      <button type="button" class="f" data-f="all" aria-pressed="true">All</button>
      <button type="button" class="f" data-f="none" aria-pressed="false">Unmarked</button>
      <button type="button" class="f" data-f="keep" aria-pressed="false">Keep</button>
      <button type="button" class="f" data-f="redo" aria-pressed="false">Redo</button>
    </div>
  </header>
  <main>
${sections.join("\n")}
    <p class="empty" id="empty" hidden>No icons match this filter.</p>
  </main>
</div>
<div class="bar">
  <div class="wrap">
    <p class="tally" id="tally" aria-live="polite"></p>
    <div class="bar-actions">
      <p class="status" id="status" role="status"></p>
      <button type="button" class="copy" id="copy">Copy review</button>
    </div>
  </div>
</div>
<script>
(function(){
  var ICONS=${JSON.stringify(index)};
  var KEY="exg-group-icon-review-v1";
  var state={};
  try{state=JSON.parse(localStorage.getItem(KEY)||"{}")||{}}catch(e){state={}}
  var filter="all";
  function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}}
  function entry(slug){return state[slug]||(state[slug]={v:"",note:""})}
  function paint(){
    var keep=0,redo=0,shown=0;
    document.querySelectorAll(".card").forEach(function(card){
      var e=state[card.dataset.slug]||{v:"",note:""};
      card.dataset.state=e.v||"";
      card.querySelectorAll(".v").forEach(function(b){b.setAttribute("aria-pressed",String(b.dataset.v===e.v))});
      if(e.v==="keep")keep++;if(e.v==="redo")redo++;
      var show=filter==="all"||(filter==="none"?!e.v:e.v===filter);
      card.hidden=!show;if(show)shown++;
    });
    document.querySelectorAll(".set").forEach(function(s){s.hidden=!s.querySelector(".card:not([hidden])")});
    document.getElementById("empty").hidden=shown>0;
    document.getElementById("tally").innerHTML="<b>"+keep+"</b> keep · <b>"+redo+"</b> redo · <b>"+(ICONS.length-keep-redo)+"</b> unmarked";
  }
  document.querySelectorAll(".card").forEach(function(card){
    var slug=card.dataset.slug;
    var note=card.querySelector(".note");
    note.value=(state[slug]&&state[slug].note)||"";
    note.addEventListener("input",function(){entry(slug).note=note.value;save()});
    card.querySelectorAll(".v").forEach(function(b){
      b.addEventListener("click",function(){var e=entry(slug);e.v=e.v===b.dataset.v?"":b.dataset.v;save();paint()});
    });
  });
  document.querySelectorAll(".f").forEach(function(b){
    b.addEventListener("click",function(){
      filter=b.dataset.f;
      document.querySelectorAll(".f").forEach(function(o){o.setAttribute("aria-pressed",String(o===b))});
      paint();
    });
  });
  function report(){
    var redo=[],keep=[],none=[];
    ICONS.forEach(function(i){
      var e=state[i.slug]||{v:"",note:""};
      var note=(e.note||"").trim();
      var line="- "+i.slug+" ("+i.name+")"+(note?": "+note:"");
      if(e.v==="redo")redo.push(line);else if(e.v==="keep")keep.push(note?line:i.slug);else none.push(note?line:i.slug);
    });
    function block(title,items){
      if(!items.length)return title+" (0)";
      var plain=items.filter(function(x){return x.charAt(0)!=="-"});
      var noted=items.filter(function(x){return x.charAt(0)==="-"});
      return title+" ("+items.length+")"+(noted.length?"\\n"+noted.join("\\n"):"")+(plain.length?"\\n"+plain.join(", "):"");
    }
    return ["Group icon review",block("Redo",redo),block("Keep",keep),block("Unmarked",none)].join("\\n\\n");
  }
  document.getElementById("copy").addEventListener("click",function(){
    var status=document.getElementById("status");
    var text=report();
    function fail(){status.textContent="Copying is blocked here. Select the text below instead.";var ta=document.getElementById("fallback");if(!ta){ta=document.createElement("textarea");ta.id="fallback";ta.readOnly=true;ta.rows=8;ta.style.cssText="width:100%;margin-top:8px;font:12px/1.4 var(--mono);background:var(--bg);color:var(--ink);border:1px solid var(--separator);border-radius:12px;padding:10px";document.querySelector(".bar .wrap").appendChild(ta)}ta.value=text;ta.focus();ta.select()}
    try{navigator.clipboard.writeText(text).then(function(){status.textContent="Copied. Paste it into the chat."},fail)}catch(e){fail()}
  });
  paint();
})();
</script>
</body>
</html>
`;

  mkdirSync(dirname(resolve(out)), { recursive: true });
  writeFileSync(out, html);
  console.log(`wrote ${out}: ${total} icons, ${missing} not drawn, ${(html.length / 1024).toFixed(0)} KB`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
