import { renderEmail } from "./layout";

/**
 * To someone whose wishlist is empty, sent when the person who drew them asks.
 * Anonymous by design: it never names the giver, so it reads the same whoever sent it.
 */
export function wishlistNudgeEmail(input: { url: string; groupName: string }) {
  return renderEmail({
    subject: `Your Secret Santa in ${input.groupName} needs a hint`,
    preheader: "Someone drew your name, and your wishlist is still empty.",
    heading: "Your Secret Santa needs a hint",
    paragraphs: [
      `Someone in ${input.groupName} drew your name, and they asked us to nudge you: your wishlist is still empty.`,
      "Add a few things you’d love. You can search Shopee and Lazada right in the app, or type in your own ideas. Your Santa sees them as soon as you add them.",
      "We won’t tell you who sent this, and they won’t see anything else about you.",
    ],
    action: { label: "Add to your wishlist", url: input.url },
  });
}
