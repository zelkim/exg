# Design brief

For the UI designer and the illustrator. Product behaviour is in [../PLAN.md](../PLAN.md).

## What this is

A Secret Santa app for groups of friends, family and officemates in the Philippines. People open it a handful of times in December: to join, to fill a wishlist, to find out who they drew, and to check that person's wishlist while shopping. It should feel like a well-made iOS app that happens to be dressed for Christmas, not a Christmas card with buttons on it.

## Baseline: Apple's Human Interface Guidelines

The `apple-design` skill is the standard. Its reference pages are at
`~/.claude/plugins/cache/apple-design-skill/apple-design/f3379aca87f2/skills/apple-design/references/hig/`.
Read before you design: `accessibility.md`, `layout.md`, `typography.md`, `color.md`, `motion.md`, `dark-mode.md`, `branding.md`, `tab-bars.md`, `sheets.md`, `buttons.md`, `lists-and-tables.md`, `text-fields.md`, `entering-data.md`, `loading.md`, `feedback.md`, `onboarding.md`, `alerts.md`, `writing.md`, `icons.md`. This is a web app, so take the principles and foundations; native-only conventions do not apply.

Non-negotiables:

- Text contrast 4.5:1 (3:1 for 18pt+ or bold). Compute it from the hex values and record the figures.
- Touch targets 44 by 44 CSS px. Body text 17px on phones, never below 11px.
- Text scales with the browser setting; layouts survive 200% zoom.
- Nothing conveyed by colour alone. Every icon-only control has an accessible name. Full keyboard use with a visible focus ring.
- Light and dark follow the system. No in-app theme switch.
- `prefers-reduced-motion` gets a calm equivalent of every animation, including the reveal.
- Feedback lives in the interface, not in alert dialogs. Destructive actions (delete group, remove item, revoke invite) confirm first.

## Layout

One centred column, max width about 480px, on every screen size. On desktop the column sits centred on a quiet background; do not invent a wide layout. Bottom tab bar with three tabs: Groups, Wishlist, Profile. Tabs navigate; actions live in the screen. Secondary tasks (add item, search, invite people, edit group) open in sheets that rise from the bottom, dismiss by swipe or a visible close control, and trap focus.

## Christmas, with restraint

The user's words: "a lot of editorialized design pegs for the Christmas theme but not super emphasized, UI-first while introducing design and illustrations to compliment."

- Navigation and controls stay neutral and system-like: system font stack, familiar sizes and placement.
- The season lives in the content layer: one editorial display typeface for big moments (screen titles, the reveal, empty states), a small palette, and spot illustrations.
- Ground the visual world in the object itself: gift wrap, kraft paper, ribbon, string, gift tags, postmarks, foil stamping. Evergreen, cranberry, paper and foil are a starting point, not a prescription. Avoid the default "warm cream, high-contrast serif, terracotta accent" look, clip-art Santa, and snowfall over the interface.
- One colour means one thing. Keep the brand colour for primary actions and for moments.

## Signature: the gift tag

The reveal is the one moment the app is remembered by. A wrapped gift, the ribbon comes undone, a tag turns over, and the recipient's name is written on it, followed by their picture and wishlist. The same tag shape recurs quietly elsewhere (group cards, the recipient card), so the reveal feels like the payoff of something already seen. Spend the boldness here and keep everything around it calm.

## Motion

Spring-based, brief, interruptible (use `motion/react`). Sheets, list reordering, tab changes and button presses should feel like iOS. The reveal is the only long, orchestrated sequence: build anticipation over two to three seconds, allow tap to skip, and call `markRevealSeen` when it ends.

## Illustrations and icons

- The illustrator draws everything as SVG React components: spot illustrations and a small custom icon set.
- The UI designer uses `<Illustration name="..." />` and `<Icon name="..." />` from `src/components/`. Both render a placeholder until the name is registered in `src/illustrations/index.ts` or `src/illustrations/icons/index.ts`, then pick up the real artwork with no code change.
- Requests, sizes and status live in [../illustrations/requests.md](../illustrations/requests.md).
- Artwork uses the design tokens (CSS variables) for colour so it works in light and dark, and never bakes in text.

## Deliverables in `docs/design/`

- `tokens.md` (UI designer, first): colour roles with light and dark hex values and contrast figures, type scale, spacing, radii, and motion presets.
