"use client";

import { useTransition } from "react";
import { ChevronsUpDown } from "lucide-react";
import { switchRole } from "@/app/actions";
import { OFFICER_KEYS, ROLES } from "@/lib/roles";
import type { RoleKey } from "@/lib/types";
import { RoleAvatar } from "./ui";

/** Stand-in for Google sign-in (week 5): pick which officer you're viewing as. */
export function RoleSwitcher({ role, compact = false }: { role: RoleKey; compact?: boolean }) {
  const [pending, start] = useTransition();
  return (
    <label
      className={
        compact
          ? "relative flex items-center"
          : "relative flex items-center gap-2.5 rounded-lg border border-line bg-surface px-2.5 py-2 shadow-card hover:border-line-strong"
      }
      style={{ opacity: pending ? 0.6 : 1 }}
    >
      <RoleAvatar role={role} size={compact ? 30 : 28} />
      {!compact && (
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block text-[11px] text-faint">Viewing as</span>
          <span className="block truncate text-[13.5px] font-medium">{ROLES[role].title}</span>
        </span>
      )}
      {!compact && <ChevronsUpDown size={14} className="text-faint" />}
      <select
        aria-label="Viewing as officer"
        value={role}
        onChange={(e) => start(() => switchRole(e.target.value))}
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        {OFFICER_KEYS.map((key) => (
          <option key={key} value={key}>
            {ROLES[key].title}
          </option>
        ))}
      </select>
    </label>
  );
}
