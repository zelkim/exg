import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

/**
 * The Noche Buena Clan (Family and relatives): the Noche Buena spread, a
 * glazed Christmas ham (hamon) on an evergreen platter beside a red ball of
 * queso de bola.
 */
export default function FamilyAndRelatives(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <circle cx="45" cy="31" r="13" fill={c.ribbon} />
      <path d="M6 45h52c0 6-7 9-26 9S6 51 6 45Z" fill={c.wrap} />
      <path d="M17 18l-6-6" strokeWidth={7} />
      <path d="M17 18l-6-6" strokeWidth={2.5} stroke={c.paper} />
      <path d="M14 25c3-5 9-6 15-4 9 3 16 9 16 16 0 5-4 8-11 8H16c-5 0-8-3-8-8 0-5 3-9 6-12Z" fill={c.kraft} />
      <path d="M19 30l9 9M27 26l9 9" stroke={c["ribbon-2"]} strokeWidth={3} />
    </GroupIconFrame>
  );
}
