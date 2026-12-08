import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

/** 13th Month Heroes: a stack of gold coins tied with a cranberry ribbon bow, and a big ₱ coin in front. */
export default function FinanceAndAccounting(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <rect x="6" y="45" width="30" height="10" rx="5" fill={c.foil} />
      <rect x="9" y="35" width="30" height="10" rx="5" fill={c.foil} />
      <rect x="6" y="25" width="30" height="10" rx="5" fill={c.foil} />
      <path d="M18 25h6v30h-6z" fill={c.ribbon} />
      <path d="M21 25C17 15 7 13 7 18c0 5 8 7 14 7ZM21 25c4-10 14-12 14-7 0 5-8 7-14 7Z" fill={c.ribbon} />
      <circle cx="43" cy="40" r="15" fill={c.wrap} />
      <g stroke={c.paper} strokeWidth={3.5}>
        <path d="M40 49V31h4.5a5 5 0 0 1 0 10H40" />
        <path d="M35.5 36h15" />
      </g>
    </GroupIconFrame>
  );
}
