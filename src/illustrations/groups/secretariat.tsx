import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

/** Santa's Scribes (Secretariat): a green quill writing on a paper scroll closed with a cranberry wax seal. */
export default function Secretariat(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <rect x="11" y="14" width="28" height="40" fill={c.paper} />
      <rect x="8" y="10" width="34" height="7" rx="3.5" fill={c.kraft} />
      <rect x="8" y="50" width="34" height="7" rx="3.5" fill={c.kraft} />
      <path d="M16 25h16M16 32h12M28 40h4" stroke={c["wrap-2"]} />
      <circle cx="19" cy="42" r="5" fill={c.ribbon} />
      <path d="M38 40C42 26 49 14 58 7c0 12-7 25-17 34Z" fill={c.wrap} />
      <path d="M38 40 35 46" />
    </GroupIconFrame>
  );
}
