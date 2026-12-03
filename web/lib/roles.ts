import type { RoleKey } from "./types";

// Titles must match the Notion Officers "Type" options and backend/app/roles.py exactly.
export const ROLES: Record<RoleKey, { title: string; short: string; hue: number }> = {
  chief_of_staff: { title: "Chief of Staff", short: "CoS", hue: 250 },
  president: { title: "President", short: "Pres", hue: 12 },
  vice_president: { title: "Vice President", short: "VP", hue: 330 },
  secretary: { title: "Secretary", short: "Sec", hue: 200 },
  treasurer: { title: "Treasurer", short: "Tres", hue: 150 },
  outreach_chair: { title: "Outreach Chair", short: "Out", hue: 40 },
  communications_chair: { title: "Communications Chair", short: "Comms", hue: 285 },
  tech_chair: { title: "Tech Chair", short: "Tech", hue: 175 },
};

export const OFFICER_KEYS = Object.keys(ROLES).filter((k) => k !== "chief_of_staff") as RoleKey[];

export function isRoleKey(value: string | undefined | null): value is RoleKey {
  return !!value && value in ROLES;
}

export function roleTitle(key: RoleKey | null | undefined): string {
  return key ? ROLES[key].title : "Everyone";
}

export function initials(title: string): string {
  return title
    .split(" ")
    .filter((w) => /^[A-Z]/.test(w)) // "Chief of Staff" -> CS
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}
