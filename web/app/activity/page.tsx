import type { Metadata } from "next";
import { Card, Page, PageHeader, RoleAvatar } from "@/components/ui";
import { getAudit } from "@/lib/api";
import { timeAgo } from "@/lib/format";
import { ROLES } from "@/lib/roles";

export const metadata: Metadata = { title: "Recent activity" };
export const dynamic = "force-dynamic";

export default async function Activity() {
  const { data, sample } = await getAudit();
  return (
    <Page>
      <PageHeader
        title="Recent activity"
        sample={sample}
        lead="Every draft, approval, send and model call, from the audit log."
      />
      <Card>
        <ul className="divide-y divide-line">
          {data.map((e) => (
            <li key={e.id} className="flex items-start gap-3 px-4 py-3.5">
              <RoleAvatar role={e.actor} size={30} />
              <div className="min-w-0 flex-1">
                <p className="text-text">
                  <span className="font-medium">{ROLES[e.actor].title}</span>{" "}
                  <span className="text-body">{e.action.charAt(0).toLowerCase() + e.action.slice(1)}</span>
                </p>
                {e.detail && <p className="truncate text-[13.5px] text-muted">{e.detail}</p>}
              </div>
              <div className="shrink-0 text-right text-[12.5px] text-faint">
                <div>{timeAgo(e.at)}</div>
                {e.cost_usd != null && <div className="tabular-nums">${e.cost_usd.toFixed(3)}</div>}
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </Page>
  );
}
