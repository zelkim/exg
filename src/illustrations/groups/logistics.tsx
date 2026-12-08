import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

/** Sleigh Dispatch (Logistics): a kraft parcel with a green band riding in a cranberry sleigh. */
export default function Logistics(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <rect x="15" y="12" width="24" height="22" rx="2" fill={c.kraft} />
      <path d="M27 12v22" stroke={c.wrap} strokeWidth={5} />
      <rect x="15" y="12" width="24" height="22" rx="2" />
      <path d="M18 46v8M40 46v8" />
      <path d="M8 54h38c8 0 11-4 9-9" />
      <path d="M8 31h36c5 0 7-7 13-7 0 13-6 22-17 22H15c-4 0-7-3-7-7Z" fill={c.ribbon} />
    </GroupIconFrame>
  );
}
