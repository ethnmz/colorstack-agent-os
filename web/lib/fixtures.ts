// Sample data shown until the backend serves these endpoints (weeks 2 to 6).
// Everything here is clearly labelled "Sample data" in the UI.
import type { AgentActivity, Alert, Answer, AuditEntry, Connection, DailyActivity, Draft, RoleKey, ThisWeek } from "./types";

const DAY = 86_400_000;
// `hour` is club time (College Station, UTC-6 in winter).
const iso = (offsetDays: number, hour = 12) => {
  const d = new Date(Date.now() + offsetDays * DAY);
  d.setUTCHours(hour + 6, 0, 0, 0);
  return d.toISOString();
};
const date = (offsetDays: number) => iso(offsetDays).slice(0, 10);
const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

export const sampleThisWeek = (): ThisWeek => ({
  meeting: {
    id: "m12",
    title: "Fall 26 #12 Officer Meeting",
    held_on: date(-2),
    notion_url: null,
    processed_at: hoursAgo(40),
  },
  items: [
    { id: "d1", type: "decision", text: "LeetRooms moves to Thursdays at 7 PM for the rest of the semester.", owner_role: null, owner_name: null, due_on: null, status: "open" },
    { id: "d2", type: "decision", text: "Spring kickoff budget capped at $400, food included.", owner_role: "treasurer", owner_name: null, due_on: null, status: "open" },
    { id: "d3", type: "decision", text: "Hackathon applications stay open until 80% of registered hackers are students (MLH rule).", owner_role: "president", owner_name: null, due_on: null, status: "open" },

    { id: "e1", type: "event", text: "LeetRooms #4", owner_role: "tech_chair", owner_name: null, due_on: null, status: "open", starts_at: iso(2, 19), location: "Peterson 104" },
    { id: "e2", type: "event", text: "Resume review night with partner engineers", owner_role: "outreach_chair", owner_name: null, due_on: null, status: "open", starts_at: iso(5, 18), location: "Zachry 222" },
    { id: "e3", type: "event", text: "End-of-semester social", owner_role: "secretary", owner_name: null, due_on: null, status: "open", starts_at: iso(9, 18), location: "Room TBD" },

    { id: "t1", type: "task", text: "Book Peterson 104 for every Thursday LeetRooms through finals", owner_role: "tech_chair", owner_name: null, due_on: date(1), status: "open" },
    { id: "t2", type: "task", text: "Submit the venue form for the end-of-semester social", owner_role: "president", owner_name: null, co_owner_role: "secretary", due_on: date(-1), status: "open" },
    { id: "t3", type: "task", text: "Send the funding request email for spring kickoff", owner_role: "treasurer", owner_name: null, due_on: date(3), status: "open" },
    { id: "t4", type: "task", text: "Post the resume review flyer and QR code", owner_role: "communications_chair", owner_name: null, due_on: date(2), status: "open" },
    { id: "t5", type: "task", text: "Confirm two partner engineers for resume review night", owner_role: "outreach_chair", owner_name: null, due_on: date(2), status: "open" },
    { id: "t6", type: "task", text: "Clean up old Discord channels from Fall 25", owner_role: "secretary", owner_name: null, due_on: date(6), status: "open" },
    { id: "t7", type: "task", text: "Start the national re-affiliation form", owner_role: "president", owner_name: null, due_on: date(8), status: "open" },
    { id: "t8", type: "task", text: "Draft the LeetRooms #4 problem set", owner_role: "tech_chair", owner_name: null, due_on: date(1), status: "done" },
    { id: "t9", type: "task", text: "Reimburse pizza for LeetRooms #3", owner_role: "treasurer", owner_name: null, due_on: date(-3), status: "done" },
    { id: "t10", type: "task", text: "Line up a backup speaker for the social", owner_role: "vice_president", owner_name: null, due_on: date(4), status: "open" },

    { id: "f1", type: "follow_up", text: "Check whether the Northwind contact still owns our partnership after the reorg", owner_role: "outreach_chair", owner_name: null, due_on: date(4), status: "open" },
    { id: "f2", type: "follow_up", text: "Move the Canva account off a personal login onto the club Gmail", owner_role: "communications_chair", owner_name: null, due_on: date(7), status: "open" },
  ],
});

export const sampleDrafts = (): Draft[] => [
  {
    id: "dr1",
    kind: "announcement",
    owner_role: "tech_chair",
    title: "LeetRooms #4 announcement",
    why: "Fall 26 #12: LeetRooms moves to Thursdays",
    target: { channel: "#announcements", when: "Tomorrow, 10:00 AM" },
    body:
      "LeetRooms #4 is this Thursday at 7 PM in Peterson 104! 🧠\n\nWe're doing sliding window problems, beginner friendly, and there's pizza. Bring a laptop and a friend.\n\nFrom now on LeetRooms is every Thursday at 7.",
    status: "pending",
    created_at: hoursAgo(5),
  },
  {
    id: "dr2",
    kind: "calendar_event",
    owner_role: "tech_chair",
    title: "LeetRooms #4",
    why: "Fall 26 #12: LeetRooms moves to Thursdays",
    target: { calendar: "ColorStack TAMU" },
    body: "Weekly LeetCode practice. Sliding window problems this week. Pizza provided.",
    fields: { Date: "Thursday", Time: "7:00 to 8:30 PM", Location: "Peterson 104" },
    status: "pending",
    created_at: hoursAgo(5),
  },
  {
    id: "dr3",
    kind: "email_reply",
    owner_role: "outreach_chair",
    title: "Reply to Northwind Labs about resume review night",
    why: "Inbox: unanswered for 3 days",
    target: { to: "University recruiting, Northwind Labs", thread: "Re: Resume review volunteers" },
    body:
      "Hi Jordan,\n\nThanks for offering two engineers for our resume review night! It's next Monday from 6 to 8 PM in Zachry 222. We'll have about 40 members, and we'll send a short guide on what we're looking for by Friday.\n\nCould you share the names of the two volunteers so we can add them to the event page?\n\nBest,\nOutreach Chair, ColorStack at Texas A&M",
    status: "pending",
    created_at: hoursAgo(30),
  },
  {
    id: "dr4",
    kind: "instagram_caption",
    owner_role: "communications_chair",
    title: "Resume review night post",
    why: "Fall 26 #12: promote resume review night",
    target: { account: "@colorstack.tamu" },
    body:
      "Your resume, reviewed by real engineers. 📝\n\nResume review night is Monday at 6 PM in Zachry 222 with engineers from our partner companies. Bring a printed copy or your laptop.\n\n#ColorStack #TAMU #TechCareers",
    status: "pending",
    created_at: hoursAgo(52),
  },
  {
    id: "dr5",
    kind: "notion_row",
    owner_role: "president",
    title: "Venue form task for the social",
    why: "Fall 26 #12: President and Secretary own the venue form",
    target: { database: "Tasks" },
    body: "Submit the venue form for the end-of-semester social.",
    fields: { Owner: "President, Secretary", Due: "Yesterday", Status: "Not started" },
    status: "pending",
    created_at: hoursAgo(20),
  },
  {
    id: "dr6",
    kind: "poll",
    owner_role: "secretary",
    title: "Social date poll",
    why: "Fall 26 #12: pick a date for the social",
    target: { channel: "#general" },
    body: "Which night works best for the end-of-semester social?",
    fields: { Options: "Thu Dec 10 · Fri Dec 11 · Sat Dec 12", Closes: "In 2 days" },
    status: "pending",
    created_at: hoursAgo(3),
  },
];

export const sampleAlerts = (): Alert[] => [
  { id: "a1", kind: "approval", text: "2 new drafts for Tech Chair", href: "/approvals", at: hoursAgo(5), read: false },
  { id: "a2", kind: "escalation", text: "Instagram post waited 48 hours. The president was told.", href: "/approvals", at: hoursAgo(4), read: false },
  { id: "a3", kind: "inbox", text: "Northwind Labs thread unanswered for 3 days", href: "/approvals", at: hoursAgo(30), read: true },
  { id: "a4", kind: "nudge", text: "Venue form is past due", href: "/", at: hoursAgo(20), read: true },
];

export const sampleActivity = (role: RoleKey): AgentActivity[] => [
  { at: hoursAgo(3), action: role === "chief_of_staff" ? "Routed 16 items from Fall 26 #12" : "Drafted 2 items from Fall 26 #12" },
  { at: hoursAgo(20), action: "Read 4 new Notion pages into memory" },
  { at: hoursAgo(44), action: "Approved draft shipped to Google Calendar" },
  { at: hoursAgo(70), action: "Nudged about an approval waiting 24 hours" },
];

export const SUGGESTED_QUESTIONS = [
  "Who is our contact at Northwind Labs?",
  "What did we decide about LeetRooms?",
  "Which account holds the Canva login?",
  "What are the MLH rules for our hackathon?",
];

export function sampleAnswer(question: string): Answer {
  return {
    question,
    answer:
      "This is sample data, so it can't answer yet. Once Ask is live (week 6), the chief of staff searches the club memory (Notion, the club Gmail, Calendar and Drive) and answers with links to every source it used, like the ones below.",
    sources: [
      { title: "Fall 26 #12 Officer Meeting", source: "notion", url: null, snippet: "LeetRooms moves to Thursdays at 7 PM…" },
      { title: "Re: Resume review volunteers", source: "gmail", url: null, snippet: "Happy to send two engineers…" },
    ],
  };
}

// Small seeded random so the sample chart looks the same on every load.
function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

export const sampleDailyActivity = (days = 90): DailyActivity[] => {
  const rand = seeded(24);
  return Array.from({ length: days }, (_, i) => {
    const day = date(i - days + 1);
    const weekday = new Date(`${day}T12:00:00Z`).getUTCDay();
    // Meetings are on Sundays, so drafts spike Sunday to Tuesday.
    const busy = weekday <= 2 ? 2.4 : 1;
    const shipped = Math.max(1, Math.round(rand() * 4 * busy));
    const waiting = rand() < 0.22 ? Math.round(1 + rand() * 2 * busy) : 0;
    const rejected = rand() < 0.4 ? Math.round(1 + rand() * 1.5) : 0;
    return { date: day, shipped, waiting, rejected };
  });
};

export const sampleAudit = (): AuditEntry[] => [
  { id: "l1", at: hoursAgo(0.4), actor: "chief_of_staff", action: "Drafted a Discord poll", detail: "Social date poll for the Secretary", model: "claude-sonnet-5-5", cost_usd: 0.0031 },
  { id: "l2", at: hoursAgo(3), actor: "secretary", action: "Approved a calendar event", detail: "LeetRooms #4, Peterson 104" },
  { id: "l3", at: hoursAgo(3.1), actor: "tech_chair", action: "Shipped to Google Calendar", detail: "LeetRooms #4" },
  { id: "l4", at: hoursAgo(4), actor: "chief_of_staff", action: "Told the president", detail: "Resume review post waited 48 hours" },
  { id: "l5", at: hoursAgo(5), actor: "tech_chair", action: "Drafted a Discord announcement", detail: "LeetRooms #4 announcement", model: "claude-sonnet-5-5", cost_usd: 0.0042 },
  { id: "l6", at: hoursAgo(20), actor: "president", action: "Edited and approved a Notion entry", detail: "Venue form task" },
  { id: "l7", at: hoursAgo(26), actor: "outreach_chair", action: "Flagged an inbox thread", detail: "Northwind Labs, unanswered 3 days" },
  { id: "l8", at: hoursAgo(30), actor: "outreach_chair", action: "Drafted an email reply", detail: "Re: Resume review volunteers", model: "claude-sonnet-5-5", cost_usd: 0.0058 },
  { id: "l9", at: hoursAgo(40), actor: "chief_of_staff", action: "Processed a meeting", detail: "Fall 26 #12: 3 decisions, 3 events, 10 tasks, 2 follow-ups", model: "claude-opus-5-5", cost_usd: 0.0412 },
  { id: "l10", at: hoursAgo(41), actor: "chief_of_staff", action: "Read new pages into memory", detail: "4 Notion pages, 12 emails" },
  { id: "l11", at: hoursAgo(70), actor: "treasurer", action: "Rejected a funding email draft", detail: "Spring kickoff request" },
];

export const sampleConnections = (): Connection[] => [
  { service: "notion", label: "Notion", status: "ok", last_sync_at: hoursAgo(0.2) },
  { service: "calendar", label: "Google Calendar", status: "ok", last_sync_at: hoursAgo(0.5) },
  { service: "gmail", label: "Club Gmail", status: "stale", last_sync_at: hoursAgo(7), note: "Last sync 7 hours ago" },
  { service: "stack", label: "Stack bot", status: "not_connected", last_sync_at: null, note: "Bridge arrives in week 4" },
];
