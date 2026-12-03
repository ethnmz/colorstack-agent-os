import type { ReactNode } from "react";
import { FlaskConical } from "lucide-react";
import { initials, ROLES } from "@/lib/roles";
import type { RoleKey } from "@/lib/types";

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

export function PageHeader({
  title,
  lead,
  sample,
  actions,
}: {
  title: string;
  lead?: ReactNode;
  sample?: boolean;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5">
          <h1 className="text-[22px] font-bold tracking-[-0.015em]">{title}</h1>
          {sample && <SampleBadge />}
        </div>
        {lead && <p className="mt-1 max-w-2xl text-muted">{lead}</p>}
      </div>
      {actions}
    </header>
  );
}

export function SampleBadge() {
  return (
    <span
      title="The backend doesn't serve this yet, so you're seeing sample data."
      className="inline-flex items-center gap-1 rounded-full border border-dashed border-line-strong px-2 py-0.5 text-[11px] font-medium text-muted"
    >
      <FlaskConical size={11} aria-hidden />
      Sample data
    </span>
  );
}

const TONES = {
  neutral: "bg-subtle text-muted",
  accent: "bg-accent-soft text-accent-text",
  ok: "bg-ok-soft text-ok",
  warn: "bg-warn-soft text-warn",
  bad: "bg-bad-soft text-bad",
  muted: "bg-transparent text-faint",
} as const;

export function Badge({
  tone = "neutral",
  children,
  className,
}: {
  tone?: keyof typeof TONES;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11.5px] font-medium",
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function RoleAvatar({ role, size = 28 }: { role: RoleKey | null; size?: number }) {
  const hue = role ? ROLES[role].hue : 0;
  const label = role ? initials(ROLES[role].title) : "All";
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        background: role ? `light-dark(oklch(0.93 0.04 ${hue}), oklch(0.32 0.07 ${hue}))` : "var(--subtle)",
        color: role ? `light-dark(oklch(0.42 0.12 ${hue}), oklch(0.85 0.09 ${hue}))` : "var(--muted)",
      }}
    >
      {label}
    </span>
  );
}

export function RoleTag({ role }: { role: RoleKey | null }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[12.5px] text-muted">
      <RoleAvatar role={role} size={18} />
      {role ? ROLES[role].title : "Everyone"}
    </span>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cx("rounded-2xl border border-line/70 bg-surface shadow-card", className)}>
      {children}
    </div>
  );
}

export function SectionTitle({ children, count }: { children: ReactNode; count?: number }) {
  return (
    <h2 className="mb-3.5 flex items-center gap-2 text-[17px] font-bold tracking-[-0.01em]">
      {children}
      {count !== undefined && <span className="text-[14px] font-normal text-faint">{count}</span>}
    </h2>
  );
}

/** Standard page padding inside the main column. */
export function Page({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return <div className={cx("px-4 py-7 md:px-10 md:py-9", wide ? "max-w-[1320px]" : "max-w-[1120px]")}>{children}</div>;
}

/** Full-width band with a rule under it, like the sections of the Control center reference. */
export function Band({ children, last }: { children: ReactNode; last?: boolean }) {
  return (
    <section className={cx(!last && "border-b border-line")}>
      <div className="max-w-[1320px] px-4 py-8 md:px-10 md:py-9">{children}</div>
    </section>
  );
}

export function EmptyState({
  icon,
  title,
  children,
}: {
  icon?: ReactNode;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line-strong px-6 py-12 text-center">
      {icon && <div className="mb-3 text-faint">{icon}</div>}
      <p className="font-medium">{title}</p>
      {children && <div className="mt-1 max-w-sm text-muted">{children}</div>}
    </div>
  );
}
