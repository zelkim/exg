import type { ReactNode } from "react";
import { GiftTagBack, GiftTagFront } from "@/components/gift-tag";
import { Illustration } from "@/components/illustration";

type Step = { title: string; body: string; art: ReactNode };

const STEPS: Step[] = [
  {
    title: "Start a group",
    body: "Name it, set a date and a budget, and invite everyone by email. A magic link or Google gets them in. Nobody needs a password.",
    art: <Illustration name="invite" className="aspect-square w-full -rotate-6" />,
  },
  {
    title: "Watch the tags fill up",
    body: "Each person who joins checks off a tag, so you can see who still hasn’t answered.",
    art: <Illustration name="waiting" className="aspect-[4/3] w-full rotate-3" />,
  },
  {
    title: "Draw names in one tap",
    body: "Nobody gets themselves, and not even the organizer knows who has who.",
    art: <Illustration name="reveal-gift" className="aspect-square w-full -rotate-3" />,
  },
  {
    title: "Unwrap your person",
    body: "Your gift waits for your tap. Afterwards, flip the tag face down whenever someone’s looking.",
    art: (
      <div className="relative aspect-[5/4] w-full">
        <GiftTagFront className="absolute top-0 left-0 w-[86%] rotate-[8deg]">
          <SmallName name="Bea" />
        </GiftTagFront>
        <GiftTagBack className="absolute right-0 bottom-0 w-[80%] -rotate-[7deg] drop-shadow-md" />
      </div>
    ),
  },
  {
    title: "Wishlists from Shopee and Lazada",
    body: "Search real listings with photos and prices, or type your own ideas. If your person’s list is empty, nudge them by email without saying who asked.",
    art: <Illustration name="empty-wishlist" className="aspect-square w-full rotate-[5deg]" />,
  },
  {
    title: "Reveal it together",
    body: "On the day, put the group on a TV and reveal every pair, one at a time, while everyone follows along on their phones.",
    art: <PartyScreen />,
  },
];

/** "For" and a name, scaled to a small tag's text box rather than the 18px floor of NameOnTag. */
function SmallName({ name }: { name: string }) {
  return (
    <>
      <span className="text-[13cqi] leading-none font-semibold tracking-[0.18em] text-kraft-ink/80 uppercase">For</span>
      <span className="font-display text-[30cqi] leading-tight whitespace-nowrap text-kraft-ink">{name}</span>
    </>
  );
}

/** A little TV on a stand, mid-reveal, drawn in the illustration palette. */
function PartyScreen() {
  return (
    <div className="flex rotate-[4deg] flex-col items-center">
      <div className="grid aspect-[16/10] w-full place-items-center rounded-[10px] border-2 border-[var(--ill-line)] bg-[var(--ill-paper)] shadow-[0_6px_0_var(--ill-shadow)]">
        <GiftTagFront className="w-[68%] -rotate-[5deg]">
          <SmallName name="Migo" />
        </GiftTagFront>
      </div>
      <div className="h-2.5 w-[10%] bg-[var(--ill-line)]" />
      <div className="h-[3px] w-[38%] rounded-full bg-[var(--ill-line)]" />
    </div>
  );
}

/**
 * A loose dashed string from the art of one step to the art of the next,
 * which sits on the other side.
 */
function Ribbon({ toRight }: { toRight: boolean }) {
  return (
    <svg
      viewBox="0 0 300 48"
      preserveAspectRatio="none"
      className={`h-12 w-full ${toRight ? "" : "-scale-x-100"}`}
      aria-hidden
    >
      <path
        d="M66 0 C 66 34, 234 14, 234 48"
        fill="none"
        stroke="var(--ill-ribbon)"
        strokeWidth="2"
        strokeDasharray="1 8"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** Below the sign-in form: the whole exchange, start to finish, for first-time visitors. */
export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-heading"
      className="flex scroll-mt-[calc(var(--safe-top)+24px)] flex-col gap-6"
    >
      <div className="flex flex-col gap-1 px-1">
        <p className="text-footnote font-semibold tracking-wide text-berry uppercase">How it works</p>
        <h2 id="how-heading" className="font-display text-title text-ink">
          No pen, no papel, no bowl.
        </h2>
      </div>
      <ol className="flex flex-col">
        {STEPS.map((step, i) => {
          const artLeft = i % 2 === 0;
          return (
            <li key={step.title} className="flex flex-col">
              {i > 0 ? <Ribbon toRight={artLeft === false} /> : null}
              <div className={`flex items-center gap-5 ${artLeft ? "" : "flex-row-reverse"}`}>
                <div className="w-[40%] shrink-0 px-1 text-ink-3">{step.art}</div>
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="text-caption font-semibold tracking-[0.14em] text-ink-2 uppercase">
                    Step {i + 1}
                  </span>
                  <h3 className="font-display text-headline text-ink">{step.title}</h3>
                  <p className="text-subhead text-ink-2">{step.body}</p>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
