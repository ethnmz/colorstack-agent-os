"use client";

import { useState, useTransition, type ReactNode } from "react";
import {
  AlertTriangle,
  BarChart3,
  CalendarPlus,
  Check,
  ClipboardList,
  Hash,
  Camera,
  Mail,
  Megaphone,
  Pencil,
  Table2,
  X,
} from "lucide-react";
import { decide } from "@/app/actions";
import { hoursSince, timeAgo } from "@/lib/format";
import { ROLES } from "@/lib/roles";
import type { Draft, DraftKind, RoleKey } from "@/lib/types";
import { Badge, Card, RoleTag, cx } from "./ui";

const KIND: Record<DraftKind, { label: string; icon: typeof Mail; where: string }> = {
  announcement: { label: "Discord announcement", icon: Megaphone, where: "Posts through Stack" },
  calendar_event: { label: "Calendar event", icon: CalendarPlus, where: "Adds to Google Calendar" },
  email_reply: { label: "Email reply", icon: Mail, where: "Sends from the club Gmail" },
  instagram_caption: { label: "Instagram caption", icon: Camera, where: "Goes to the Comms queue" },
  notion_row: { label: "Notion entry", icon: Table2, where: "Writes to Notion" },
  attendance: { label: "Attendance", icon: ClipboardList, where: "Opens check-in through Stack" },
  poll: { label: "Discord poll", icon: BarChart3, where: "Posts through Stack" },
};

function AgeBadge({ createdAt }: { createdAt: string }) {
  const h = hoursSince(createdAt);
  if (h >= 48)
    return (
      <Badge tone="bad">
        <AlertTriangle size={11} /> Waiting {Math.floor(h / 24)} days · president told
      </Badge>
    );
  if (h >= 24) return <Badge tone="warn">Waiting a day · nudged</Badge>;
  return (
    <span className="text-[12px] text-faint" suppressHydrationWarning>
      {timeAgo(createdAt)}
    </span>
  );
}

function Preview({ draft, body }: { draft: Draft; body: string }) {
  const fields = draft.fields && Object.entries(draft.fields);
  if (draft.kind === "email_reply") {
    return (
      <div className="overflow-hidden rounded-lg border border-line">
        <div className="space-y-0.5 border-b border-line bg-subtle px-3.5 py-2 text-[12.5px] text-muted">
          <div>
            <span className="text-faint">To </span>
            {draft.target.to}
          </div>
          <div>
            <span className="text-faint">Subject </span>
            {draft.target.thread}
          </div>
        </div>
        <p className="whitespace-pre-wrap px-3.5 py-3 text-[13.5px]">{body}</p>
      </div>
    );
  }
  return (
    <div className="rounded-lg border border-line bg-subtle px-3.5 py-3">
      {draft.kind === "announcement" || draft.kind === "poll" ? (
        <div className="mb-1.5 flex items-center gap-1 text-[12px] font-medium text-muted">
          <Hash size={12} />
          {draft.target.channel?.replace("#", "")}
          {draft.target.when && <span className="font-normal text-faint"> · {draft.target.when}</span>}
        </div>
      ) : null}
      <p className="whitespace-pre-wrap text-[13.5px]">{body}</p>
      {fields && fields.length > 0 && (
        <dl className="mt-2.5 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 border-t border-line pt-2.5 text-[13px]">
          {fields.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-faint">{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

type Decided = { id: string; title: string; approved: boolean };

/**
 * Holds the cards plus a short "approved / rejected" confirmation for each decision.
 * The server list drops a draft once it's decided, so the confirmation lives here.
 */
export function DraftList({
  drafts,
  viewer,
  empty,
}: {
  drafts: Draft[];
  viewer: RoleKey;
  empty: ReactNode;
}) {
  const [decided, setDecided] = useState<Decided[]>([]);
  const open = drafts.filter((d) => !decided.some((x) => x.id === d.id));
  return (
    <div className="grid max-w-3xl gap-4">
      {decided.map((d) => (
        <Card key={d.id} className="flex items-center gap-3 px-4 py-3">
          <span
            className={cx(
              "flex h-6 w-6 shrink-0 items-center justify-center rounded-full",
              d.approved ? "bg-ok-soft text-ok" : "bg-subtle text-muted",
            )}
          >
            {d.approved ? <Check size={14} /> : <X size={14} />}
          </span>
          <span className="flex-1 text-muted">
            <span className="font-medium text-text">{d.title}</span>{" "}
            {d.approved ? "approved. It ships on the next run." : "rejected. Your agent won't send it."}
          </span>
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => setDecided((list) => list.filter((x) => x.id !== d.id))}
            className="rounded-md p-1 text-faint hover:bg-subtle hover:text-text"
          >
            <X size={14} />
          </button>
        </Card>
      ))}
      {open.length === 0 && empty}
      {open.map((d) => (
          <DraftCard
            key={d.id}
            draft={d}
            viewer={viewer}
            onDecided={(approved) => setDecided((list) => [{ id: d.id, title: d.title, approved }, ...list])}
          />
        ))}
    </div>
  );
}

function DraftCard({
  draft,
  viewer,
  onDecided,
}: {
  draft: Draft;
  viewer: RoleKey;
  onDecided: (approved: boolean) => void;
}) {
  const [body, setBody] = useState(draft.body);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const kind = KIND[draft.kind];
  const Icon = kind.icon;
  const canDecide = draft.owner_role === viewer;

  function act(decision: "approved" | "edited" | "rejected") {
    setError(null);
    start(async () => {
      try {
        await decide(draft.id, decision, decision === "edited" ? body : undefined);
        onDecided(decision !== "rejected");
      } catch {
        setError("That didn't go through. Try again.");
      }
    });
  }

  return (
    <Card className={cx("overflow-hidden transition-opacity", pending && "opacity-60")}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 pt-3.5">
        <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-accent-text">
          <Icon size={14} /> {kind.label}
        </span>
        <RoleTag role={draft.owner_role} />
        <span className="ml-auto">
          <AgeBadge createdAt={draft.created_at} />
        </span>
      </div>
      <div className="px-4 pb-4 pt-2">
        <h3 className="text-[15px] font-semibold">{draft.title}</h3>
        <p className="mb-3 text-[12.5px] text-muted">
          {kind.where} · from {draft.why}
        </p>
        {editing ? (
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={Math.min(12, body.split("\n").length + 2)}
            autoFocus
            aria-label="Edit draft"
            className="w-full resize-y rounded-lg border border-accent bg-surface px-3.5 py-3 text-[13.5px] outline-none ring-4 ring-accent-soft"
          />
        ) : (
          <Preview draft={draft} body={body} />
        )}
        {error && <p className="mt-2 text-[13px] text-bad">{error}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-line bg-subtle/60 px-4 py-2.5">
        {canDecide ? (
          editing ? (
            <>
              <button
                type="button"
                disabled={pending}
                onClick={() => act("edited")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-[13px] font-medium text-on-accent hover:bg-accent-hover"
              >
                <Check size={14} /> Save and approve
              </button>
              <button
                type="button"
                onClick={() => {
                  setBody(draft.body);
                  setEditing(false);
                }}
                className="rounded-lg px-3 py-1.5 text-[13px] text-muted hover:bg-line/60 hover:text-text"
              >
                Cancel
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={pending}
                onClick={() => act("approved")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-[13px] font-medium text-on-accent hover:bg-accent-hover"
              >
                <Check size={14} /> Approve
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => setEditing(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-[13px] font-medium hover:border-line-strong"
              >
                <Pencil size={13} /> Edit
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => act("rejected")}
                className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] text-muted hover:bg-bad-soft hover:text-bad"
              >
                <X size={14} /> Reject
              </button>
            </>
          )
        ) : (
          <span className="text-[12.5px] text-faint">
            Only the {ROLES[draft.owner_role].title} can approve this.
          </span>
        )}
      </div>
    </Card>
  );
}
