import { Bow } from "../_parts";
import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

const HAND =
  "M8 58 10 47c0-5 2-8 6-9V29c0-3.5 5-3.5 5 0v9h11c0 6-3 10-8 12l-2 8Z";

/**
 * Socio-Civic / Outreach, "Pamaskong Handog": two open hands holding up a
 * wrapped gift with a cranberry bow.
 */
export default function SocioCivicOutreach(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <rect x="20" y="18" width="24" height="20" rx="2.5" fill={c.wrap} />
      <path d="M29 18h6v20h-6z" fill={c.ribbon} />
      <Bow x={32} y={17} s={0.17} line={2.5} />
      <path d={HAND} fill={c.kraft} />
      <path d={HAND} fill={c.kraft} transform="matrix(-1 0 0 1 64 0)" />
    </GroupIconFrame>
  );
}
