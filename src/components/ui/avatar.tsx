import type { PersonDTO } from "@/features/shared/types";

const sizes = { sm: "size-8 text-caption", md: "size-11 text-subhead", lg: "size-16 text-title", xl: "size-24 text-display" };

/**
 * A round picture, or the person's initial on a quiet fill. Decorative: the name is always shown nearby.
 *
 * `size="fluid"` sets no size: give one with className (e.g. a viewport clamp
 * for a big screen) and the initial scales with the circle.
 */
export function Avatar({
  person,
  size = "md",
  className = "",
}: {
  person: Pick<PersonDTO, "username" | "avatarUrl">;
  size?: keyof typeof sizes | "fluid";
  className?: string;
}) {
  const fluid = size === "fluid";
  const base = `inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full ${fluid ? "@container" : sizes[size]} ${className}`;
  if (person.avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- app-served images of unknown size
      <img src={person.avatarUrl} alt="" className={`${base} bg-fill object-cover`} />
    );
  }
  const initial = person.username.slice(0, 1).toUpperCase();
  return (
    <span aria-hidden className={`${base} bg-accent-tint font-display text-accent`}>
      {fluid ? <span className="text-[length:46cqi] leading-none">{initial}</span> : initial}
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
