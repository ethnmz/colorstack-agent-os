// Server-side calls to the Python backend. The API key never reaches the browser.
//
// Each read tries the backend first. Until an endpoint exists (404) or while the
// backend is not running, it falls back to sample data from fixtures.ts and says so
// with `sample: true`, which the UI shows as a "Sample data" label.
import "server-only";
import {
  sampleActivity,
  sampleAudit,
  sampleConnections,
  sampleDailyActivity,
  sampleAlerts,
  sampleAnswer,
  sampleDrafts,
  sampleThisWeek,
} from "./fixtures";
import type {
  Agent,
  AgentActivity,
  Alert,
  Answer,
  AuditEntry,
  Connection,
  DailyActivity,
  Draft,
  Loaded,
  RoleKey,
  ThisWeek,
} from "./types";

const API_URL = process.env.AGENT_OS_API_URL ?? "http://localhost:8000";
const API_KEY = process.env.AGENT_OS_API_KEY ?? "";

class NotAvailable extends Error {}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { "x-api-key": API_KEY, "content-type": "application/json", ...init?.headers },
      cache: "no-store",
    });
  } catch {
    throw new NotAvailable("backend not running");
  }
  if (res.status === 404 || res.status === 405) throw new NotAvailable(`${path} not built yet`);
  if (!res.ok) throw new Error(`${init?.method ?? "GET"} ${path} failed: ${res.status}`);
  return (await res.json()) as T;
}

async function load<T>(path: string, fallback: () => T): Promise<Loaded<T>> {
  try {
    return { data: await call<T>(path), sample: false };
  } catch (err) {
    if (err instanceof NotAvailable) return { data: fallback(), sample: true };
    throw err;
  }
}

// Sample-mode decisions live in memory so approving a draft sticks while you click around.
const sampleDecisions = new Map<string, { status: Draft["status"]; body?: string }>();

function applySampleDecisions(drafts: Draft[]): Draft[] {
  return drafts.map((d) => {
    const decided = sampleDecisions.get(d.id);
    return decided ? { ...d, status: decided.status, body: decided.body ?? d.body } : d;
  });
}

// Reads ---------------------------------------------------------------------

/** Returns null when the backend can't be reached. Agents is live from week 1. */
export async function getAgents(): Promise<Agent[] | null> {
  try {
    return await call<Agent[]>("/api/agents");
  } catch {
    return null;
  }
}

export function getThisWeek(): Promise<Loaded<ThisWeek>> {
  return load("/api/this-week", sampleThisWeek);
}

export async function getDrafts(): Promise<Loaded<Draft[]>> {
  const loaded = await load("/api/drafts?status=pending", sampleDrafts);
  if (!loaded.sample) return loaded;
  return { ...loaded, data: applySampleDecisions(loaded.data) };
}

export function getAlerts(role: RoleKey): Promise<Loaded<Alert[]>> {
  return load(`/api/alerts?role=${role}`, sampleAlerts);
}

export function getAgentActivity(role: RoleKey): Promise<Loaded<AgentActivity[]>> {
  return load(`/api/agents/${role}/activity`, () => sampleActivity(role));
}

export function getDailyActivity(days = 90): Promise<Loaded<DailyActivity[]>> {
  return load(`/api/activity/daily?days=${days}`, () => sampleDailyActivity(days));
}

export function getAudit(): Promise<Loaded<AuditEntry[]>> {
  return load("/api/audit?limit=50", sampleAudit);
}

export function getConnections(): Promise<Loaded<Connection[]>> {
  return load("/api/connections", sampleConnections);
}

// Writes --------------------------------------------------------------------

export type Decision = "approved" | "edited" | "rejected";

export async function decideDraft(
  id: string,
  decision: Decision,
  actingRole: RoleKey,
  editedBody?: string,
): Promise<{ sample: boolean }> {
  try {
    await call(`/api/drafts/${id}/decision`, {
      method: "POST",
      body: JSON.stringify({ decision, acting_role: actingRole, edited_body: editedBody ?? null }),
    });
    return { sample: false };
  } catch (err) {
    if (!(err instanceof NotAvailable)) throw err;
    sampleDecisions.set(id, {
      status: decision === "rejected" ? "rejected" : "approved",
      body: editedBody,
    });
    return { sample: true };
  }
}

export async function ask(question: string): Promise<Loaded<Answer>> {
  try {
    const data = await call<Answer>("/api/ask", {
      method: "POST",
      body: JSON.stringify({ question }),
    });
    return { data, sample: false };
  } catch (err) {
    if (err instanceof NotAvailable) return { data: sampleAnswer(question), sample: true };
    throw err;
  }
}
