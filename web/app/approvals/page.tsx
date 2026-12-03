import type { Metadata } from "next";
import Link from "next/link";
import { Inbox } from "lucide-react";
import { DraftList } from "@/components/DraftCard";
import { EmptyState, PageHeader, cx, Page } from "@/components/ui";
import { getDrafts } from "@/lib/api";
import { ROLES } from "@/lib/roles";
import { currentRole } from "@/lib/session";

export const metadata: Metadata = { title: "Approvals" };
export const dynamic = "force-dynamic";

export default async function Approvals({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const [{ view }, role, { data, sample }] = await Promise.all([searchParams, currentRole(), getDrafts()]);
  const showAll = view === "all";
  const pending = data.filter((d) => d.status === "pending");
  const mine = pending.filter((d) => d.owner_role === role);
  // Oldest first, so the draft closest to escalation is on top.
  const shown = (showAll ? pending : mine).sort((a, b) => a.created_at.localeCompare(b.created_at));

  const tab = (active: boolean) =>
    cx(
      "rounded-md px-3 py-1 text-[13px] transition-colors",
      active ? "bg-surface font-medium shadow-card" : "text-muted hover:text-text",
    );

  return (
    <Page>
      <PageHeader
        title="Approvals"
        sample={sample}
        lead="Drafts your agent made for you. Nothing public or outbound ships until you approve it. After 24 hours you get a nudge, and after 48 the president is told."
      />

      <div className="mb-5 inline-flex rounded-lg bg-subtle p-1">
        <Link href="/approvals" className={tab(!showAll)}>
          Yours <span className="tabular-nums text-faint">{mine.length}</span>
        </Link>
        <Link href="/approvals?view=all" className={tab(showAll)}>
          All officers <span className="tabular-nums text-faint">{pending.length}</span>
        </Link>
      </div>

      <DraftList
        drafts={shown}
        viewer={role}
        empty={
          <EmptyState icon={<Inbox size={28} />} title="You're all caught up">
            {showAll
              ? "No officer has drafts waiting."
              : `Nothing is waiting on the ${ROLES[role].title}. New drafts show up here and in your morning email.`}
          </EmptyState>
        }
      />
    </Page>
  );
}
