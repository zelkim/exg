import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

/** Sleigh the Quota: a cranberry sleigh under a rising evergreen chart arrow. */
export default function Sales(props: GroupIconProps) {
  const chart = "M8 23l12-8 8 5 18-11";
  return (
    <GroupIconFrame {...props}>
      <path d={chart} strokeWidth={8.5} />
      <path d={chart} stroke={c.wrap} strokeWidth={3.5} />
      <path d="M56 6 42 7l9 11Z" fill={c.wrap} />
      <path d="M8 31c0-4 7-4 7 0v8h19c3 0 5-6 10-6 4 0 5 5 2 9-3 5-8 8-15 8H12c-3 0-4-2-4-4Z" fill={c.ribbon} />
      <path d="M15 50v6M36 50v6M7 56h36c5 0 8-3 8-7" />
    </GroupIconFrame>
  );
}
