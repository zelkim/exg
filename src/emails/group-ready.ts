import { renderEmail } from "./layout";

/** To the organizer: everyone has answered, so the draw is theirs to make. */
export function groupReadyHostEmail(input: { url: string; groupName: string; memberCount: number; name?: string | null }) {
  return renderEmail({
    subject: `Everyone’s in for ${input.groupName}. Time to draw names`,
    greeting: input.name,
    paragraphs: [
      `All ${input.memberCount} people in ${input.groupName} are in, and every name is folded up in the Santa hat.`,
      "As the organizer, you get to do the honors. Open the group and press Draw names whenever you’re ready. Everyone finds out who they got the moment you do.",
    ],
    action: { label: "Draw names", url: input.url },
  });
}

/** To everyone else: the group is complete and waiting on the organizer. */
export function groupReadyMemberEmail(input: { url: string; groupName: string; organizer: string; name?: string | null }) {
  return renderEmail({
    subject: `Everyone’s in for ${input.groupName}`,
    greeting: input.name,
    paragraphs: [
      `Everyone has joined ${input.groupName}. Now it’s up to ${input.organizer} to give the Santa hat a shake and draw names.`,
      "We’ll email you the moment it happens. Until then, it’s the perfect time to fill in your wishlist, so whoever gets you isn’t left guessing.",
    ],
    action: { label: "Fill in your wishlist", url: input.url },
  });
}
