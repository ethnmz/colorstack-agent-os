import { CheckCircle2, Circle, MapPin, Users } from "lucide-react";
import { dueLabel, formatDay, formatTime } from "@/lib/format";
import { ROLES } from "@/lib/roles";
import type { Item } from "@/lib/types";
import { Badge, Card, RoleTag, cx } from "./ui";

export function TaskRow({ item, showOwner }: { item: Item; showOwner?: boolean }) {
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

export function EventsCard({ events }: { events: Item[] }) {
  return (
    <Card>
      <ul className="divide-y divide-line">
        {events.map((e) => (
          <li key={e.id} className="flex gap-3 px-4 py-3">
            <div className="flex w-11 shrink-0 flex-col items-center self-start rounded-xl bg-accent-soft py-1 text-accent-text">
              <span className="text-[10.5px] font-semibold uppercase">{formatDay(e.starts_at!).split(",")[0]}</span>
              <span className="text-[17px] font-semibold leading-tight">{formatDay(e.starts_at!).split(" ").pop()}</span>
            </div>
            <div className="min-w-0">
              <p className="font-medium leading-snug text-text">{e.text}</p>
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
  );
}
