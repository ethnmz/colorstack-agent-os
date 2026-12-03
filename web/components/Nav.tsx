"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  Bot,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Inbox,
  LayoutGrid,
  ListTree,
  MessagesSquare,
  Search,
} from "lucide-react";
import { AGENT_LINKS, CONTROL_CENTER, crumbsFor, isActive, type NavLeaf } from "@/lib/nav";
import { cx } from "./ui";

/** Opens the ⌘K palette. The palette listens for this event. */
export function openSearch() {
  window.dispatchEvent(new Event("agentos:search"));
}

function TopItem({
  icon,
  label,
  href,
  onClick,
  trailing,
}: {
  icon: ReactNode;
  label: string;
  href?: string;
  onClick?: () => void;
  trailing?: ReactNode;
}) {
  const pathname = usePathname();
  const active = href ? isActive(pathname, href) : false;
  const cls = cx(
    "flex h-10 w-full items-center gap-3 rounded-[10px] px-2.5 text-left text-[15px] transition-colors",
    active ? "bg-glass-active font-medium text-text shadow-card" : "text-muted hover:bg-glass-active/60 hover:text-text",
  );
  const body = (
    <>
      <span className="flex w-[18px] justify-center text-muted">{icon}</span>
      <span className="flex-1">{label}</span>
      {trailing}
    </>
  );
  return href ? (
    <Link href={href} className={cls}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {body}
    </button>
  );
}

function Group({
  icon,
  label,
  links,
  badges,
  defaultOpen,
}: {
  icon: ReactNode;
  label: string;
  links: NavLeaf[];
  badges?: Record<string, number>;
  defaultOpen: boolean;
}) {
  const pathname = usePathname();
  const containsActive = links.some((l) => isActive(pathname, l.href));
  const [open, setOpen] = useState(defaultOpen || containsActive);
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={cx(
          "flex h-10 w-full items-center gap-3 rounded-[10px] px-2.5 text-left text-[15px] transition-colors hover:bg-glass-active/60",
          open || containsActive ? "font-medium text-text" : "text-muted hover:text-text",
        )}
      >
        <span className={cx("flex w-[18px] justify-center", open || containsActive ? "text-text" : "text-muted")}>
          {icon}
        </span>
        <span className="flex-1">{label}</span>
        {open ? <ChevronDown size={16} className="text-muted" /> : <ChevronLeft size={16} className="text-muted" />}
      </button>
      {open && (
        <div className="mb-1 mt-0.5 flex flex-col gap-0.5 pl-[30px]">
          {links.map((l) => {
            const active = isActive(pathname, l.href);
            const badge = badges?.[l.href];
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "flex h-10 items-center rounded-[10px] px-3 text-[15px] transition-colors",
                  active
                    ? "bg-glass-active font-medium text-text shadow-card"
                    : "text-muted hover:bg-glass-active/60 hover:text-text",
                )}
              >
                <span className="flex-1 truncate">{l.label}</span>
                {!!badge && (
                  <span className="rounded-full bg-bad-soft px-1.5 text-[11.5px] font-semibold leading-[18px] text-bad">
                    {badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function SidebarNav({ pendingCount }: { pendingCount: number }) {
  return (
    <nav className="flex flex-col gap-0.5">
      <TopItem
        icon={<Search size={17} />}
        label="Search"
        onClick={openSearch}
        trailing={
          <kbd className="mr-auto rounded-md bg-subtle/80 px-1.5 py-0.5 font-sans text-[11.5px] text-muted">⌘K</kbd>
        }
      />
      <TopItem icon={<MessagesSquare size={17} />} label="Ask" href="/ask" />

      <div className="mb-1.5 mt-6 px-2.5 text-[13px] text-muted">Work zone</div>
      <Group
        icon={<LayoutGrid size={16} fill="currentColor" strokeWidth={0} />}
        label="Control center"
        links={CONTROL_CENTER}
        badges={{ "/approvals": pendingCount }}
        defaultOpen
      />
      <Group icon={<ListTree size={17} />} label="Agents" links={AGENT_LINKS} defaultOpen={false} />
    </nav>
  );
}

export function Breadcrumbs() {
  const crumbs = crumbsFor(usePathname());
  return (
    <ol className="flex min-w-0 items-center gap-2 text-[15px] text-muted">
      {crumbs.map((c, i) => (
        <li key={i} className="flex min-w-0 items-center gap-2">
          {i > 0 && <ChevronRight size={15} className="shrink-0 text-faint" />}
          <span className={cx("truncate", i === crumbs.length - 1 && "text-body")}>{c}</span>
        </li>
      ))}
    </ol>
  );
}

const TABS = [
  { href: "/", label: "Overview", icon: LayoutGrid, match: (p: string) => p === "/" || p === "/week" || p === "/activity" },
  { href: "/approvals", label: "Approvals", icon: Inbox, match: (p: string) => p === "/approvals" },
  { href: "/ask", label: "Ask", icon: MessagesSquare, match: (p: string) => p === "/ask" },
  { href: "/agents", label: "Agents", icon: Bot, match: (p: string) => p.startsWith("/agents") },
];

export function MobileTabBar({ pendingCount }: { pendingCount: number }) {
  const pathname = usePathname();
  return (
    <nav className="glass-bar fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line pb-[env(safe-area-inset-bottom)] md:hidden">
      {TABS.map(({ href, label, icon: Icon, match }) => {
        const active = match(pathname);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cx(
              "relative flex flex-col items-center gap-0.5 py-2 text-[11px]",
              active ? "font-medium text-text" : "text-muted",
            )}
          >
            <Icon size={20} strokeWidth={active ? 2.2 : 1.8} />
            {label}
            {href === "/approvals" && pendingCount > 0 && (
              <span className="absolute left-1/2 top-1 ml-2 rounded-full bg-bad px-1.5 text-[10px] font-semibold leading-4 text-white">
                {pendingCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
