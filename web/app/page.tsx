import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ActivityChart } from "@/components/ActivityChart";
import { Band, Card, SampleBadge, cx } from "@/components/ui";
import { EventsCard, TaskRow } from "@/components/Week";
import { getAgents, getDailyActivity, getDrafts, getThisWeek } from "@/lib/api";
import { daysUntil, hoursSince } from "@/lib/format";
import { ROLES } from "@/lib/roles";
import { currentRole } from "@/lib/session";

export const dynamic = "force-dynamic";

function SummaryCard({
  label,
  value,
  note,
  tone = "info",
  href,
}: {
  label: string;
  value: number;
  note: string;
  tone?: "info" | "alert";
  href?: string;
}) {
  const body = (
    <Card className={cx("h-full px-4 pb-4 pt-3.5 md:px-5 md:pb-5 md:pt-4", href && "transition-shadow hover:shadow-pop")}>
      <div className="text-[14px] text-muted md:text-[15px]">{label}</div>
      <div className="mt-3 text-[28px] md:mt-4 md:text-[34px] font-semibold leading-none tracking-[-0.02em] text-text tabular-nums">{value}</div>
      <div className="mt-3.5">
        {tone === "alert" ? (
          <span className="inline-block rounded-md bg-bad-soft px-1.5 py-0.5 text-[14px] text-bad">{note}</span>
        ) : (
          <span className="text-[14.5px] text-accent-text">{note}</span>
        )}
      </div>
    </Card>
  );
  return href ? (
    <Link href={href} className="block h-full">
      {body}
    </Link>
  ) : (
    body
  );
}

export default async function Overview() {
  const role = await currentRole();
  const [agents, week, drafts, activity] = await Promise.all([
    getAgents(),
    getThisWeek(),
    getDrafts(),
    getDailyActivity(90),
  ]);
  const sample = week.sample || drafts.sample || activity.sample;

  const pending = drafts.data.filter((d) => d.status === "pending");
  const stale = pending.filter((d) => hoursSince(d.created_at) >= 48);
  const tasks = week.data.items.filter((i) => i.type === "task");
  const open = tasks.filter((t) => t.status === "open");
  const overdue = open.filter((t) => t.due_on && daysUntil(t.due_on) < 0);
  const mine = open.filter((t) => t.owner_role === role || t.co_owner_role === role);
  const myDrafts = pending.filter((d) => d.owner_role === role);
  const events = week.data.items
    .filter((i) => i.type === "event" && i.starts_at)
    .sort((a, b) => a.starts_at!.localeCompare(b.starts_at!));
  const last30 = activity.data.slice(-30);
  const drafted30 = last30.reduce((n, d) => n + d.shipped + d.waiting + d.rejected, 0);

  return (
    <>
      <Band>
        <div className="mb-6 flex items-center gap-3">
          <h1 className="text-[22px] font-bold tracking-[-0.015em]">Operational summary</h1>
          {sample && <SampleBadge />}
        </div>
        <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
          <SummaryCard
            label="Active agents"
            value={agents?.length ?? 8}
            note={agents ? "All running" : "Backend offline"}
            tone={agents ? "info" : "alert"}
            href="/agents"
          />
          <SummaryCard
            label="Pending approvals"
            value={pending.length}
            note={stale.length ? `${stale.length} past 48 hours` : "Normal value"}
            tone={stale.length ? "alert" : "info"}
            href="/approvals?view=all"
          />
          <SummaryCard
            label="Open tasks"
            value={open.length}
            note={week.data.meeting ? `From ${week.data.meeting.title.replace(" Officer Meeting", "")}` : "No meeting yet"}
            href="/week"
          />
          <SummaryCard
            label="Overdue tasks"
            value={overdue.length}
            note={overdue.length ? `${overdue.length} past due` : "On track"}
            tone={overdue.length ? "alert" : "info"}
            href="/week"
          />
        </div>
      </Band>

      <Band>
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[22px] font-bold tracking-[-0.015em]">Agent activity</h2>
          <span className="text-[15px] text-faint">
            {drafted30} drafts · {stale.length} escalated
          </span>
        </div>
        <ActivityChart data={activity.data} />
      </Band>

      <Band last>
        <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
          <section className="min-w-0">
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="text-[22px] font-bold tracking-[-0.015em]">Needs you · {ROLES[role].title}</h2>
              <Link href="/week" className="inline-flex items-center gap-1 text-[14px] text-muted hover:text-text">
                This week <ArrowRight size={14} />
              </Link>
            </div>
            <Card>
              <ul className="divide-y divide-line">
                {myDrafts.map((d) => (
                  <li key={d.id}>
                    <Link href="/approvals" className="flex items-center gap-3 px-4 py-3 hover:bg-subtle/50">
                      <span className="h-2 w-2 shrink-0 rounded-full bg-series-2" />
                      <span className="flex-1 text-text">Approve: {d.title}</span>
                      <ArrowRight size={14} className="text-faint" />
                    </Link>
                  </li>
                ))}
                {mine.map((t) => (
                  <TaskRow key={t.id} item={t} />
                ))}
                {myDrafts.length + mine.length === 0 && (
                  <li className="px-4 py-6 text-center text-muted">Nothing needs you right now.</li>
                )}
              </ul>
            </Card>
          </section>
          <section>
            <h2 className="mb-4 text-[22px] font-bold tracking-[-0.015em]">Coming up</h2>
            <EventsCard events={events} />
          </section>
        </div>
      </Band>
    </>
  );
}
