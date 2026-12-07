import type { ReactNode } from "react";

/** An iOS-style grouped section: an optional header, rounded surface, inset hairlines between rows. */
export function ListSection({
  title,
  footer,
  aside,
  children,
  id,
}: {
  title?: ReactNode;
  footer?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  id?: string;
}) {
  return (
    <section aria-labelledby={title && id ? id : undefined} className="flex flex-col gap-2">
      {title ? (
        <div className="flex items-end justify-between gap-3 px-1">
          <h2 id={id} className="text-footnote font-semibold tracking-wide text-ink-2 uppercase">
            {title}
          </h2>
          {aside}
        </div>
      ) : null}
      <ul className="overflow-hidden rounded-card bg-surface shadow-[var(--shadow-card)] [&>li+li]:border-t [&>li+li]:border-separator">
        {children}
      </ul>
      {footer ? <div className="px-1 text-footnote text-ink-2">{footer}</div> : null}
    </section>
  );
}

/** A row inside ListSection. Keeps 44px minimum height. */
export function ListRow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <li className={`flex min-h-14 items-center gap-3 px-4 py-2.5 ${className}`}>{children}</li>;
}
