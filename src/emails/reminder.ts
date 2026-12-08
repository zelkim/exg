import { formatDate } from "./invitation";
import { renderEmail } from "./layout";

export function reminderEmail(input: { url: string; groupName: string; eventAt: Date; drawn: boolean; name?: string | null }) {
  return renderEmail({
    subject: `${input.groupName} is almost here`,
    greeting: input.name,
    paragraphs: [
      `${input.groupName} exchanges gifts on ${formatDate(input.eventAt)}.`,
      input.drawn
        ? "Still need a gift? Your recipient’s wishlist is waiting in the app."
        : "Names have not been drawn yet. Some invitations are still waiting for an answer.",
    ],
    action: { label: "Open the group", url: input.url },
  });
}
