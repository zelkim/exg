import type { ReactNode } from "react";
import { Illustration } from "@/components/illustration";
import { giftTagLayout } from "@/illustrations";

const { text } = giftTagLayout;

/**
 * The recurring gift tag (the illustrator's `gift-tag`), with live text set in
 * its clear area. Size it by width; the tag keeps its 3:2 shape.
 */
export function GiftTag({ children, className = "" }: { children?: ReactNode; className?: string }) {
  return (
    <div className={`relative aspect-[3/2] text-kraft-ink ${className}`}>
      <Illustration name="gift-tag" className="absolute inset-0 size-full" />
      {children ? (
        <div
          className="@container absolute flex flex-col items-start justify-center"
          style={{
            left: `${text.x * 100}%`,
            top: `${text.y * 100}%`,
            width: `${text.width * 100}%`,
            height: `${text.height * 100}%`,
          }}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}

/** "For" and a name, sized so up to 20 characters fit on one line of the tag. */
export function NameOnTag({ name, className = "" }: { name: string; className?: string }) {
  return (
    <>
      <span className="text-footnote font-semibold tracking-[0.18em] text-kraft-ink/80 uppercase">For</span>
      <span
        className={`max-w-full font-display leading-tight [overflow-wrap:anywhere] text-kraft-ink ${className}`}
        style={{ fontSize: `clamp(1.125rem, ${(170 / Math.max(name.length, 4)).toFixed(1)}cqi, 2.75rem)` }}
      >
        {name}
      </span>
    </>
  );
}
