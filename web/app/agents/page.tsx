import { getAgents } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function Agents() {
  const agents = await getAgents();
  return (
    <>
      <h1>Agents</h1>
      <p className="lead">One agent per officer role, plus the chief of staff that routes work between them.</p>
      {agents === null ? (
        <div className="empty">
          Can&apos;t reach the backend. Start it with <code>uvicorn app.main:app --reload</code> and
          set <code>AGENT_OS_API_URL</code>.
        </div>
      ) : (
        <div className="grid">
          {agents.map((agent) => (
            <section className="card" key={agent.key}>
              <h2>{agent.title}</h2>
              <ul>
                {agent.owns.map((job) => (
                  <li key={job}>{job}</li>
                ))}
              </ul>
              {agent.tools.map((tool) => (
                <span className="chip" key={tool}>
                  {tool}
                </span>
              ))}
            </section>
          ))}
        </div>
      )}
    </>
  );
}
