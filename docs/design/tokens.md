# Design tokens

Implemented in `src/app/globals.css` as CSS variables on `:root` (light) and under
`@media (prefers-color-scheme: dark)` (dark), then exposed to Tailwind v4 through `@theme inline`
(`bg-surface`, `text-ink-2`, `text-display`, ...). **Variable names are stable**: the illustrator
draws with them, so values may be tuned but names do not change.

Direction in one line: an iOS-grouped interface (system font, neutral greys with a faint evergreen
cast) that carries the season in its content layer: evergreen for actions, cranberry ribbon for the
gift moment, kraft-paper gift tags, foil for small stamps, one editorial serif for big moments.

## Colour roles

Contrast is WCAG 2.x, computed from the hex values (script: relative luminance, `(L1+.05)/(L2+.05)`).
Body-size text needs 4.5:1; every text role below clears that on every surface it is used on.

| Variable | Role | Light | Dark | Contrast (light / dark) |
| --- | --- | --- | --- | --- |
| `--bg` | Page background (grouped background) | `#F2F2EE` | `#0B0E0C` | — |
| `--surface` | Cards, sheets, tab bar, inputs | `#FFFFFF` | `#171B19` | — |
| `--fill` | Secondary fills: input wells, pressed rows, skeletons, chips | `#E8E9E3` | `#232926` | — |
| `--separator` | Hairlines and borders (non-text, decorative) | `#D6D9D2` | `#2E3531` | 1.43 / 1.38 on surface (decorative only) |
| `--ink` | Primary text | `#171C19` | `#F1F3EF` | 17.26 / 15.58 on surface; 14.13 / 13.28 on fill |
| `--ink-2` | Secondary text, metadata | `#565E59` | `#A4ACA7` | 6.69 / 7.49 on surface; 5.47 / 6.38 on fill |
| `--ink-3` | Tertiary text, placeholders, inactive tab labels | `#606762` | `#8E9691` | 5.81 / 5.73 on surface; 4.76 / 4.89 on fill |
| `--accent` | **Evergreen. Actions only**: primary buttons, links, selected tab, focus within controls | `#1E5A43` | `#86D1AC` | 8.08 / 9.72 on surface; 7.20 / 10.84 on bg |
| `--on-accent` | Text and icons on an accent fill | `#FFFFFF` | `#08261A` | 8.08 / 9.01 on accent |
| `--accent-tint` | Quiet accent wash: secondary buttons, selected chips | `#E3EEE8` | `#1C2E26` | accent on tint 6.80 / 7.99 |
| `--berry` | **Cranberry ribbon. The gift moment only**: reveal, "your gift is ready" cue, recipient | `#9C1D45` | `#F390AE` | 7.85 / 7.80 on surface |
| `--on-berry` | Text on a berry fill | `#FFFFFF` | `#3A0716` | 7.85 / 7.70 on berry |
| `--danger` | Destructive actions and errors (always with a word, never colour alone) | `#B3261E` | `#FF8C82` | 6.54 / 7.72 on surface; 5.35 / 6.58 on fill |
| `--foil` | Gold foil: small stamps (budget, date), illustration highlights | `#7A5A12` | `#D8B45C` | 6.37 / 8.78 on surface |
| `--kraft` | Gift-tag paper | `#E4D0AE` | `#4A3C2C` | — |
| `--kraft-ink` | Text written on a tag | `#2E2418` | `#F4EAD8` | 10.08 / 8.92 on kraft |
| `--focus` | Keyboard focus ring (2px, 2px offset) | `#1660D0` | `#78AEFF` | 5.80 / 7.70 on surface (non-text needs 3:1) |
| `--scrim` | Behind sheets | `rgb(10 14 12 / .38)` | `rgb(0 0 0 / .6)` | — |

Rules: one colour means one thing. Evergreen means "you can do this"; cranberry means "your gift";
red means "this deletes". Status (joined, waiting) is always a word plus an icon, never a colour.

### Illustration palette

Artwork uses these (plus the roles above where natural). They follow light/dark automatically.

| Variable | Use | Light | Dark |
| --- | --- | --- | --- |
| `--ill-line` | Outlines, string | `#2B3330` | `#C9D1CC` |
| `--ill-wrap` | Main gift wrap (evergreen paper) | `#2E6B52` | `#2F6B53` |
| `--ill-wrap-2` | Wrap pattern / shade | `#245742` | `#25563F` |
| `--ill-ribbon` | Ribbon and bow | `#B3284F` | `#D45277` |
| `--ill-ribbon-2` | Ribbon shade | `#8A1C3C` | `#A83A5B` |
| `--ill-paper` | Envelopes, notebook pages, highlights | `#FBFAF6` | `#E9E6DE` |
| `--ill-kraft` | Tags, kraft paper (same as `--kraft`) | `#E4D0AE` | `#4A3C2C` |
| `--ill-foil` | Foil accents, stars, stamps | `#C49A3A` | `#D8B45C` |
| `--ill-shadow` | Ground shadows | `rgb(23 28 25 / .12)` | `rgb(0 0 0 / .45)` |

## Type

UI: the system stack (`-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, ...`).
Display: **Young Serif** (via `next/font/google`, variable `--font-young-serif`), a single-weight,
low-contrast old-style serif with the feel of a printed label. Used only for screen titles, empty
states, the recipient's name on tags and the reveal. Never for controls or body text.

All sizes are `rem`, so they scale with the browser's text size; line heights are unitless.

| Token (Tailwind) | Face | Size | Line height | Weight | Use |
| --- | --- | --- | --- | --- | --- |
| `text-reveal` | Young Serif | 2.75rem (44px) | 1.05 | 400 | The name on the reveal tag |
| `text-display` | Young Serif | 2.125rem (34px) | 1.1 | 400 | Screen titles (Large Title) |
| `text-title` | Young Serif | 1.5rem (24px) | 1.2 | 400 | Empty states, section moments, tag names |
| `text-headline` | System | 1.0625rem (17px) | 1.3 | 600 | Row titles, button labels |
| `text-body` | System | 1.0625rem (17px) | 1.45 | 400 | Body (17px on phones, per HIG) |
| `text-callout` | System | 1rem (16px) | 1.4 | 400 | Inputs inside dense sheets |
| `text-subhead` | System | 0.9375rem (15px) | 1.4 | 400 | Secondary lines |
| `text-footnote` | System | 0.8125rem (13px) | 1.35 | 400 | Metadata, hints, section headers (uppercase off) |
| `text-caption` | System | 0.75rem (12px) | 1.3 | 500 | Tab labels, badges. Smallest size in the app |

## Spacing, layout and radii

- 4px base (Tailwind's default scale). Column gutter 20px (`px-5`). Section gap 32px. Row height
  min 44px; every interactive target is at least 44 by 44 CSS px.
- Column: `max-width: 480px`, centred, on `--bg`. Safe areas: `env(safe-area-inset-*)` padding
  on the column and the tab bar (`viewport-fit=cover`).
- Tab bar: 56px + bottom safe area, surface with a hairline top border.

| Variable | Value | Use |
| --- | --- | --- |
| `--radius-control` | 12px | Buttons, inputs, chips' container |
| `--radius-card` | 18px | Grouped lists, cards |
| `--radius-sheet` | 24px | Top corners of sheets |
| `--radius-tag` | 10px | Gift tag corners |
| `--shadow-card` | `0 1px 2px rgb(0 0 0 / .04)` (dark: none, rely on surface step) | Cards |
| `--shadow-sheet` | `0 -8px 40px rgb(0 0 0 / .18)` | Sheets |

## Motion presets

Springs are written for `motion/react` as `{ type: "spring", visualDuration, bounce }`
(exported from `src/components/motion.ts`). Every animation has a reduced-motion answer, listed.

| Preset | visualDuration | bounce | Use | Reduced motion |
| --- | --- | --- | --- | --- |
| `press` | CSS 120ms ease-out to `scale(.97)` | — | Buttons and tappable rows | No scale; opacity .8 |
| `snappy` | 0.25s | 0.15 | Tab indicator, chips appearing, toggles | Instant |
| `gentle` | 0.35s | 0 | Page entry (8px rise + fade), state changes, list layout and reordering | Fade 150ms only |
| `sheet` | 0.42s | 0.08 | Sheets rising and settling; drag release | Fade 200ms, no travel |
| `reveal` | 0.6s | 0.28 | Tag flip and name settle in the reveal | Cross-fade from wrapped gift to tag (see below) |

Reveal timeline (about 2.6s, tap or Space/Enter to skip, then `markRevealSeen`):
0.0s gift settles in → 0.4–1.3s gift wiggles twice (anticipation) → 1.3s ribbon halves slide off,
bow lifts and fades → 1.7s lid lifts → 1.9s tag swings forward and flips → 2.3s name settles on the
tag → 2.6s picture and wishlist rise in. Reduced motion: the closed gift, then a 400ms cross-fade
to the tag with the name, then content; no movement.
