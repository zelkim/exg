import { formatEventDate } from "@/components/format";
import { Icon } from "@/components/icon";
import { ButtonLink, buttonClass } from "@/components/ui/button";
import type { GroupPresentationDTO } from "@/features/presentation/contract";

/**
 * The organizer's way into presentation mode, under the member list. It opens
 * on the event day; before then it shows when, and with no date it says to
 * set one (with Edit at the top of the page).
 */
export function PresentButton({ groupId, presentation }: { groupId: string; presentation: GroupPresentationDTO }) {
  const { unlocked, unlocksAt, live } = presentation;
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      {unlocked ? (
        <ButtonLink href={`/present/${groupId}`} size="lg" variant="secondary" icon="sparkle">
          {live ? "Back to the big screen" : "Present on a big screen"}
        </ButtonLink>
      ) : (
        <button type="button" disabled className={buttonClass("secondary", "lg")}>
          <Icon name="sparkle" className="size-[1.15em] shrink-0" />
          Present on a big screen
        </button>
      )}
      <p className="max-w-[36ch] text-footnote text-ink-2">
        {unlocked
          ? live
            ? "The show is live. Pick up where you left off."
            : "On a laptop connected to a TV, reveal who gives to whom, one pair at a time. Phones follow along."
          : unlocksAt
            ? `Unlocks on ${formatEventDate(unlocksAt)}, the day of your exchange.`
            : "Set a party date to present. Tap Edit at the top of this page to add it."}
      </p>
    </div>
  );
}

/** For members while the organizer is presenting: a prominent way to follow along. */
export function LiveNowCard({ groupId, organizer }: { groupId: string; organizer: string }) {
  return (
    <section aria-labelledby="live-now-heading" className="flex flex-col gap-3 rounded-card bg-accent-tint p-4">
      <div className="flex gap-3">
        <span className="relative mt-1.5 flex size-3 shrink-0" aria-hidden>
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-berry opacity-60 motion-reduce:animate-none" />
          <span className="relative inline-flex size-3 rounded-full bg-berry" />
        </span>
        <div className="flex flex-col gap-0.5">
          <h2 id="live-now-heading" className="text-headline text-ink">
            Live now
          </h2>
          <p className="text-subhead text-ink-2">
            {organizer} is revealing who gives to whom on the big screen. Follow along on your phone.
          </p>
        </div>
      </div>
      <ButtonLink href={`/live/${groupId}`} className="w-full" icon="sparkle">
        Follow along
      </ButtonLink>
    </section>
  );
}
