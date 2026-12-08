"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/icon";
import { fade, spring } from "@/components/motion";
import { buttonClass } from "@/components/ui/button";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export type LightboxFact = { label: string; value: ReactNode };

export type LightboxContent = {
  title: string;
  image: string | null;
  /** Shown large, e.g. "₱1,299.00". Null reads as "No price listed". */
  price: string | null;
  /** A short line under the price, e.g. that search prices are a guide. */
  priceHint?: string;
  facts: LightboxFact[];
  /** A longer block of text with its own heading, e.g. the listing's snippet or a note. */
  passage?: { label: string; text: string };
  link?: { url: string; label: string };
};

type LightboxProps = {
  content: LightboxContent | null;
  onClose: () => void;
  /** The primary action under the details, e.g. "Add to wishlist" or "Edit". */
  action?: ReactNode;
};

const noop = () => () => {};

/**
 * A wishlist item, full screen: the picture on a dark stage, and its details
 * in a panel beside it (below it on a phone), with the store link and an
 * optional action. Closes on the X, Escape, or a tap on the stage.
 *
 * It can open on top of a sheet, so it takes keyboard events in the capture
 * phase (Escape closes this, not the sheet) and makes everything else inert.
 */
export function ItemLightbox(props: LightboxProps) {
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  if (!hydrated) return null;
  return createPortal(
    <AnimatePresence>{props.content ? <LightboxPanel {...props} content={props.content} /> : null}</AnimatePresence>,
    document.body,
  );
}

function LightboxPanel({ content, onClose, action }: LightboxProps & { content: LightboxContent }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const reduce = useReducedMotion();
  const [failed, setFailed] = useState<string | null>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const root = rootRef.current;
    const opener = document.activeElement as HTMLElement | null;
    // Everything else on the page, sheets included, goes inert while this is up.
    const host = root?.parentElement;
    const silenced = [...document.body.children].filter(
      (el): el is HTMLElement => el instanceof HTMLElement && el !== host && !el.contains(root) && !el.hasAttribute("inert"),
    );
    silenced.forEach((el) => el.setAttribute("inert", ""));
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.stopPropagation();
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab" || !root) return;
      event.stopPropagation();
      const items = [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      silenced.forEach((el) => el.removeAttribute("inert"));
      document.documentElement.style.overflow = overflow;
      opener?.focus?.({ preventScroll: true });
    };
  }, []);

  const image = content.image && failed !== content.image ? content.image : null;

  return (
    <motion.div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={fade}
      // React events bubble through portals; keep taps in here from reaching whatever opened it.
      onClick={(event) => event.stopPropagation()}
      className="fixed inset-0 z-[60] flex flex-col bg-[rgb(8_10_9/.9)] backdrop-blur-xl md:flex-row"
    >
      <div
        className="relative flex min-h-[32dvh] flex-1 items-center justify-center px-5 pt-[calc(var(--safe-top)+60px)] pb-5 md:p-12"
        onClick={onClose}
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="pressable absolute top-[calc(var(--safe-top)+8px)] right-[max(12px,var(--safe-right))] inline-flex size-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
        >
          <Icon name="close" className="size-5" />
        </button>
        <motion.div
          initial={reduce ? false : { scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={spring.snappy}
          className="flex size-full items-center justify-center"
        >
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element -- app-served or remote pictures of unknown size
            <img
              src={image}
              alt={content.title}
              referrerPolicy="no-referrer"
              onError={() => setFailed(image)}
              onClick={(event) => event.stopPropagation()}
              className="max-h-full max-w-full rounded-xl bg-white object-contain shadow-[0_24px_60px_rgb(0_0_0/.45)]"
            />
          ) : (
            <span className="inline-flex size-40 items-center justify-center rounded-card bg-white/10 text-white/60">
              <Icon name="gift" className="size-14" />
              <span className="sr-only">No picture</span>
            </span>
          )}
        </motion.div>
      </div>

      <motion.aside
        initial={reduce ? false : { y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={spring.snappy}
        className="flex max-h-[62dvh] shrink-0 flex-col overflow-y-auto rounded-t-sheet bg-surface px-5 pt-5 pb-[calc(var(--safe-bottom)+20px)] shadow-[var(--shadow-sheet)] md:m-4 md:max-h-[calc(100dvh-32px)] md:w-[380px] md:self-center md:rounded-card md:pb-5"
      >
        <div className="flex flex-col gap-1">
          <h2 id={titleId} className="text-headline break-words text-ink">
            {content.title}
          </h2>
          <p className={content.price ? "font-display text-title text-ink" : "text-subhead text-ink-2"}>
            {content.price ?? "No price listed"}
          </p>
          {content.priceHint ? <p className="text-footnote text-ink-2">{content.priceHint}</p> : null}
        </div>

        {content.facts.length > 0 ? (
          <dl className="mt-4 flex flex-col border-y border-separator [&>div+div]:border-t [&>div+div]:border-separator">
            {content.facts.map((fact) => (
              <div key={fact.label} className="flex items-baseline justify-between gap-4 py-2.5">
                <dt className="shrink-0 text-subhead text-ink-2">{fact.label}</dt>
                <dd className="min-w-0 text-right text-subhead break-words text-ink">{fact.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}

        {content.passage ? (
          <section className="mt-4 flex flex-col gap-1">
            <h3 className="text-footnote font-semibold tracking-wide text-ink-2 uppercase">{content.passage.label}</h3>
            <p className="text-subhead whitespace-pre-line text-ink">{content.passage.text}</p>
          </section>
        ) : null}

        {action || content.link ? (
          <div className="mt-5 flex flex-col gap-2">
            {action}
            {content.link ? (
              <a
                href={content.link.url}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClass(action ? "secondary" : "primary", "lg")}
              >
                {content.link.label}
                <Icon name="arrow-up-right" className="size-[1.15em] shrink-0" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            ) : null}
          </div>
        ) : null}
      </motion.aside>
    </motion.div>
  );
}
