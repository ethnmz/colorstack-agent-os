import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Lock } from "lucide-react";
import { Badge, Card, PageHeader, RoleAvatar, SectionTitle, cx, Page } from "@/components/ui";
import { getAgentActivity, getAgents, getDrafts, getThisWeek } from "@/lib/api";
import { dueLabel, timeAgo } from "@/lib/format";
import { isRoleKey, ROLES } from "@/lib/roles";
import { currentRole } from "@/lib/session";
import { toolLabel } from "@/lib/tools";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ key: string }> }): Promise<Metadata> {
  const { key } = await params;
  return { title: isRoleKey(key) ? ROLES[key].title : "Agent" };
}

export default async function AgentPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!isRoleKey(key)) notFound();

  const [agents, role, week, drafts, activity] = await Promise.all([
    getAgents(),
    currentRole(),
    getThisWeek(),
    getDrafts(),
    getAgentActivity(key),
  ]);
  const agent = agents?.find((a) => a.key === key);
  const title = agent?.title ?? ROLES[key].title;
  const isChief = key === "chief_of_staff";

  const tasks = week.data.items.filter(
    (i) => i.type === "task" && i.status === "open" && (isChief || i.owner_role === key || i.co_owner_role === key),
  );
  const waiting = drafts.data.filter((d) => d.status === "pending" && (isChief || d.owner_role === key));

  return (
    <Page>
      <Link href="/agents" className="mb-4 inline-flex items-center gap-1 text-[13px] text-muted hover:text-text">
        <ArrowLeft size={14} /> All agents
      </Link>
      <div className="mb-2 flex items-center gap-3">
        <RoleAvatar role={key} size={44} />
        {role === key && <Badge tone="accent">Your agent</Badge>}
      </div>
      <PageHeader
        title={`${title} agent`}
        sample={week.sample || drafts.sample || activity.sample}
        lead={
          isChief
            ? "Reads every meeting, routes each item to its officer, and follows up when work stalls."
            : `Drafts the ${title}'s work from the shared memory and sends each draft to the ${title} for approval.`
        }
      />

      <div className="grid gap-8 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-8">
          <section>
            <SectionTitle count={tasks.length}>{isChief ? "All open tasks" : "Open tasks"}</SectionTitle>
            <Card>
              {tasks.length === 0 ? (
                <p className="px-4 py-6 text-center text-muted">No open tasks.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {tasks.map((t) => {
                    const due = t.due_on ? dueLabel(t.due_on) : null;
                    return (
                      <li key={t.id} className="flex items-start justify-between gap-3 px-4 py-3">
                        <span>{t.text}</span>
                        {due && <Badge tone={due.tone}>{due.text}</Badge>}
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </section>

          <section>
            <SectionTitle count={waiting.length}>Waiting on approval</SectionTitle>
            <Card>
              {waiting.length === 0 ? (
                <p className="px-4 py-6 text-center text-muted">Nothing waiting.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {waiting.map((d) => (
                    <li key={d.id}>
                      <Link href="/approvals?view=all" className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-subtle">
                        <span>{d.title}</span>
                        <span className="text-[12px] text-faint">{timeAgo(d.created_at)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </section>

          <section>
            <SectionTitle>Instructions</SectionTitle>
            <Card className="flex items-start gap-3 px-4 py-4 text-muted">
              <Lock size={15} className="mt-0.5 shrink-0" />
              <p>
                Each agent&apos;s standing instructions will be editable here by its officer once Google
                sign-in is live. Until then they&apos;re set in the backend.
              </p>
            </Card>
          </section>
        </div>

        <aside className="space-y-8">
          {agent && (
            <section>
              <SectionTitle>Owns</SectionTitle>
              <ul className="space-y-1.5 text-[13.5px]">
                {agent.owns.map((job) => (
                  <li key={job} className="flex gap-2">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-faint" />
                    {job}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {agent && (
            <section>
              <SectionTitle>Can use</SectionTitle>
              <div className="flex flex-wrap gap-1.5">
                {agent.tools.map((t) => (
                  <span key={t} className="rounded-md border border-line bg-surface px-2 py-0.5 text-[12.5px]">
                    {toolLabel(t)}
                  </span>
                ))}
              </div>
            </section>
          )}
          <section>
            <SectionTitle>Recent activity</SectionTitle>
            <ol className="relative space-y-4 border-l border-line pl-4">
              {activity.data.map((a, i) => (
                <li key={i} className="relative">
                  <span
                    className={cx(
                      "absolute -left-[21px] top-1.5 h-2 w-2 rounded-full ring-4 ring-bg",
                      i === 0 ? "bg-accent" : "bg-line-strong",
                    )}
                  />
                  <p className="text-[13.5px]">{a.action}</p>
                  <p className="text-[12px] text-faint">{timeAgo(a.at)}</p>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </Page>
  );
}
