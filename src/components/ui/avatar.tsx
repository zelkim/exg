import type { PersonDTO } from "@/features/shared/types";

const sizes = { sm: "size-8 text-caption", md: "size-11 text-subhead", lg: "size-16 text-title", xl: "size-24 text-display" };

/** A round picture, or the person's initial on a quiet fill. Decorative: the name is always shown nearby. */
export function Avatar({
  person,
  size = "md",
  className = "",
}: {
  person: Pick<PersonDTO, "username" | "avatarUrl">;
  size?: keyof typeof sizes;
  className?: string;
}) {
  const base = `inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full ${sizes[size]} ${className}`;
  if (person.avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- app-served images of unknown size
      <img src={person.avatarUrl} alt="" className={`${base} bg-fill object-cover`} />
    );
  }
  return (
    <span aria-hidden className={`${base} bg-accent-tint font-display text-accent`}>
      {person.username.slice(0, 1).toUpperCase()}
    </span>
  );
}

/** Up to five overlapping avatars. Give the count in nearby text. */
export function AvatarStack({ people }: { people: Pick<PersonDTO, "id" | "username" | "avatarUrl">[] }) {
  return (
    <span className="flex -space-x-2" aria-hidden>
      {people.slice(0, 5).map((p) => (
        <Avatar key={p.id} person={p} size="sm" className="ring-2 ring-surface" />
      ))}
    </span>
  );
}
