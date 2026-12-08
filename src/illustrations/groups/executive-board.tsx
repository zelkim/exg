import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

/** The Star Council (Executive Board): a cranberry tree-topper star wearing a small gold crown. */
export default function ExecutiveBoard(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <path
        d="M32 20 37 32.1 50.1 33.1 40.1 41.6 43.2 54.4 32 47.5 20.8 54.4 23.9 41.6 13.9 33.1 27 32.1Z"
        fill={c.ribbon}
      />
      <path d="M23 24 21 11l6 5 5-8 5 8 6-5-2 13Z" fill={c.foil} />
    </GroupIconFrame>
  );
}
