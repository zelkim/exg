import { GiftTag, NameOnTag } from "@/components/gift-tag";
import { Avatar } from "@/components/ui/avatar";
import type { PersonDTO } from "@/features/shared/types";

/** Your recipient on the same gift tag the reveal turned over. */
export function RecipientCard({ recipient }: { recipient: PersonDTO }) {
  return (
    <section aria-labelledby="recipient-heading" className="flex flex-col items-center gap-3">
      <h2 id="recipient-heading" className="sr-only">
        Who you’re giving to
      </h2>
      <div className="relative w-full max-w-[340px]">
        <GiftTag className="w-full">
          <NameOnTag name={recipient.username} />
        </GiftTag>
        <Avatar person={recipient} size="lg" className="absolute -right-1 -bottom-3 ring-4 ring-bg" />
      </div>
      <p className="mt-2 text-center text-subhead text-ink-2">Keep it to yourself. Only you know who you drew.</p>
    </section>
  );
}
