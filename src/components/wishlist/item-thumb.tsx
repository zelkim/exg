import { Icon } from "@/components/icon";

/** Square product picture, or a quiet gift glyph when there is none. */
export function ItemThumb({ src, size = "md" }: { src: string | null; size?: "md" | "lg" }) {
  const box = size === "lg" ? "size-20" : "size-14";
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- app-served or remote thumbnails of unknown size
      <img src={src} alt="" loading="lazy" className={`${box} shrink-0 rounded-xl bg-fill object-cover`} />
    );
  }
  return (
    <span aria-hidden className={`${box} inline-flex shrink-0 items-center justify-center rounded-xl bg-fill text-ink-3`}>
      <Icon name="gift" className="size-6" />
    </span>
  );
}
