import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

const ANTLERS = "M21 22c-4-5-6-10-5-15M17 13l-6-3M19 18l-7 1M43 22c4-5 6-10 5-15M47 13l6-3M45 18l7 1";

/**
 * The Reunion Reindeer (Batchmates and alumni): a graduation cap
 * (mortarboard) wearing reindeer antlers, its tassel ending in a small bell.
 */
export default function BatchmatesAndAlumni(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <path d={ANTLERS} strokeWidth={7} />
      <path d={ANTLERS} strokeWidth={2.5} stroke={c.kraft} />
      <path d="M16 32v10c0 4 7 7 16 7s16-3 16-7V32" fill={c["wrap-2"]} />
      <path d="M32 18 58 29 32 40 6 29Z" fill={c.wrap} />
      <path d="M32 29h19v12" />
      <path d="M45 52c0-7 2.5-10 6-10s6 3 6 10Z" fill={c.foil} />
      <circle cx="32" cy="29" r="2.5" fill={c.line} stroke="none" />
    </GroupIconFrame>
  );
}
