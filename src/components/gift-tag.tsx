import type { ReactNode } from "react";
import { Illustration } from "@/components/illustration";
import { giftTagFacesLayout, giftTagLayout } from "@/illustrations";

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

type Box = { x: number; y: number; width: number; height: number };

function TextBox({ box, className = "", children }: { box: Box; className?: string; children: ReactNode }) {
  return (
    <div
      className={`@container absolute flex flex-col justify-center ${className}`}
      style={{
        left: `${box.x * 100}%`,
        top: `${box.y * 100}%`,
        width: `${box.width * 100}%`,
        height: `${box.height * 100}%`,
      }}
    >
      {children}
    </div>
  );
}

/**
 * The dressed front of the big tag: stitched panel, holly, foil stars, with
 * live text in the panel. Same 3:2 shape as GiftTag.
 */
export function GiftTagFront({ children, className = "" }: { children?: ReactNode; className?: string }) {
  return (
    <div className={`relative aspect-[3/2] text-kraft-ink ${className}`}>
      <Illustration name="gift-tag-front" className="absolute inset-0 size-full" />
      {children ? (
        <TextBox box={giftTagFacesLayout.front} className="items-start">
          {children}
        </TextBox>
      ) : null}
    </div>
  );
}

/**
 * The back of the tag, turned over (hole on the right) and printed like
 * wrapping paper, with a wax seal and live text on a plain band under it.
 */
export function GiftTagBack({ children, className = "" }: { children?: ReactNode; className?: string }) {
  return (
    <div className={`relative aspect-[3/2] text-[var(--ill-paper)] ${className}`}>
      <Illustration name="gift-tag-back" className="absolute inset-0 size-full" />
      {children ? (
        <TextBox box={giftTagFacesLayout.back} className="items-center text-center">
          {children}
        </TextBox>
      ) : null}
    </div>
  );
}
