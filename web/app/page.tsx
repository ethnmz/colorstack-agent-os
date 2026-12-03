import Link from "next/link";
import { ArrowRight, Gavel, MessagesSquare } from "lucide-react";
import type { ReactNode } from "react";
import { ActivityChart } from "@/components/ActivityChart";
import { Badge, Card, RoleAvatar, SampleBadge, cx } from "@/components/ui";
import { EventsCard, TaskRow } from "@/components/Week";
import { getAudit, getConnections, getDailyActivity, getDrafts, getThisWeek } from "@/lib/api";
import { daysUntil, formatDay, hoursSince, timeAgo } from "@/lib/format";
import { OFFICER_KEYS, ROLES } from "@/lib/roles";
import { currentRole } from "@/lib/session";
import type { Connection } from "@/lib/types";

export const dynamic = "force-dynamic";

// ---------------------------------------------------------------------------
// Pieces

function Panel({
  title,
  sub,
  action,
  children,
  className,
}: {
  title: string;
  sub?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className={cx("flex flex-col p-5", className)}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-bold tracking-[-0.01em]">{title}</h2>
          {sub && <p className="text-[13.5px] text-muted">{sub}</p>}
        </div>
        {action}
      </div>
      {children}
    </Card>
  );
}

function PanelLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="inline-flex shrink-0 items-center gap-1 text-[13.5px] text-muted hover:text-text">
      {children} <ArrowRight size={13} />
    </Link>
  );
}

/** Small progress ring, like the ones on the reference's stat cards. */
function Ring({ pct }: { pct: number }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  return (
    <svg width="56" height="56" viewBox="0 0 56 56" className="hidden shrink-0 sm:block" aria-hidden>
      <circle cx="28" cy="28" r={r} fill="none" stroke="var(--subtle)" strokeWidth="5" />
      <circle
        cx="28"
        cy="28"
        r={r}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray={`${(pct / 100) * c} ${c}`}
        transform="rotate(-90 28 28)"
      />
      <text x="28" y="32" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="var(--text)">
        {Math.round(pct)}%
      </text>
    </svg>
  );
}

function Stat({
  label,
  value,
  of,
  note,
  noteTone = "ok",
  ring,
  href,
}: {
  label: string;
  value: number;
  of?: number;
  note: string;
  noteTone?: "ok" | "bad" | "muted";
  ring?: number;
  href: string;
}) {
  return (
    <Link href={href} className="block min-w-0">
      <Card className="flex h-full items-center justify-between gap-3 px-5 py-4 transition-shadow hover:shadow-pop">
        <div className="min-w-0">
          <div className="text-[12px] font-medium uppercase tracking-[0.04em] text-muted">{label}</div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-[30px] font-semibold leading-none tracking-[-0.02em] text-text tabular-nums">{value}</span>
            {of !== undefined && <span className="text-[14px] text-faint tabular-nums">/{of}</span>}
          </div>
          <div className="mt-2.5 truncate">
            <Badge tone={noteTone === "bad" ? "bad" : noteTone === "ok" ? "ok" : "neutral"}>{note}</Badge>
          </div>
        </div>
        {ring !== undefined && <Ring pct={ring} />}
      </Card>
    </Link>
  );
}

const CONNECTION_TONE: Record<Connection["status"], { dot: string; text: string }> = {
  ok: { dot: "bg-ok", text: "Syncing" },
  stale: { dot: "bg-warn", text: "Behind" },
  error: { dot: "bg-bad", text: "Failing" },
  not_connected: { dot: "bg-line-strong", text: "Not connected" },
};

function greeting() {
  const h = Number(
    new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: "America/Chicago" }).format(new Date()),
  );
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

// ---------------------------------------------------------------------------
// Page

export default async function Overview() {
  const role = await currentRole();
  const [week, drafts, activity, audit, connections] = await Promise.all([
    getThisWeek(),
    getDrafts(),
    getDailyActivity(90),
    getAudit(),
    getConnections(),
  ]);
  const sample = week.sample || drafts.sample || activity.sample || audit.sample || connections.sample;

  const meeting = week.data.meeting;
  const items = week.data.items;
  const pending = drafts.data.filter((d) => d.status === "pending");
  const stale = pending.filter((d) => hoursSince(d.created_at) >= 48);
  const tasks = items.filter((i) => i.type === "task");
  const open = tasks.filter((t) => t.status === "open");
  const done = tasks.length - open.length;
  const overdue = open.filter((t) => t.due_on && daysUntil(t.due_on) < 0);
  const events = items
    .filter((i) => i.type === "event" && i.starts_at)
    .sort((a, b) => a.starts_at!.localeCompare(b.starts_at!));
  const decisions = items.filter((i) => i.type === "decision");

  const myDrafts = pending.filter((d) => d.owner_role === role);
  const myTasks = open
    .filter((t) => t.owner_role === role || t.co_owner_role === role)
    .sort((a, b) => (a.due_on ?? "9").localeCompare(b.due_on ?? "9"));

  // Most stuck officers first: escalated drafts, then overdue tasks, then waiting drafts.
  const pulse = OFFICER_KEYS.map((key) => ({
    key,
    waiting: pending.filter((d) => d.owner_role === key).length,
    stale: stale.filter((d) => d.owner_role === key).length,
    overdue: overdue.filter((t) => t.owner_role === key || t.co_owner_role === key).length,
    open: open.filter((t) => t.owner_role === key).length,
  })).sort((a, b) => b.stale * 100 + b.overdue * 10 + b.waiting - (a.stale * 100 + a.overdue * 10 + a.waiting));

  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

  return (
    <div className="max-w-[1320px] px-4 py-7 md:px-8 md:py-8">
      {/* Greeting */}
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-[26px] font-semibold tracking-[-0.02em] md:text-[28px]">
              {greeting()}, {ROLES[role].title}
            </h1>
            {sample && <SampleBadge />}
          </div>
          <p className="mt-1 text-[15px] text-muted">
            {myDrafts.length + myTasks.length === 0
              ? "Nothing needs you right now. Here's where the club stands."
              : `${plural(myDrafts.length, "draft needs", "drafts need")} your approval and ${plural(myTasks.length, "task is", "tasks are")} yours this week.`}
          </p>
        </div>
        <Link
          href="/ask"
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-text px-4 text-[14.5px] font-medium text-surface shadow-card hover:opacity-90"
        >
          <MessagesSquare size={16} /> Ask the club memory
        </Link>
      </div>

      {/* Number cards */}
      <div className="mb-5 grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <Stat
          label="Approvals waiting"
          value={pending.length}
          note={stale.length ? `${stale.length} past 48 hours` : "All on time"}
          noteTone={stale.length ? "bad" : "ok"}
          href="/approvals?view=all"
        />
        <Stat
          label="Tasks done"
          value={done}
          of={tasks.length}
          note={`${open.length} still open`}
          noteTone="muted"
          ring={tasks.length ? (done / tasks.length) * 100 : 0}
          href="/week"
        />
        <Stat
          label="Overdue"
          value={overdue.length}
          note={overdue.length ? `${overdue.length} past due` : "On track"}
          noteTone={overdue.length ? "bad" : "ok"}
          href="/week"
        />
        <Stat
          label="Events this week"
          value={events.length}
          note={events[0] ? `Next: ${events[0].text}` : "None planned"}
          noteTone="muted"
          href="/week"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* Left column */}
        <div className="flex min-w-0 flex-col gap-5">
          <Panel
            title="Needs you"
            sub={`Approvals and tasks for the ${ROLES[role].title}`}
            action={<PanelLink href="/approvals">Approvals</PanelLink>}
          >
            <ul className="-mx-5 -mb-5 divide-y divide-line border-t border-line [&>li]:px-5">
              {myDrafts.map((d) => (
                <li key={d.id} className="!px-0">
                  <Link href="/approvals" className="flex items-center gap-3 px-5 py-3 hover:bg-subtle/50">
                    <span className="h-2 w-2 shrink-0 rounded-full bg-series-2" />
                    <span className="flex-1 text-text">Approve: {d.title}</span>
                    <span className="text-[12.5px] text-faint">{timeAgo(d.created_at)}</span>
                  </Link>
                </li>
              ))}
              {myTasks.map((t) => (
                <TaskRow key={t.id} item={t} />
              ))}
              {myDrafts.length + myTasks.length === 0 && (
                <li className="py-6 text-center text-muted">You&apos;re all caught up.</li>
              )}
            </ul>
          </Panel>

          <Panel title="Agent activity" sub="Drafts the agents made, by day">
            <ActivityChart data={activity.data} height={220} />
          </Panel>

          <div className="grid gap-5 md:grid-cols-2">
            <Panel
              title="Last meeting"
              sub={
                meeting
                  ? `${meeting.title.replace(" Officer Meeting", "")} · ${formatDay(meeting.held_on)}`
                  : "No meeting yet"
              }
              action={<PanelLink href="/week">Details</PanelLink>}
            >
              <ul className="space-y-3">
                {decisions.map((d) => (
                  <li key={d.id} className="flex gap-2.5 text-[13.5px]">
                    <Gavel size={14} className="mt-[3px] shrink-0 text-faint" />
                    <span>{d.text}</span>
                  </li>
                ))}
              </ul>
            </Panel>

            <Panel title="Activity feed" action={<PanelLink href="/activity">All</PanelLink>}>
              <ol className="space-y-3.5">
                {audit.data.slice(0, 5).map((e) => (
                  <li key={e.id} className="flex gap-3">
                    <RoleAvatar role={e.actor} size={26} />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13.5px] leading-snug text-text">{e.action}</p>
                      <p className="truncate text-[12.5px] text-muted">
                        {ROLES[e.actor].title} · {timeAgo(e.at)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </Panel>
          </div>
        </div>

        {/* Right column */}
        <div className="flex flex-col gap-5">
          <Panel title="Team pulse" sub="Who's waiting on what" action={<PanelLink href="/agents">Agents</PanelLink>}>
            <ul className="space-y-0.5">
              {pulse.map((p) => (
                <li key={p.key}>
                  <Link
                    href={`/agents/${p.key}`}
                    className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-subtle/60"
                  >
                    <RoleAvatar role={p.key} size={32} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-text">{ROLES[p.key].title}</p>
                      <p className="text-[12.5px] text-muted">
                        {p.open} open · {p.waiting} to approve
                      </p>
                    </div>
                    {p.stale ? (
                      <Badge tone="bad">Escalated</Badge>
                    ) : p.overdue ? (
                      <Badge tone="bad">{p.overdue} overdue</Badge>
                    ) : p.waiting ? (
                      <Badge tone="warn">Waiting</Badge>
                    ) : (
                      <Badge tone="ok">Clear</Badge>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Coming up" action={<PanelLink href="/week">This week</PanelLink>}>
            <div className="-mx-5 -mb-5 border-t border-line [&>div]:rounded-none [&>div]:border-0 [&>div]:shadow-none">
              <EventsCard events={events} />
            </div>
          </Panel>

          <Panel title="Connections" sub="Club accounts the agents use">
            <ul className="space-y-3">
              {connections.data.map((c) => {
                const tone = CONNECTION_TONE[c.status];
                return (
                  <li key={c.service} className="flex items-center gap-3">
                    <span className={cx("h-2 w-2 shrink-0 rounded-full", tone.dot)} />
                    <span className="flex-1 text-text">{c.label}</span>
                    <span className="text-right text-[12.5px] text-muted">
                      {c.status === "ok" && c.last_sync_at ? `Synced ${timeAgo(c.last_sync_at)}` : (c.note ?? tone.text)}
                    </span>
                  </li>
                );
              })}
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}
