import Link from "next/link";
import { ArrowUpRight, CalendarDays, CheckCircle2, Circle, Gavel, MapPin, Repeat2, Users } from "lucide-react";
import { Badge, Card, EmptyState, PageHeader, RoleAvatar, RoleTag, SectionTitle, cx } from "@/components/ui";
import { getDrafts, getThisWeek } from "@/lib/api";
import { daysUntil, dueLabel, formatDay, formatLongDate, formatTime } from "@/lib/format";
import { OFFICER_KEYS, ROLES } from "@/lib/roles";
import { currentRole } from "@/lib/session";
import type { Item, RoleKey } from "@/lib/types";

export const dynamic = "force-dynamic";

function ownedBy(item: Item, role: RoleKey) {
  return item.owner_role === role || item.co_owner_role === role;
}

function byDue(a: Item, b: Item) {
  if (a.status !== b.status) return a.status === "open" ? -1 : 1;
  return (a.due_on ?? "9999").localeCompare(b.due_on ?? "9999");
}

function TaskRow({ item, showOwner }: { item: Item; showOwner?: boolean }) {
  const done = item.status === "done";
  const due = item.due_on && !done ? dueLabel(item.due_on) : null;
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      {done ? (
        <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-ok" aria-label="Done" />
      ) : (
        <Circle size={17} className="mt-0.5 shrink-0 text-line-strong" aria-label="Open" />
      )}
      <div className="min-w-0 flex-1">
        <p className={cx(done && "text-faint line-through decoration-line-strong")}>{item.text}</p>
        {(showOwner || item.co_owner_role || due) && (
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
            {showOwner && <RoleTag role={item.owner_role} />}
            {item.co_owner_role && (
              <Badge tone="accent">
                <Users size={11} />
                Needs {ROLES[item.owner_role!].short} + {ROLES[item.co_owner_role].short}
              </Badge>
            )}
            {due && <Badge tone={due.tone}>{due.text}</Badge>}
          </div>
        )}
      </div>
    </li>
  );
}

function Stat({ label, value, tone, href }: { label: string; value: number; tone?: "bad" | "accent"; href?: string }) {
  const body = (
    <Card className={cx("px-4 py-3.5", href && "transition-colors hover:border-line-strong")}>
      <div className="text-[12.5px] text-muted">{label}</div>
      <div
        className={cx(
          "mt-0.5 text-[26px] font-semibold tabular-nums tracking-tight",
          tone === "bad" && value > 0 && "text-bad",
          tone === "accent" && value > 0 && "text-accent",
        )}
      >
        {value}
      </div>
    </Card>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

export default async function ThisWeek() {
  const role = await currentRole();
  const [{ data, sample }, drafts] = await Promise.all([getThisWeek(), getDrafts()]);
  const { meeting, items } = data;

  if (!meeting) {
    return (
      <>
        <PageHeader title="This week" sample={sample} />
        <EmptyState icon={<CalendarDays size={28} />} title="No meeting processed yet">
          When the next officer meeting's notes land in Notion, the chief of staff pulls out every
          decision, event and task and routes it here.
        </EmptyState>
      </>
    );
  }

  const tasks = items.filter((i) => i.type === "task");
  const mine = tasks.filter((t) => ownedBy(t, role)).sort(byDue);
  const decisions = items.filter((i) => i.type === "decision");
  const events = items
    .filter((i) => i.type === "event" && i.starts_at)
    .sort((a, b) => a.starts_at!.localeCompare(b.starts_at!));
  const followUps = items.filter((i) => i.type === "follow_up" && i.status === "open");
  const overdue = tasks.filter((t) => t.status === "open" && t.due_on && daysUntil(t.due_on) < 0);
  const myPending = drafts.data.filter((d) => d.status === "pending" && d.owner_role === role).length;

  const byOfficer = OFFICER_KEYS.map((key) => ({
    key,
    tasks: tasks.filter((t) => t.owner_role === key).sort(byDue),
  })).filter((g) => g.tasks.length > 0);

  return (
    <>
      <PageHeader
        title="This week"
        sample={sample}
        lead={
          <>
            From <span className="font-medium text-text">{meeting.title}</span> on{" "}
            {formatLongDate(meeting.held_on)}. The chief of staff routed every item to its officer.
          </>
        }
        actions={
          meeting.notion_url && (
            <a
              href={meeting.notion_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-3 py-1.5 text-[13px] shadow-card hover:border-line-strong"
            >
              Meeting notes <ArrowUpRight size={14} />
            </a>
          )
        }
      />

      <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Your open tasks" value={mine.filter((t) => t.status === "open").length} />
        <Stat label="Waiting on your approval" value={myPending} tone="accent" href="/approvals" />
        <Stat label="Overdue, whole team" value={overdue.length} tone="bad" />
        <Stat label="Events coming up" value={events.length} />
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-8">
          <section>
            <SectionTitle count={mine.length}>Your tasks · {ROLES[role].title}</SectionTitle>
            {mine.length === 0 ? (
              <EmptyState title="Nothing assigned to you this week" />
            ) : (
              <Card>
                <ul className="divide-y divide-line">
                  {mine.map((t) => (
                    <TaskRow key={t.id} item={t} />
                  ))}
                </ul>
              </Card>
            )}
          </section>

          <section>
            <SectionTitle>Everyone&apos;s tasks</SectionTitle>
            <div className="space-y-3">
              {byOfficer.map(({ key, tasks }) => {
                const done = tasks.filter((t) => t.status === "done").length;
                return (
                  <Card key={key}>
                    <div className="flex items-center gap-3 border-b border-line px-4 py-2.5">
                      <RoleAvatar role={key} size={24} />
                      <span className="flex-1 font-medium">{ROLES[key].title}</span>
                      <span className="text-[12.5px] tabular-nums text-faint">
                        {done}/{tasks.length} done
                      </span>
                      <span className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-subtle sm:block">
                        <span
                          className="block h-full rounded-full bg-ok"
                          style={{ width: `${(done / tasks.length) * 100}%` }}
                        />
                      </span>
                    </div>
                    <ul className="divide-y divide-line">
                      {tasks.map((t) => (
                        <TaskRow key={t.id} item={t} />
                      ))}
                    </ul>
                  </Card>
                );
              })}
            </div>
          </section>
        </div>

        <aside className="space-y-8">
          <section>
            <SectionTitle count={events.length}>Coming up</SectionTitle>
            <Card>
              <ul className="divide-y divide-line">
                {events.map((e) => (
                  <li key={e.id} className="flex gap-3 px-4 py-3">
                    <div className="flex w-11 shrink-0 flex-col items-center rounded-lg bg-accent-soft py-1 text-accent-text">
                      <span className="text-[10.5px] font-semibold uppercase">
                        {formatDay(e.starts_at!).split(",")[0]}
                      </span>
                      <span className="text-[17px] font-semibold leading-tight">
                        {formatDay(e.starts_at!).split(" ").pop()}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium leading-snug">{e.text}</p>
                      <p className="mt-0.5 flex items-center gap-1 text-[12.5px] text-muted">
                        {formatTime(e.starts_at!)}
                        {e.location && (
                          <>
                            <MapPin size={11} className="ml-1" /> {e.location}
                          </>
                        )}
                      </p>
                      <div className="mt-1">
                        <RoleTag role={e.owner_role} />
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          </section>

          <section>
            <SectionTitle count={decisions.length}>Decisions</SectionTitle>
            <Card>
              <ul className="divide-y divide-line">
                {decisions.map((d) => (
                  <li key={d.id} className="flex gap-3 px-4 py-3">
                    <Gavel size={15} className="mt-1 shrink-0 text-faint" />
                    <p className="text-[13.5px]">{d.text}</p>
                  </li>
                ))}
              </ul>
            </Card>
          </section>

          {followUps.length > 0 && (
            <section>
              <SectionTitle count={followUps.length}>Follow-ups</SectionTitle>
              <Card>
                <ul className="divide-y divide-line">
                  {followUps.map((f) => (
                    <li key={f.id} className="flex gap-3 px-4 py-3">
                      <Repeat2 size={15} className="mt-1 shrink-0 text-faint" />
                      <div>
                        <p className="text-[13.5px]">{f.text}</p>
                        <div className="mt-1">
                          <RoleTag role={f.owner_role} />
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </Card>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}
