# Group icons

A set of small illustrations a group can pick as its icon. Each stands for a
kind of group (a department, a committee, a barkada) and carries a holiday
name. The list, names and sets are in `src/illustrations/groups/manifest.ts`.

## Where they are shown

Bare, with no tile: the artwork stands on a soft ground shadow
(`GroupIcon` in `src/components/groups/group-icon.tsx`), like the other spot
illustrations. Mostly at 48px (group cards on Home), as small as 28px (reveal
header), and about 120px on the group and invite pages. **48px is the size
that matters.** If it does not read at 48px it is not finished. Because there
is no tile, keep the drawing's weight near the bottom so it sits on its shadow.

## Format

- One file per icon: `src/illustrations/groups/<slug>.tsx`, with a default
  export named in PascalCase. Copy the shape of `mystery-gift.tsx`.
- A new icon also needs a row in `manifest.ts` and an entry in `index.ts`;
  `index.test.ts` fails until all three agree. Groups store the slug, so never
  rename or delete a slug that is in use (an unknown slug shows the default).
- Root is `<GroupIconFrame {...props}>` from `./_frame`: viewBox `0 0 64 64`,
  ink line 2.5 with round caps and joins, no fill by default.
- Colour only through `c` from `../theme`: `c.line`, `c.wrap`, `c["wrap-2"]`,
  `c.ribbon`, `c["ribbon-2"]`, `c.paper`, `c.kraft`, `c.foil`, `c.shadow`.
  No hex values, no `currentColor`, no gradients, no filters, no opacity
  tricks, no text or letters (the ₱ sign and check marks drawn as paths are
  fine), no raster images.
- `Sparkle` (and `Bow`, `Tag`) from `../_parts` may be used. `Bow` is 150
  units wide at `s={1}`, so scale it down to about `0.14` to `0.2`.

## Drawing rules

- **One subject, one holiday twist.** A thing the group is known by, with one
  Christmas detail (a bow, a hat, a parol, holly, a bell). Two or three shapes
  read at 40px; ten do not.
- Keep the artwork inside x and y 6 to 58 and centre its visual weight on
  (32, 33). Fill most of that area: a small drawing in a big tile looks lost.
- Every filled shape keeps the ink outline. Details inside a shape are at
  least 2.5 units thick or are left out. Gaps between shapes are at least 2.
- Use two or three palette colours per icon, with evergreen (`wrap`) or
  cranberry (`ribbon`) as the main colour. `foil` is for small accents.
  `paper` and `kraft` are the light fills.
- Dark mode: `line` turns pale and `kraft` turns dark brown, so do not put
  `line`-coloured detail on `paper`, and do not rely on `kraft` being light.
  Lines drawn on `paper` use `c["wrap-2"]` or `c["ribbon-2"]`.
- At most one or two foil sparkles, and not on every icon.
- No faces on people. Animals and objects may have simple dot eyes.
- Icons in one set must not repeat each other's subject, and should not all
  wear the same Santa hat.

## Checking your work

```bash
pnpm -s tsx scripts/group-icons-preview.tsx --out <png path> <slug> <slug> ...
```

writes a sheet with every icon at 200, 56 and 40px on the light and dark
tiles. Look at the PNG, fix what does not read, and render again.
