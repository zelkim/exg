import { Icon } from "@/components/icon";

const FEATURES = [
  {
    icon: "person-plus",
    title: "Invite by email",
    body: "Sign in with a magic link or Google. Nobody needs a password.",
  },
  {
    icon: "gift",
    title: "Draw names in one tap",
    body: "When everyone’s in, the organizer draws. Nobody gets themselves, and not even the organizer knows who has who.",
  },
  {
    icon: "eye-off",
    title: "Keep it to yourself",
    body: "Your reveal waits for your tap, and you can turn your tag face down whenever someone’s looking.",
  },
  {
    icon: "search",
    title: "Wishlists from Shopee and Lazada",
    body: "Search real listings with photos and prices, or type in your own ideas. Your Santa sees them in your order.",
  },
  {
    icon: "mail",
    title: "Nudge without giving yourself away",
    body: "If your person’s wishlist is empty, we’ll email them a reminder without saying who asked.",
  },
  {
    icon: "sparkle",
    title: "Reveal it together on the day",
    body: "Put the group on a TV and reveal every pair, one at a time, while everyone follows along on their phones.",
  },
] as const;

/** Below the sign-in form: what the app does, for people arriving for the first time. */
export function FeatureList() {
  return (
    <section aria-labelledby="features-heading" className="flex flex-col gap-2">
      <h2 id="features-heading" className="px-1 text-footnote font-semibold tracking-wide text-ink-2 uppercase">
        What Monitoa does
      </h2>
      <ul className="overflow-hidden rounded-card bg-surface shadow-[var(--shadow-card)] [&>li+li]:border-t [&>li+li]:border-separator">
        {FEATURES.map((feature) => (
          <li key={feature.title} className="flex gap-3.5 px-4 py-3.5">
            <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-accent-tint text-accent">
              <Icon name={feature.icon} className="size-[1.15rem]" />
            </span>
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="text-headline text-ink">{feature.title}</span>
              <span className="text-subhead text-ink-2">{feature.body}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
