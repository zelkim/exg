import type { ReactNode } from "react";
import { GroupIcon } from "@/components/groups/group-icon";
import { scaleClasses, type PresentScale } from "@/components/present/scale";
import type { PresentationDTO } from "@/features/presentation/contract";

/** "8 people · one loop": everyone gives once and receives once, in a single circle. */
export function loopLine(memberCount: number) {
  return `${memberCount} ${memberCount === 1 ? "person" : "people"} · one loop`;
}

/**
 * The title card: the group's icon, its name in the display serif, and how
 * many are in the loop. `children` is the call to action: Start on the big
 * screen, a waiting line on phones.
 */
export function TitleScene({
  group,
  scale,
  children,
}: {
  group: PresentationDTO["group"];
  scale: PresentScale;
  children?: ReactNode;
}) {
  const s = scaleClasses[scale];
  return (
    <div className={`flex flex-col items-center text-center ${s.gap}`}>
      <GroupIcon icon={group.icon} sparkles className={s.groupIcon} />
      <div className="flex flex-col items-center gap-[0.4em]">
        <h1 className={`max-w-[18ch] font-display break-words text-ink [text-wrap:balance] ${s.display}`}>
          {group.name}
        </h1>
        <p className={`text-ink-2 ${s.body}`}>{loopLine(group.memberCount)}</p>
      </div>
      {children}
    </div>
  );
}
