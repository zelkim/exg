import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

/**
 * Elves Online (online communities): a chat bubble with three typing dots,
 * wearing a pointed elf hat with a bell on its tip.
 */
export default function OnlineCommunities(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <path d="M15 27h33a8 8 0 0 1 8 8v9a8 8 0 0 1-8 8H23l-10 6 1.5-6.3A8 8 0 0 1 7 44v-9a8 8 0 0 1 8-8Z" fill={c.wrap} />
      <circle cx="21" cy="40" r="3" fill={c.paper} />
      <circle cx="31.5" cy="40" r="3" fill={c.paper} />
      <circle cx="42" cy="40" r="3" fill={c.paper} />
      <path d="M17 24C24 13 33 6 46 5c6 0 10 3 10 9-3-3-6-4-9-2-4 3-5 7-4 12Z" fill={c.ribbon} />
      <path d="M14 22h33v5l-4.1 4-4.1-4-4.1 4-4.1-4-4.1 4-4.1-4-4.1 4-4.3-4Z" fill={c.paper} />
      <circle cx="56" cy="17.5" r="3.6" fill={c.foil} />
    </GroupIconFrame>
  );
}
