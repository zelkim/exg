import { renderEmail } from "./layout";

export function invitationEmail(input: {
  url: string;
  inviterName: string;
  groupName: string;
  eventAt: Date | null;
  budget: number | null;
}) {
  const details = [
    input.eventAt ? `Gift exchange: ${formatDate(input.eventAt)}.` : null,
    input.budget != null ? `Budget: ₱${input.budget.toLocaleString("en-PH")}.` : null,
  ].filter((line): line is string => line !== null);

  return renderEmail({
    subject: `${input.inviterName} invited you to ${input.groupName}`,
    preheader: `Join ${input.groupName} on Monitoa.`,
    heading: `You're invited to ${input.groupName}`,
    paragraphs: [
      `${input.inviterName} wants you in their Secret Santa group.`,
      ...details,
      "Once everyone has answered, the organizer draws names from the Santa hat and you’ll find out who you got.",
    ],
    action: { label: "See the invitation", url: input.url },
  });
}

export const formatDate = (date: Date) =>
  date.toLocaleDateString("en-PH", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "Asia/Manila" });
