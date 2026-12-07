import { Illustration } from "@/components/illustration";
import { ButtonLink } from "@/components/ui/button";

export default function GroupNotFound() {
  return (
    <div className="flex flex-col items-center gap-4 pt-[calc(var(--safe-top)+64px)] text-center">
      <Illustration name="empty-groups" className="size-32 text-ink-3" />
      <h1 className="font-display text-title text-ink">We couldn’t find that group</h1>
      <p className="max-w-[34ch] text-body text-ink-2">
        It may have been deleted, or you’re not a member. If someone invited you, open the link in their email.
      </p>
      <ButtonLink href="/" size="lg" className="mt-2">
        Back to your groups
      </ButtonLink>
    </div>
  );
}
