"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { CornerDownLeft, MessagesSquare, Search } from "lucide-react";
import { AGENT_LINKS, CONTROL_CENTER } from "@/lib/nav";
import { cx } from "./ui";

type Entry = { href: string; label: string; group: string };

const ENTRIES: Entry[] = [
  ...CONTROL_CENTER.map((l) => ({ ...l, group: "Control center" })),
  { href: "/ask", label: "Ask the club memory", group: "Ask" },
  ...AGENT_LINKS.map((l) => ({ ...l, group: "Agents" })),
];

/** ⌘K jump-to palette. Anything that isn't a page becomes a question for Ask. */
export function SearchPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [index, setIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("agentos:search", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("agentos:search", onOpen);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setQ("");
      setIndex(0);
      setTimeout(() => inputRef.current?.focus());
    }
  }, [open]);

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const hits = needle ? ENTRIES.filter((e) => e.label.toLowerCase().includes(needle)) : ENTRIES;
    return needle ? [...hits, { href: `/ask?q=${encodeURIComponent(q.trim())}`, label: `Ask “${q.trim()}”`, group: "Ask" }] : hits;
  }, [q]);

  function go(entry: Entry | undefined) {
    if (!entry) return;
    setOpen(false);
    router.push(entry.href);
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-text/15 px-4 pt-[12vh]" onMouseDown={() => setOpen(false)}>
      <div
        role="dialog"
        aria-label="Search"
        onMouseDown={(e) => e.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-line bg-surface shadow-pop"
      >
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search size={17} className="text-faint" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setIndex((i) => Math.min(i + 1, results.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setIndex((i) => Math.max(i - 1, 0));
              } else if (e.key === "Enter") {
                go(results[index]);
              }
            }}
            placeholder="Jump to a page or agent, or ask a question…"
            className="h-12 flex-1 bg-transparent text-[15px] text-text outline-none placeholder:text-faint focus-visible:outline-none"
          />
          <kbd className="rounded-md bg-subtle px-1.5 py-0.5 text-[11px] text-muted">esc</kbd>
        </div>
        <ul className="max-h-80 overflow-y-auto p-1.5">
          {results.map((r, i) => (
            <li key={r.href + r.label}>
              <button
                type="button"
                onMouseEnter={() => setIndex(i)}
                onClick={() => go(r)}
                className={cx(
                  "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-[14px]",
                  i === index ? "bg-subtle text-text" : "text-body",
                )}
              >
                {r.group === "Ask" && <MessagesSquare size={15} className="text-faint" />}
                <span className="flex-1 truncate">{r.label}</span>
                <span className="text-[12px] text-faint">{r.group}</span>
                {i === index && <CornerDownLeft size={13} className="text-faint" />}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
