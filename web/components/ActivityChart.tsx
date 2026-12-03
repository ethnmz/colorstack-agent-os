"use client";

import { useMemo, useState } from "react";
import type { DailyActivity } from "@/lib/types";
import { cx } from "./ui";

const RANGES = [
  { key: "7D", days: 7 },
  { key: "1M", days: 30 },
  { key: "3M", days: 90 },
] as const;

const SERIES = [
  { key: "rejected", label: "Rejected", color: "bg-series-3" },
  { key: "waiting", label: "Waiting approval", color: "bg-series-2" },
  { key: "shipped", label: "Shipped", color: "bg-series-1" },
] as const;

/** Top of the y-axis: three even steps of a round size (e.g. 12 = 3 × 4). */
function niceMax(n: number) {
  for (const step of [1, 2, 4, 5, 10, 20, 25, 50, 100]) if (step * 3 >= n) return step * 3;
  return Math.ceil(n / 300) * 300;
}

const monthFmt = new Intl.DateTimeFormat("en-US", { month: "long", timeZone: "UTC" });
const dayFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export function ActivityChart({ data, height = 300 }: { data: DailyActivity[]; height?: number }) {
  const [range, setRange] = useState<(typeof RANGES)[number]["key"]>("1M");
  const [hover, setHover] = useState<number | null>(null);
  const days = RANGES.find((r) => r.key === range)!.days;
  const rows = useMemo(() => data.slice(-days), [data, days]);

  const totals = rows.reduce(
    (t, r) => ({ shipped: t.shipped + r.shipped, waiting: t.waiting + r.waiting, rejected: t.rejected + r.rejected }),
    { shipped: 0, waiting: 0, rejected: 0 },
  );
  const max = niceMax(Math.max(...rows.map((r) => r.shipped + r.waiting + r.rejected), 1));
  const ticks = [max, (max * 2) / 3, max / 3, 0];

  // Label the first day of each month, plus every 10th day when looking at a month or less.
  const label = (r: DailyActivity, i: number) => {
    const d = new Date(`${r.date}T00:00:00Z`);
    const dom = d.getUTCDate();
    if (i === 0 || dom === 1) return monthFmt.format(d);
    // Skip a day label that would crowd the next month's name.
    const daysInMonth = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
    if (daysInMonth - dom < 4) return null;
    if (days <= 30 && dom % 10 === 0) return String(dom);
    if (days === 7) return String(dom);
    return null;
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2" role="group" aria-label="Range">
          {RANGES.map((r) => (
            <button
              key={r.key}
              type="button"
              aria-pressed={range === r.key}
              onClick={() => setRange(r.key)}
              className={cx(
                "h-8 min-w-10 rounded-lg px-2.5 text-[14px] transition-colors",
                range === r.key
                  ? "bg-surface text-text ring-[1.5px] ring-text"
                  : "bg-subtle/70 text-muted hover:text-text",
              )}
            >
              {r.key}
            </button>
          ))}
        </div>
        <ul className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[13.5px] text-muted">
          {SERIES.map((s) => (
            <li key={s.key} className="flex items-center gap-2.5">
              <span className={cx("h-2 w-2 rounded-[3px]", s.color)} />
              <span>
                {s.label}: <span className="tabular-nums">{totals[s.key]}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative pl-9" style={{ height }}>
        {/* Gridlines and y-axis labels */}
        {ticks.map((t, i) => (
          <div
            key={i}
            className="absolute inset-x-0 flex items-center"
            style={{ top: `${(i / (ticks.length - 1)) * 100}%`, transform: "translateY(-50%)" }}
          >
            <span className="w-9 shrink-0 text-[13px] tabular-nums text-faint">{Math.round(t)}</span>
            <span
              className={cx("h-px flex-1", i === ticks.length - 1 ? "bg-line-strong" : "")}
              style={
                i === ticks.length - 1
                  ? undefined
                  : { backgroundImage: "linear-gradient(to right, var(--line-strong) 50%, transparent 50%)", backgroundSize: "8px 1px" }
              }
            />
          </div>
        ))}

        {/* Bars */}
        <div className="absolute inset-y-0 left-9 right-0 flex items-end" onMouseLeave={() => setHover(null)}>
          {rows.map((r, i) => {
            const total = r.shipped + r.waiting + r.rejected;
            return (
              <div
                key={r.date}
                className="relative flex h-full flex-1 items-end justify-center"
                onMouseEnter={() => setHover(i)}
              >
                <div
                  className={cx(
                    "flex w-[58%] max-w-[26px] flex-col overflow-hidden rounded-t-[3px] transition-opacity",
                    hover !== null && hover !== i && "opacity-45",
                  )}
                  style={{ height: `${(total / max) * 100}%` }}
                >
                  {SERIES.map((s) =>
                    r[s.key] > 0 ? <div key={s.key} className={s.color} style={{ flexGrow: r[s.key] }} /> : null,
                  )}
                </div>
                {hover === i && (
                  <div
                    className={cx(
                      "pointer-events-none absolute bottom-[calc(100%+8px)] z-10 w-44 rounded-xl border border-line bg-surface px-3 py-2.5 text-[12.5px] shadow-pop",
                      i > rows.length / 2 ? "right-1/2" : "left-1/2",
                    )}
                    style={{ bottom: `calc(${(total / max) * 100}% + 10px)` }}
                  >
                    <div className="mb-1 font-medium text-text">{dayFmt.format(new Date(`${r.date}T00:00:00Z`))}</div>
                    {[...SERIES].reverse().map((s) => (
                      <div key={s.key} className="flex items-center gap-2 text-muted">
                        <span className={cx("h-2 w-2 rounded-[3px]", s.color)} />
                        <span className="flex-1">{s.label}</span>
                        <span className="tabular-nums text-text">{r[s.key]}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* X-axis labels */}
      <div className="mt-3 flex pl-9">
        {rows.map((r, i) => (
          <div key={r.date} className="relative flex-1">
            {label(r, i) && (
              <span className="absolute left-1/2 -translate-x-1/4 whitespace-nowrap text-[13px] text-faint">
                {label(r, i)}
              </span>
            )}
          </div>
        ))}
      </div>
      <div className="h-5" />
    </div>
  );
}
