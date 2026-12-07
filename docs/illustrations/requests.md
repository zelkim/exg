# Illustration and icon requests

Shared by the UI designer (requests) and the illustrator (delivers).

How it works:

1. The UI designer adds a row with status `requested` and uses `<Illustration name="..."/>` or `<Icon name="..."/>` straight away. A placeholder renders until the artwork exists.
2. The illustrator draws it in `src/illustrations/`, registers it under the same `name` in `src/illustrations/index.ts` (or `icons/index.ts`), sets the status to `done`, and messages the UI designer.
3. The UI designer checks it in place and either leaves it or sets the status to `revise` with a note.

Rules for artwork: SVG React components that accept `SVGProps<SVGSVGElement>` and spread them onto the root `<svg>`; a `viewBox` and no fixed width/height; colours from the CSS variables in `docs/design/tokens.md` (fall back to `currentColor` until tokens exist); no embedded text or raster images; works in light and dark.

Statuses: `requested`, `in progress`, `done`, `revise`.

## Illustrations

The lead seeded these from the plan. The UI designer owns the list from here: refine the briefs, add, or remove.

| name | Where | Brief | Aspect | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `sign-in-hero` | Sign-in, top of the column above the serif title | A small stack of two or three wrapped gifts (evergreen wrap `--ill-wrap`, cranberry ribbon `--ill-ribbon`), one kraft tag hanging loose. Calm, lots of air; no ground line beyond a soft `--ill-shadow`. Rendered 240px wide on phones, 280px max | 4:3 | done | Tokens are in docs/design/tokens.md (Illustration palette). src/illustrations/sign-in-hero.tsx, viewBox 400x300. Content spans roughly x 60-345, y 45-270, so it sits centred with air; checked at 240/400px light+dark |
| `empty-groups` | Home, no groups yet, above "Start your first exchange" | An unaddressed kraft gift tag on a loop of string, slightly turned. Rendered 160px | 1:1 | done | src/illustrations/empty-groups.tsx, viewBox 240x240; checked at 160px light+dark |
| `empty-wishlist` | Wishlist with no items, and the recipient's empty wishlist on a drawn group | An open notebook (`--ill-paper`) with blank ruled lines, a pencil and a small evergreen sprig. Rendered 160px | 1:1 | done | Used in two places, so keep it neutral (not "yours"). src/illustrations/empty-wishlist.tsx, viewBox 240x240. Neutral (no owner cue); checked at 160px light+dark |
| `waiting` | Group while gathering, under the header, above "Waiting on N people" | Three or four kraft tags pegged on a string line; one or two already have a small foil check stamp, the rest blank. Rendered full column width (max 440px), height follows 4:3 but is cropped to 200px max | 4:3 | done | src/illustrations/waiting.tsx, viewBox 480x360. All content sits in y 100-280, so a centred crop to 200px tall at 440px wide (viewBox y 71-289; use `preserveAspectRatio="xMidYMid slice"` on a 440x200 box) keeps it whole. Two tags stamped, two blank, last peg empty |
| `invite` | Invite page, above the group name | A single envelope (`--ill-paper`) with a cranberry ribbon seal and a tiny tag. Rendered 160px | 1:1 | done | src/illustrations/invite.tsx, viewBox 240x240; checked at 160px light+dark |
| `reveal-gift` | Reveal, centred, 300px on phones (max 340px) | The wrapped gift. Animatable parts exactly as in the part structure at the bottom of this file. The tag hangs off the front-right of the lid on its string and must be big enough to carry a name in 44px serif when it is scaled up (the UI scales the tag ~1.8x during the flip, so its resting size can be ~150x100 viewBox units) | 1:1 | done | src/illustrations/reveal-gift.tsx. All 8 `data-part` groups in contract order, fill-box/centre; `tag` origin is the hole (also exported as `revealGiftLayout.origin` for motion `originX/originY`). `revealGiftLayout` (re-exported from `@/illustrations`, which reveal.tsx reads) = `{ tag, text, hole, origin }`: `tag` 150x96 at (230,204), `rotate: 6` deg clockwise about the rect's own centre; `text` is the clear area right of the hole. Tag fill is `--ill-kraft`, so set the name in `--kraft-ink`. Note: the strip of ribbon across the lid lives in `bow` (lifting the bow clears the lid); both ribbons and the box's open top continue under the lid, so nothing gaps. Checked at 120/300px light+dark and with parts pulled apart |
| `gift-tag` | Recipient card on a drawn group (full width, ~300px), group cards on Home (40px icon-size, decorative) | The recurring tag shape: kraft (`--ill-kraft`) with a punched hole on the left and a short loop of string, horizontal. Keep the centre 70% of the tag clear and flat: the UI sets the name over it in live text with `--kraft-ink` | 3:2 | done | Shape only, no text. Until it lands the UI draws a CSS tag of the same shape. Delivered: src/illustrations/gift-tag.tsx, viewBox 300x200 (3:2). Fill `--ill-kraft`, so the name goes in `--kraft-ink`. Clear text area exported from `@/illustrations` as `giftTagLayout.text` (fractions of the box: x .26, y .16, w .68, h .68); the hole and grommet end at x .24, so your current `left-[24%]` text box clears them. Outline is a non-scaling 2px line, so it holds at 40px and 300px. Right corners r=10 at 300px, matching `--radius-tag` |

## Icons

24 by 24 grid, drawn with `currentColor`, one consistent stroke weight that matches body text. The UI designer adds what the screens need.

| name | Use | Status | Notes |
| --- | --- | --- | --- |
| `tab-groups` | Tab bar | done | Provide a filled variant as `tab-groups-fill` for the selected state. Delivered; fill variant cuts details out with a useId mask |
| `tab-wishlist` | Tab bar | done | With `tab-wishlist-fill`. Delivered; fill variant cuts details out with a useId mask |
| `tab-profile` | Tab bar | done | With `tab-profile-fill`. Delivered; fill variant cuts details out with a useId mask |
| `plus` | Add | done | src/illustrations/icons/. 24 grid, 1.75 stroke, currentColor; checked at 17/24/48px light+dark |
| `close` | Dismiss sheets | done | src/illustrations/icons/. 24 grid, 1.75 stroke, currentColor; checked at 17/24/48px light+dark |
| `chevron-right` | List disclosure | done | src/illustrations/icons/. 24 grid, 1.75 stroke, currentColor; checked at 17/24/48px light+dark |
| `chevron-left` | Back | done | src/illustrations/icons/. 24 grid, 1.75 stroke, currentColor; checked at 17/24/48px light+dark |
| `search` | Search field | done | src/illustrations/icons/. 24 grid, 1.75 stroke, currentColor; checked at 17/24/48px light+dark |
| `trash` | Remove | done | src/illustrations/icons/. 24 grid, 1.75 stroke, currentColor; checked at 17/24/48px light+dark |
| `drag-handle` | Reorder wishlist | done | src/illustrations/icons/. 24 grid, 1.75 stroke, currentColor; checked at 17/24/48px light+dark |
| `check` | Accepted, success | done | src/illustrations/icons/. 24 grid, 1.75 stroke, currentColor; checked at 17/24/48px light+dark |
| `mail` | Invites | done | src/illustrations/icons/. 24 grid, 1.75 stroke, currentColor; checked at 17/24/48px light+dark |
| `calendar` | Opening date | done | src/illustrations/icons/. 24 grid, 1.75 stroke, currentColor; checked at 17/24/48px light+dark |
| `gift` | Recipient, wishlist | done | src/illustrations/icons/. 24 grid, 1.75 stroke, currentColor; checked at 17/24/48px light+dark |
| `link` | Product link | done | src/illustrations/icons/. 24 grid, 1.75 stroke, currentColor; checked at 17/24/48px light+dark |
| `camera` | Display picture | done | src/illustrations/icons/. 24 grid, 1.75 stroke, currentColor; checked at 17/24/48px light+dark |
| `ellipsis` | More actions on a row (organizer actions on a pending invite) | done |Three dots, horizontal. Delivered in src/illustrations/icons/; same grid and stroke as the set, checked at 17/24/48px light+dark |
| `pencil` | Edit wishlist item / group | done | Delivered in src/illustrations/icons/; same grid and stroke as the set, checked at 17/24/48px light+dark |
| `refresh` | Resend invite | done |Circular arrow. Delivered in src/illustrations/icons/; same grid and stroke as the set, checked at 17/24/48px light+dark |
| `person-plus` | Invite people | done | Delivered in src/illustrations/icons/; same grid and stroke as the set, checked at 17/24/48px light+dark |
| `arrow-up-right` | Open product link in a new tab | done | Delivered in src/illustrations/icons/; same grid and stroke as the set, checked at 17/24/48px light+dark |
| `photo` | Add a photo to a manual item | done | Delivered in src/illustrations/icons/; same grid and stroke as the set, checked at 17/24/48px light+dark |
| `clock` | Waiting on someone (pending invite) | done | Delivered in src/illustrations/icons/; same grid and stroke as the set, checked at 17/24/48px light+dark |
| `peso` | Budget | done |The ₱ sign drawn as an icon. Delivered in src/illustrations/icons/; same grid and stroke as the set, checked at 17/24/48px light+dark |
| `sparkle` | Replay the reveal | done |Small four-point star. Delivered in src/illustrations/icons/; same grid and stroke as the set, checked at 17/24/48px light+dark |

## `reveal-gift` part structure (agreed up front so nobody waits)

One SVG component, `viewBox="0 0 400 400"`, registered as `reveal-gift`. The UI animates its parts with `useAnimate` from `motion/react` using attribute selectors, so:

- Each part is a `<g data-part="...">` that can move, rotate, scale or fade on its own without leaving a hole in another part.
- Parts, back to front: `shadow`, `box`, `ribbon-vertical`, `ribbon-horizontal`, `lid`, `bow`, `tag-string`, `tag`.
- Every part group carries `style={{ transformBox: "fill-box", transformOrigin: "center" }}`. The `tag` pivots from its string hole instead: give it the transform origin of the hole.
- The `tag` is blank. The UI sets the recipient's name over it in live text, so also export `revealGiftLayout` from the same file with the tag's resting rectangle and rotation in viewBox units: `{ tag: { x, y, width, height, rotate } }`.
- The resting pose (no animation applied) is the closed, wrapped gift, and must look finished as a still image: that is what reduced-motion users see.

Until the artwork is registered, the UI designer builds the sequence against a stand-in with the same `data-part` names.
