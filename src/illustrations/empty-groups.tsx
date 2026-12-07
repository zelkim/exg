import { IlloFrame, type IllustrationProps } from "./_frame";
import { Sparkle, Tag } from "./_parts";

/** An unaddressed gift tag on a loop of string, waiting for a name. */
export function EmptyGroups(props: IllustrationProps) {
  return (
    <IlloFrame viewBox="0 0 240 240" {...props}>
      {/* the loop goes behind the tag and comes back through the hole */}
      <path d="M68 112C46 92 30 58 44 40c14-18 44-6 42 24-1 18-8 34-16 46" strokeWidth="2.5" />
      <Tag x={66} y={114} w={152} h={92} angle={16}>
        <path d="M-3 4c-6 8-14 12-22 10" strokeWidth="2.5" />
      </Tag>
      <Sparkle x={196} y={56} r={8} />
      <Sparkle x={214} y={80} r={4} />
    </IlloFrame>
  );
}
