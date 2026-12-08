import { renderEmail } from "./layout";

export function namesDrawnEmail(input: { url: string; groupName: string }) {
  return renderEmail({
    subject: `Names are drawn in ${input.groupName}`,
    preheader: "Come see who you got.",
    heading: "Names are drawn!",
    paragraphs: [`Everyone in ${input.groupName} has a Secret Santa now.`, "Open Monitoa to find out who you are giving a gift to. Keep it a secret!"],
    action: { label: "See who you got", url: input.url },
  });
}
