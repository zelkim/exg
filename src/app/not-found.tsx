import { Illustration } from "@/components/illustration";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 py-16 text-center">
      <Illustration name="empty-groups" className="size-32 text-ink-3" />
      <h1 className="font-display text-title text-ink">There’s nothing at this address</h1>
      <p className="max-w-[34ch] text-body text-ink-2">The link may be mistyped, or the page has moved.</p>
      <ButtonLink href="/" size="lg" className="mt-2">
        Go to your groups
      </ButtonLink>
    </main>
  );
}
