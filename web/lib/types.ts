// Shapes the web app expects from the backend. They mirror db/migrations/0001_init.sql.

export type RoleKey =
  | "chief_of_staff"
  | "president"
  | "vice_president"
  | "secretary"
  | "treasurer"
  | "outreach_chair"
  | "communications_chair"
  | "tech_chair";

export type Agent = {
  key: RoleKey;
  title: string;
  owns: string[];
  tools: string[];
};

export type ItemType = "decision" | "event" | "task" | "follow_up";
export type ItemStatus = "open" | "done" | "dropped";

export type Item = {
  id: string;
  type: ItemType;
  text: string;
  owner_role: RoleKey | null; // null = everyone
  owner_name: string | null;
  co_owner_role?: RoleKey | null; // set when the chief of staff flags a task that needs two officers
  due_on: string | null; // ISO date
  status: ItemStatus;
  starts_at?: string | null; // events only
  location?: string | null; // events only
  notion_url?: string | null;
};

export type Meeting = {
  id: string;
  title: string;
  held_on: string;
  notion_url: string | null;
  processed_at: string | null;
};

export type ThisWeek = {
  meeting: Meeting | null;
  items: Item[];
};

export type DraftKind =
  | "calendar_event"
  | "notion_row"
  | "announcement"
  | "instagram_caption"
  | "email_reply"
  | "attendance"
  | "poll";

export type DraftStatus = "pending" | "approved" | "rejected" | "shipped" | "failed";

export type Draft = {
  id: string;
  kind: DraftKind;
  owner_role: RoleKey;
  title: string; // short label, e.g. "LeetRooms #4 announcement"
  why: string; // where the draft came from, e.g. "Fall 26 #12: Tech Chair to post LeetRooms"
  target: Record<string, string>; // where it will be written, e.g. { channel: "#announcements" }
  body: string; // the editable text: announcement, caption, email body
  fields?: Record<string, string>; // structured extras: date, time, room, recipients
  status: DraftStatus;
  created_at: string;
};

export type Source = {
  title: string;
  source: "notion" | "gmail" | "calendar" | "discord" | "drive";
  url: string | null;
  snippet?: string;
};

export type Answer = {
  question: string;
  answer: string;
  sources: Source[];
};

export type Alert = {
  id: string;
  kind: "approval" | "nudge" | "escalation" | "inbox";
  text: string;
  href: string;
  at: string;
  read: boolean;
};

export type AgentActivity = {
  at: string;
  action: string;
};

/** Every read returns where its data came from, so the UI can label sample data honestly. */
export type Loaded<T> = { data: T; sample: boolean };

/** Drafts per day, for the Overview chart. */
export type DailyActivity = {
  date: string; // YYYY-MM-DD
  shipped: number;
  waiting: number;
  rejected: number;
};

/** One row of audit_log, as the Recent activity screen shows it. */
export type AuditEntry = {
  id: string;
  at: string;
  actor: RoleKey;
  action: string;
  detail?: string;
  model?: string | null;
  cost_usd?: number | null;
};

/** Sync state of one club account the agents read from or write to. */
export type Connection = {
  service: "notion" | "gmail" | "calendar" | "drive" | "stack";
  label: string;
  status: "ok" | "stale" | "error" | "not_connected";
  last_sync_at: string | null;
  note?: string;
};
