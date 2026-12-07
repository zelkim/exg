import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { Icon } from "@/components/icon";

type Variant = "primary" | "secondary" | "plain" | "destructive" | "gift";
type Size = "lg" | "md";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-on-accent hover:brightness-110",
  secondary: "bg-accent-tint text-accent hover:brightness-[.97]",
  plain: "text-accent hover:bg-accent-tint/60",
  destructive: "bg-fill text-danger hover:brightness-[.97]",
  gift: "bg-berry text-on-berry hover:brightness-110",
};

const sizes: Record<Size, string> = {
  lg: "min-h-[50px] px-5 text-headline w-full",
  md: "min-h-11 px-4 text-headline",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", className = "") {
  return [
    "pressable inline-flex items-center justify-center gap-2 rounded-control text-center font-semibold",
    "disabled:opacity-45 aria-disabled:opacity-45",
    variants[variant],
    sizes[size],
    className,
  ].join(" ");
}

type Shared = { variant?: Variant; size?: Size; icon?: string; children: ReactNode };

/** A text button. While `pending`, it shows `pendingLabel` and ignores presses. */
export function Button({
  variant,
  size,
  icon,
  pending,
  pendingLabel,
  className,
  children,
  disabled,
  type = "button",
  ...rest
}: Shared & ComponentProps<"button"> & { pending?: boolean; pendingLabel?: string }) {
  return (
    <button
      type={type}
      className={buttonClass(variant, size, className)}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      {...rest}
    >
      {icon && !pending ? <Icon name={icon} className="size-[1.15em] shrink-0" /> : null}
      {pending && pendingLabel ? pendingLabel : children}
    </button>
  );
}

export function ButtonLink({ variant, size, icon, className, children, ...rest }: Shared & ComponentProps<typeof Link>) {
  return (
    <Link className={buttonClass(variant, size, className)} {...rest}>
      {icon ? <Icon name={icon} className="size-[1.15em] shrink-0" /> : null}
      {children}
    </Link>
  );
}

/** A 44px round control with only an icon. `label` is required: it is the accessible name. */
export function IconButton({
  icon,
  label,
  tone = "neutral",
  className = "",
  type = "button",
  ...rest
}: { icon: string; label: string; tone?: "neutral" | "accent" | "danger" } & Omit<ComponentProps<"button">, "children">) {
  const tones = {
    neutral: "text-ink-2 hover:bg-fill",
    accent: "text-accent hover:bg-accent-tint",
    danger: "text-danger hover:bg-fill",
  };
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`pressable inline-flex size-11 shrink-0 items-center justify-center rounded-full disabled:opacity-45 ${tones[tone]} ${className}`}
      {...rest}
    >
      <Icon name={icon} className="size-[22px]" />
    </button>
  );
}

export function IconLink({
  icon,
  label,
  className = "",
  ...rest
}: { icon: string; label: string } & Omit<ComponentProps<typeof Link>, "children">) {
  return (
    <Link
      aria-label={label}
      title={label}
      className={`pressable inline-flex size-11 shrink-0 items-center justify-center rounded-full text-accent hover:bg-accent-tint ${className}`}
      {...rest}
    >
      <Icon name={icon} className="size-[22px]" />
    </Link>
  );
}
