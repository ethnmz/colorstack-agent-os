import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, ServerCrash, Sparkles } from "lucide-react";
import { Badge, Card, EmptyState, PageHeader, RoleAvatar, cx, Page } from "@/components/ui";
import { getAgents, getDrafts, getThisWeek } from "@/lib/api";
import { currentRole } from "@/lib/session";
import { toolLabel } from "@/lib/tools";
import type { Agent } from "@/lib/types";

export const metadata: Metadata = { title: "Agents" };
export const dynamic = "force-dynamic";

export default async function Agents() {
  const [agents, role, week, drafts] = await Promise.all([getAgents(), currentRole(), getThisWeek(), getDrafts()]);

  if (agents === null) {
    return (
      <Page>
        <PageHeader title="Agents" />
        <EmptyState icon={<ServerCrash size={28} />} title="Can't reach the backend">
          Start it with <code className="rounded bg-subtle px-1">uvicorn app.main:app --reload</code> and
          set <code className="rounded bg-subtle px-1">AGENT_OS_API_URL</code>.
        </EmptyState>
      </Page>
    );
  }

  const openTasks = (a: Agent) =>
    week.data.items.filter((i) => i.type === "task" && i.status === "open" && i.owner_role === a.key).length;
  const pending = (a: Agent) => drafts.data.filter((d) => d.status === "pending" && d.owner_role === a.key).length;

  const chief = agents.find((a) => a.key === "chief_of_staff");
  const officers = agents.filter((a) => a.key !== "chief_of_staff");

  return (
    <Page>
      <PageHeader
        title="Agents"
        lead="One agent per officer role, all reading and writing the same club memory. The chief of staff turns each meeting into work and routes it between them."
      />

      {chief && (
        <Link href={`/agents/${chief.key}`} className="group mb-6 block">
          <Card className="relative overflow-hidden px-5 py-5 transition-colors group-hover:border-line-strong">
            <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-accent-soft blur-2xl" />
            <div className="relative flex items-start gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent text-on-accent">
                <Sparkles size={20} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-[16px] font-semibold">{chief.title}</h2>
                  <Badge tone="accent">Runs the weekly pipeline</Badge>
                </div>
                <ul className="mt-2 grid gap-x-6 gap-y-1 text-[13.5px] text-muted sm:grid-cols-2">
                  {chief.owns.map((job) => (
                    <li key={job} className="flex gap-2">
                      <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-faint" />
                      {job}
                    </li>
                  ))}
                </ul>
              </div>
              <ChevronRight size={18} className="mt-1 text-faint transition-transform group-hover:translate-x-0.5" />
            </div>
          </Card>
        </Link>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {officers.map((agent) => {
          const tasks = openTasks(agent);
          const waiting = pending(agent);
          const yours = agent.key === role;
          return (
            <Link key={agent.key} href={`/agents/${agent.key}`} className="group">
              <Card
                className={cx(
                  "flex h-full flex-col px-4 py-4 transition-colors group-hover:border-line-strong",
                  yours && "border-accent/50 ring-2 ring-accent-soft",
                )}
              >
                <div className="mb-3 flex items-center gap-3">
                  <RoleAvatar role={agent.key} size={34} />
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-semibold">{agent.title}</h2>
                    <p className="text-[12px] text-faint">{yours ? "Your agent" : "Officer agent"}</p>
                  </div>
                </div>
                <ul className="mb-4 flex-1 space-y-1 text-[13.5px] text-muted">
                  {agent.owns.map((job) => (
                    <li key={job} className="flex gap-2">
                      <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-faint" />
                      {job}
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-1.5">
                  {agent.tools.map((t) => (
                    <span key={t} className="rounded-md bg-subtle px-1.5 py-0.5 text-[11.5px] text-muted">
                      {toolLabel(t)}
                    </span>
                  ))}
                </div>
                <div className="mt-3 flex gap-4 border-t border-line pt-3 text-[12.5px] text-muted">
                  <span>
                    <span className="font-semibold tabular-nums text-text">{tasks}</span> open tasks
                  </span>
                  <span>
                    <span className={cx("font-semibold tabular-nums", waiting ? "text-accent" : "text-text")}>
                      {waiting}
                    </span>{" "}
                    waiting on approval
                  </span>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
    </Page>
  );
}
