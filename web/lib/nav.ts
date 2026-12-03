import { OFFICER_KEYS, ROLES } from "./roles";

export type NavLeaf = { href: string; label: string };

export const CONTROL_CENTER: NavLeaf[] = [
  { href: "/", label: "Overview" },
  { href: "/week", label: "This week" },
  { href: "/approvals", label: "Pending approvals" },
  { href: "/activity", label: "Recent activity" },
];

export const AGENT_LINKS: NavLeaf[] = [
  { href: "/agents", label: "All agents" },
  { href: "/agents/chief_of_staff", label: ROLES.chief_of_staff.title },
  ...OFFICER_KEYS.map((k) => ({ href: `/agents/${k}`, label: ROLES[k].title })),
];

/** Breadcrumb trail for the top bar, e.g. ["Control center", "Overview"]. */
export function crumbsFor(pathname: string): string[] {
  const cc = CONTROL_CENTER.find((l) => l.href === pathname);
  if (cc) return ["Control center", cc.label];
  if (pathname === "/ask") return ["Ask"];
  if (pathname === "/agents") return ["Agents", "All agents"];
  const agent = AGENT_LINKS.find((l) => l.href === pathname);
  if (agent) return ["Agents", agent.label];
  return ["Agent OS"];
}

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href;
}
