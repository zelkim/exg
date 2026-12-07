"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/icon";
import { spring } from "@/components/motion";

const tabs = [
  { href: "/", label: "Groups", icon: "tab-groups", match: (p: string) => p === "/" || p.startsWith("/groups") },
  { href: "/wishlist", label: "Wishlist", icon: "tab-wishlist", match: (p: string) => p.startsWith("/wishlist") },
  { href: "/profile", label: "Profile", icon: "tab-profile", match: (p: string) => p.startsWith("/profile") },
];

/** Bottom tab bar. Tabs only navigate; the current tab has a filled icon, accent colour and aria-current. */
export function TabBar() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-separator bg-surface/85 backdrop-blur-xl backdrop-saturate-150"
    >
      <ul className="mx-auto flex max-w-[480px] px-[max(8px,var(--safe-left))] pb-[var(--safe-bottom)]">
        {tabs.map((tab) => {
          const active = tab.match(pathname);
          return (
            <li key={tab.href} className="flex-1">
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`relative flex min-h-[var(--tabbar-height)] flex-col items-center justify-center gap-0.5 rounded-2xl text-caption ${
                  active ? "text-accent" : "text-ink-3 hover:text-ink-2"
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="tab-highlight"
                    transition={spring.snappy}
                    className="absolute inset-x-3 inset-y-1.5 -z-10 rounded-2xl bg-accent-tint"
                    aria-hidden
                  />
                ) : null}
                <Icon name={active ? `${tab.icon}-fill` : tab.icon} className="size-[26px]" />
                <span>{tab.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
