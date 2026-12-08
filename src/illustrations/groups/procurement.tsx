import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

/** Santa's Shoppers: a shopping cart carrying two wrapped gifts. */
export default function Procurement(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <rect x="16" y="7" width="19" height="20" rx="2" fill={c.wrap} />
      <path d="M23 7h5v20h-5z" fill={c.ribbon} />
      <rect x="37" y="13" width="15" height="14" rx="2" fill={c.ribbon} />
      <path d="M42 13h5v14h-5z" fill={c.foil} />
      <path d="M6 18h6l3 7" />
      <path d="M13 25h45l-6 17H18Z" fill={c.paper} />
      <path d="M18 42l-2 6h36" />
      <circle cx="21" cy="53" r="4" fill={c.wrap} />
      <circle cx="47" cy="53" r="4" fill={c.wrap} />
    </GroupIconFrame>
  );
}
