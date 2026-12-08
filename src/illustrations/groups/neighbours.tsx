import { c } from "../theme";
import { GroupIconFrame, type GroupIconProps } from "./_frame";

/**
 * The Karoling Kapitbahay (Neighbours): two small houses side by side with a
 * parol, the Filipino star lantern, hung on a line between their roofs.
 */
export default function Neighbours(props: GroupIconProps) {
  return (
    <GroupIconFrame {...props}>
      <path d="M14.5 20Q32 26 49.5 20" />
      <path d="M7 33h15v21H7z" fill={c.wrap} />
      <path d="M4 35 14.5 20 25 35Z" fill={c.ribbon} />
      <path d="M12 54v-9h5v9" fill={c.paper} />
      <path d="M42 33h15v21H42z" fill={c.ribbon} />
      <path d="M39 35 49.5 20 60 35Z" fill={c.wrap} />
      <path d="M47 54v-9h5v9" fill={c.paper} />
      <path d="M30 41l-1 6M34 41l1 6" />
      <path d="M32 23l3 6.5 7 .8-5.2 4.8 1.4 7-6.2-3.5-6.2 3.5 1.4-7-5.2-4.8 7-.8Z" fill={c.foil} />
    </GroupIconFrame>
  );
}
