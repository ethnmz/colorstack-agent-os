"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { ask, decideDraft, type Decision } from "@/lib/api";
import { isRoleKey } from "@/lib/roles";
import { currentRole, ROLE_COOKIE } from "@/lib/session";
import type { Answer } from "@/lib/types";

export async function switchRole(role: string) {
  if (!isRoleKey(role)) return;
  (await cookies()).set(ROLE_COOKIE, role, { path: "/", sameSite: "lax", httpOnly: true });
  revalidatePath("/", "layout");
}

export async function decide(id: string, decision: Decision, editedBody?: string) {
  const role = await currentRole();
  const result = await decideDraft(id, decision, role, editedBody);
  revalidatePath("/", "layout");
  return result;
}

export type AskState = { answer: Answer | null; sample: boolean; error: string | null };

export async function askQuestion(_prev: AskState, form: FormData): Promise<AskState> {
  const question = String(form.get("question") ?? "").trim();
  if (!question) return { answer: null, sample: false, error: null };
  try {
    const { data, sample } = await ask(question);
    return { answer: data, sample, error: null };
  } catch {
    return { answer: null, sample: false, error: "The backend couldn't answer that. Try again in a minute." };
  }
}
