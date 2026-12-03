"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Bell, Clock, Inbox, Mail } from "lucide-react";
import { timeAgo } from "@/lib/format";
import type { Alert } from "@/lib/types";
import { cx } from "./ui";

const ICON = { approval: Inbox, nudge: Clock, escalation: AlertTriangle, inbox: Mail };

export function AlertsBell({ alerts, align = "left" }: { alerts: Alert[]; align?: "left" | "right" }) {
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const unread = seen ? 0 : alerts.filter((a) => !a.read).length;

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={`Alerts${unread ? `, ${unread} unread` : ""}`}
        aria-expanded={open}
        onClick={() => {
          setOpen((o) => !o);
          setSeen(true);
        }}
        className="relative flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-line/60 hover:text-text"
      >
        <Bell size={17} />
        {unread > 0 && (
          <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-bad ring-2 ring-subtle" />
        )}
      </button>
      {open && (
        <div
          className={cx(
            "absolute top-10 z-40 w-80 overflow-hidden rounded-xl border border-line bg-surface shadow-pop",
            align === "left" ? "left-0" : "right-0",
          )}
        >
          <div className="border-b border-line px-4 py-2.5 text-[13px] font-semibold">Alerts</div>
          {alerts.length === 0 ? (
            <p className="px-4 py-6 text-center text-muted">You're all caught up.</p>
          ) : (
            <ul className="max-h-96 overflow-y-auto py-1">
              {alerts.map((a) => {
                const Icon = ICON[a.kind];
                return (
                  <li key={a.id}>
                    <Link
                      href={a.href}
                      onClick={() => setOpen(false)}
                      className="flex gap-3 px-4 py-2.5 hover:bg-subtle"
                    >
                      <Icon
                        size={15}
                        className={cx("mt-0.5 shrink-0", a.kind === "escalation" ? "text-bad" : "text-faint")}
                      />
                      <span className="min-w-0 flex-1">
                        <span className={cx("block text-[13.5px]", !a.read && "font-medium")}>{a.text}</span>
                        <span className="text-[12px] text-faint">{timeAgo(a.at)}</span>
                      </span>
                      {!a.read && <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="border-t border-line px-4 py-2 text-[12px] text-faint">
            A digest of these goes to your email every morning.
          </div>
        </div>
      )}
    </div>
  );
}
