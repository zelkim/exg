import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/icon";

/**
 * Screen header: an optional back link, a large serif title (the screen's h1),
 * an optional trailing action, an optional picture before the title, and an
 * optional line of context under the title.
 */
export function PageHeader({
  title,
  back,
  action,
  eyebrow,
  leading,
  align = "start",
  children,
}: {
  title: string;
  /** Shown above the title, e.g. a group's icon. */
  leading?: ReactNode;
  /** "center" centres the picture, eyebrow, title and children under the back row. */
  align?: "start" | "center";
  back?: { href: string; label: string };
  action?: ReactNode;
  eyebrow?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-1 pt-[calc(var(--safe-top)+12px)] pb-2">
      <div className="flex min-h-11 items-center justify-between gap-2">
        {back ? (
          <Link
            href={back.href}
            className="pressable -ml-2 inline-flex min-h-11 items-center gap-0.5 rounded-control pr-3 pl-1 text-body text-accent hover:bg-accent-tint/60"
          >
            <Icon name="chevron-left" className="size-[22px]" />
            {back.label}
          </Link>
        ) : (
          <span />
        )}
        {action ? <div className="-mr-2 flex items-center gap-1">{action}</div> : null}
      </div>
      <div className={`flex flex-col gap-1 ${align === "center" ? "items-center text-center" : ""}`}>
        {leading ? <div className="mb-3">{leading}</div> : null}
        {eyebrow ? <p className="text-subhead text-ink-2">{eyebrow}</p> : null}
        <h1 className="font-display text-display break-words text-ink [text-wrap:balance]">{title}</h1>
        {children}
      </div>
    </header>
  );
}
