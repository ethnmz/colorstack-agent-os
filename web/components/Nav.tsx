"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot, CalendarCheck2, Inbox, MessageCircleQuestion } from "lucide-react";
import { cx } from "./ui";

const NAV = [
  { href: "/", label: "This week", icon: CalendarCheck2 },
  { href: "/approvals", label: "Approvals", icon: Inbox },
  { href: "/ask", label: "Ask", icon: MessageCircleQuestion },
  { href: "/agents", label: "Agents", icon: Bot },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function SidebarNav({ pendingCount }: { pendingCount: number }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-0.5">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cx(
              "group flex items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-[14px] transition-colors",
              active ? "bg-surface font-medium text-text shadow-card" : "text-muted hover:bg-line/60 hover:text-text",
            )}
          >
            <Icon size={16} strokeWidth={active ? 2.2 : 1.8} className={active ? "text-accent" : ""} />
            <span className="flex-1">{label}</span>
            {href === "/approvals" && pendingCount > 0 && (
              <span className="rounded-full bg-accent px-1.5 text-[11px] font-semibold leading-[18px] text-on-accent">
                {pendingCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

export function MobileTabBar({ pendingCount }: { pendingCount: number }) {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cx(
              "relative flex flex-col items-center gap-0.5 py-2 text-[11px]",
              active ? "font-medium text-accent" : "text-muted",
            )}
          >
            <Icon size={20} strokeWidth={active ? 2.2 : 1.8} />
            {label}
            {href === "/approvals" && pendingCount > 0 && (
              <span className="absolute left-1/2 top-1 ml-2 rounded-full bg-accent px-1.5 text-[10px] font-semibold leading-4 text-on-accent">
                {pendingCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
