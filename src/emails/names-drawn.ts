import { renderEmail } from "./layout";

/** After the draw, or after the organizer reshuffles (`reshuffled`). */
export function namesDrawnEmail(input: { url: string; groupName: string; organizer: string; reshuffled?: boolean }) {
  if (input.reshuffled) {
    return renderEmail({
      subject: `New names in ${input.groupName}: the hat got another shake`,
      preheader: "Your old draw no longer counts. Come see who you got now.",
      heading: "The names were redrawn!",
      paragraphs: [
        `${input.organizer} gave the Santa hat another shake, so everyone in ${input.groupName} has someone new.`,
        "Whoever you had before is no longer yours. Open Monitoa to see who you’re giving to now, and keep it under your Santa hat!",
      ],
      action: { label: "See who you got", url: input.url },
    });
  }
  return renderEmail({
    subject: `Names are drawn in ${input.groupName}`,
    preheader: "Come see who you got.",
    heading: "Names are drawn!",
    paragraphs: [
      `${input.organizer} reached into the Santa hat, and everyone in ${input.groupName} has a name now.`,
      "Open Monitoa to see who you’re giving to. Keep it under your Santa hat!",
    ],
    action: { label: "See who you got", url: input.url },
  });
}
