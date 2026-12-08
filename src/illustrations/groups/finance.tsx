import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

/** The Aguinaldo Vault (Finance): a cranberry piggy bank with a holly sprig, a gold coin dropping into its slot. */
export default function Finance(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <rect x="15" y="44" width="7" height="11" rx="2" fill={c.ribbon} />
      <rect x="36" y="44" width="7" height="11" rx="2" fill={c.ribbon} />
      <path d="M8 38c-3 0-3-4 0-4" />
      <ellipse cx="30" cy="39" rx="21" ry="14" fill={c.ribbon} />
      <path d="M38 27l4-7 4 9" fill={c.ribbon} />
      <rect x="48" y="34" width="8" height="10" rx="3" fill={c.ribbon} />
      <path d="M25 29h10" />
      <circle cx="44" cy="35" r="0.8" fill={c.line} />
      <circle cx="30" cy="14" r="6" fill={c.foil} />
      <path d="M14 30c-4-1-6-5-5-8 3 0 6 2 7 6ZM16 29c1-4 4-7 8-6 0 3-3 6-8 6Z" fill={c.wrap} />
    </GroupIconFrame>
  );
}
