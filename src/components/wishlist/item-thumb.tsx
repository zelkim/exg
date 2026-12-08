"use client";

import { useState } from "react";
import { Icon } from "@/components/icon";

/** Square product picture, or a quiet gift glyph when there is none or it fails to load. */
export function ItemThumb({ src, size = "md" }: { src: string | null; size?: "md" | "lg" }) {
  const [failed, setFailed] = useState<string | null>(null);
  const box = size === "lg" ? "size-20" : "size-14";
  if (src && failed !== src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- app-served or remote thumbnails of unknown size
      <img
        src={src}
        alt=""
        loading="lazy"
        // Remote thumbnails come from a third-party image host; it has no need to know which page asked.
        referrerPolicy="no-referrer"
        onError={() => setFailed(src)}
        className={`${box} shrink-0 rounded-xl bg-fill object-cover`}
      />
    );
  }
  return (
    <span aria-hidden className={`${box} inline-flex shrink-0 items-center justify-center rounded-xl bg-fill text-ink-3`}>
      <Icon name="gift" className="size-6" />
    </span>
  );
}
