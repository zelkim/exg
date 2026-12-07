"use client";

import { AnimatePresence, motion, useDragControls, useReducedMotion, type PanInfo } from "motion/react";
import { useEffect, useId, useRef, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { IconButton } from "@/components/ui/button";
import { fade, spring } from "@/components/motion";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

type SheetProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Optional trailing header action, e.g. a Done/Save button. */
  action?: ReactNode;
  /** Pinned under the scrolling content, e.g. the primary button. */
  footer?: ReactNode;
  /** "large" fills most of the screen (search); "auto" fits the content. */
  size?: "auto" | "large";
  /** Element to focus on open. Defaults to the first field, else the close button. */
  initialFocus?: React.RefObject<HTMLElement | null>;
  children: ReactNode;
};

/**
 * A bottom sheet in the column. Rises on a spring, drags down to dismiss from
 * the grabber/header, closes on Escape or the scrim, traps focus, makes the
 * page behind it inert, and returns focus to whatever opened it.
 */
const noop = () => () => {};

// Sheets can hand over to one another (edit → confirm), so page locking is counted.
let openSheets = 0;
let lockedScrollY = 0;

export function Sheet(props: SheetProps) {
  // Portals need the document, so render nothing during SSR and hydration.
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  if (!hydrated) return null;
  return createPortal(<AnimatePresence>{props.open ? <SheetPanel {...props} /> : null}</AnimatePresence>, document.body);
}

function SheetPanel({ onClose, title, action, footer, size = "auto", initialFocus, children }: SheetProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const drag = useDragControls();
  const reduce = useReducedMotion();
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const root = document.getElementById("app-root");
    if (openSheets === 0) lockedScrollY = window.scrollY;
    openSheets += 1;
    root?.setAttribute("inert", "");
    document.documentElement.style.overflow = "hidden";

    const panel = panelRef.current;
    const first =
      initialFocus?.current ??
      panel?.querySelector<HTMLElement>("[data-autofocus]") ??
      panel?.querySelector<HTMLElement>("input, textarea, select") ??
      panel?.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus({ preventScroll: true });

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab" || !panel) return;
      const items = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (items.length === 0) return;
      const firstItem = items[0];
      const lastItem = items[items.length - 1];
      if (event.shiftKey && document.activeElement === firstItem) {
        event.preventDefault();
        lastItem.focus();
      } else if (!event.shiftKey && document.activeElement === lastItem) {
        event.preventDefault();
        firstItem.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      openSheets -= 1;
      if (openSheets === 0) {
        root?.removeAttribute("inert");
        document.documentElement.style.overflow = "";
        window.scrollTo({ top: lockedScrollY });
      }
      // Hand focus back unless another sheet has already taken it.
      const active = document.activeElement;
      if (!active || active === document.body || panel?.contains(active)) opener?.focus?.({ preventScroll: true });
    };
  }, [initialFocus]);

  function onDragEnd(_: unknown, info: PanInfo) {
    if (info.offset.y > 120 || info.velocity.y > 600) onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <motion.div
        className="absolute inset-0 bg-scrim"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={fade}
        onClick={onClose}
        aria-hidden
      />
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`relative flex w-full max-w-[480px] flex-col rounded-t-sheet bg-surface shadow-[var(--shadow-sheet)] ${
          size === "large" ? "h-[calc(100dvh-var(--safe-top)-16px)]" : "max-h-[calc(100dvh-var(--safe-top)-16px)]"
        }`}
        initial={reduce ? { opacity: 0 } : { y: "100%" }}
        animate={reduce ? { opacity: 1 } : { y: 0 }}
        exit={reduce ? { opacity: 0 } : { y: "100%" }}
        transition={reduce ? fade : spring.sheet}
        drag={reduce ? false : "y"}
        dragListener={false}
        dragControls={drag}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.7 }}
        onDragEnd={onDragEnd}
      >
        <header
          className="shrink-0 touch-none cursor-grab select-none active:cursor-grabbing"
          onPointerDown={(event) => {
            if ((event.target as HTMLElement).closest("button, a")) return;
            drag.start(event);
          }}
        >
          <div className="flex justify-center pt-2" aria-hidden>
            <span className="h-[5px] w-9 rounded-full bg-separator" />
          </div>
          <div className="grid grid-cols-[minmax(44px,1fr)_auto_minmax(44px,1fr)] items-center gap-2 px-2 pt-1 pb-2">
            <IconButton icon="close" label="Close" onClick={onClose} />
            <h2 id={titleId} className="truncate text-center text-headline">
              {title}
            </h2>
            <div className="flex justify-end">{action}</div>
          </div>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5">{children}</div>
        {footer ? (
          <div className="shrink-0 border-t border-separator px-5 pt-3 pb-[max(16px,var(--safe-bottom))]">{footer}</div>
        ) : (
          <div className="h-[var(--safe-bottom)] shrink-0" />
        )}
      </motion.div>
    </div>
  );
}

/**
 * Confirms a destructive action. Feedback stays in the interface: the sheet
 * names what will happen, and the button says it in words.
 */
export function ConfirmSheet({
  open,
  onClose,
  title,
  message,
  confirmLabel,
  pendingLabel,
  onConfirm,
  pending,
  error,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  message: ReactNode;
  confirmLabel: string;
  pendingLabel?: string;
  onConfirm: () => void;
  pending?: boolean;
  error?: string | null;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  return (
    <Sheet open={open} onClose={onClose} title={title} initialFocus={cancelRef}>
      <div className="flex flex-col gap-4 pt-1">
        <div className="text-body text-ink-2">{message}</div>
        {error ? (
          <p role="alert" className="text-subhead text-danger">
            {error}
          </p>
        ) : null}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onConfirm}
            disabled={pending}
            className="pressable min-h-[50px] rounded-control bg-fill px-5 text-headline text-danger disabled:opacity-45"
          >
            {pending && pendingLabel ? pendingLabel : confirmLabel}
          </button>
          <button
            ref={cancelRef}
            type="button"
            onClick={onClose}
            className="pressable min-h-[50px] rounded-control px-5 text-headline text-accent"
          >
            Cancel
          </button>
        </div>
      </div>
    </Sheet>
  );
}
