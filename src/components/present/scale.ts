/**
 * Presentation mode renders the same scenes at two scales. "tv" is the
 * organizer's laptop on a monitor or TV, read from across a room: sizes follow
 * the viewport (mostly its height, since screens are landscape) and are
 * clamped so they hold from a laptop panel to 4K. "phone" is a member's phone,
 * 375 to 430px wide, in portrait.
 *
 * Every class here is a literal so Tailwind picks it up.
 */
export type PresentScale = "tv" | "phone";

type ScaleClasses = {
  /** Hero title: the group name, the finale. */
  display: string;
  /** Scene heading: "Migo, you're up". */
  heading: string;
  /** Supporting line under a heading. */
  body: string;
  /** Eyebrows and hints. */
  small: string;
  /** Names under avatars. */
  name: string;
  groupIcon: string;
  /** The giver's or receiver's picture in a pair scene. */
  avatar: string;
  /** The square gift stage. */
  gift: string;
  /** The countdown numbers. */
  countdown: string;
  /** Upper bound for the name on the reveal tag (NameOnTag `max`). */
  tagNameMax: string;
  /** "For" on the reveal tag. */
  tagFor: string;
  /** Gaps between stacked blocks. */
  gap: string;
};

export const scaleClasses: Record<PresentScale, ScaleClasses> = {
  tv: {
    display: "text-[length:clamp(2.5rem,8vh,11rem)] leading-[1.05]",
    heading: "text-[length:clamp(2rem,6.4vh,9rem)] leading-[1.08]",
    body: "text-[length:clamp(1.25rem,3vh,4.25rem)] leading-[1.35]",
    small: "text-[length:clamp(1rem,2.2vh,3rem)] leading-[1.3]",
    name: "text-[length:clamp(1.25rem,3.4vh,4.75rem)] leading-[1.15]",
    groupIcon: "size-[clamp(8rem,28vh,38rem)]",
    avatar: "size-[clamp(6rem,min(22vh,16vw),30rem)]",
    gift: "w-[clamp(14rem,min(46vh,34vw),64rem)]",
    countdown: "text-[length:clamp(8rem,42vh,58rem)] leading-none",
    tagNameMax: "clamp(2.75rem, 7vh, 10rem)",
    tagFor: "text-[length:clamp(0.8125rem,1.7vh,2.25rem)]",
    gap: "gap-[clamp(1rem,3.5vh,5rem)]",
  },
  phone: {
    display: "text-[length:clamp(1.875rem,9vw,2.5rem)] leading-[1.08]",
    heading: "text-[length:clamp(1.625rem,7.5vw,2.125rem)] leading-[1.12]",
    body: "text-body",
    small: "text-subhead",
    name: "text-headline",
    groupIcon: "size-[clamp(7rem,38vw,10rem)]",
    avatar: "size-[clamp(4.5rem,22vw,6rem)]",
    gift: "w-[min(80vw,42dvh,340px)]",
    countdown: "text-[length:clamp(8rem,48vw,12rem)] leading-none",
    tagNameMax: "2.75rem",
    tagFor: "text-footnote",
    gap: "gap-5",
  },
};
