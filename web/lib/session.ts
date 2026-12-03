import "server-only";
import { cookies } from "next/headers";
import { isRoleKey } from "./roles";
import type { RoleKey } from "./types";

export const ROLE_COOKIE = "agentos_role";

/**
 * The officer role you're viewing as. Until Google sign-in lands (week 5), this is a
 * cookie set from the role switcher in the sidebar. After sign-in it comes from the
 * officer's row in the officers table instead.
 */
export async function currentRole(): Promise<RoleKey> {
  const value = (await cookies()).get(ROLE_COOKIE)?.value;
  return isRoleKey(value) ? value : "secretary";
}
