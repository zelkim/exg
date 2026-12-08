import { renderEmail } from "./layout";

/** After the draw, or after the organizer reshuffles (`reshuffled`). */
export function namesDrawnEmail(input: {
  url: string;
  groupName: string;
  organizer: string;
  reshuffled?: boolean;
  name?: string | null;
}) {
  if (input.reshuffled) {
    return renderEmail({
      subject: `Names were redrawn in ${input.groupName}`,
      greeting: input.name,
      paragraphs: [
        `${input.organizer} gave the Santa hat another shake, so everyone in ${input.groupName} has someone new.`,
        "Whoever you had before is no longer yours. Open Monitoa to see who you’re giving to now, and keep it under your Santa hat.",
      ],
      action: { label: "See who you got", url: input.url },
    });
  }
  return renderEmail({
    subject: `Names are drawn in ${input.groupName}`,
    greeting: input.name,
    paragraphs: [
      `${input.organizer} reached into the Santa hat, and everyone in ${input.groupName} has a name now.`,
      "Open Monitoa to see who you’re giving to. Keep it under your Santa hat.",
    ],
    action: { label: "See who you got", url: input.url },
  });
}
