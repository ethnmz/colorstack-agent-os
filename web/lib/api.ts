// Server-side calls to the Python backend. The API key never reaches the browser.
const API_URL = process.env.AGENT_OS_API_URL ?? "http://localhost:8000";
const API_KEY = process.env.AGENT_OS_API_KEY ?? "";

export type Agent = {
  key: string;
  title: string;
  owns: string[];
  tools: string[];
};

export async function getAgents(): Promise<Agent[] | null> {
  try {
    const res = await fetch(`${API_URL}/api/agents`, {
      headers: { "x-api-key": API_KEY },
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as Agent[];
  } catch {
    return null; // backend not running yet
  }
}
