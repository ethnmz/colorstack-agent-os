import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { AlertsBell } from "@/components/AlertsBell";
import { Breadcrumbs, MobileTabBar, SidebarNav } from "@/components/Nav";
import { RoleSwitcher } from "@/components/RoleSwitcher";
import { SearchPalette } from "@/components/SearchPalette";
import { getAlerts, getDrafts } from "@/lib/api";
import { currentRole } from "@/lib/session";
import "./globals.css";

// Inter with its optical-size axis, so headings and big numbers get the Display cut.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", axes: ["opsz"] });

export const metadata: Metadata = {
  title: { default: "Agent OS", template: "%s · Agent OS" },
  description: "Officer workspace for TAMU ColorStack",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f6f8" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1014" },
  ],
};

function Logo() {
  return (
    <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-text text-[12.5px] font-bold tracking-tight text-surface">
      CS
    </span>
  );
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const role = await currentRole();
  const [drafts, alerts] = await Promise.all([getDrafts(), getAlerts(role)]);
  const pendingCount = drafts.data.filter((d) => d.status === "pending" && d.owner_role === role).length;

  return (
    <html lang="en" className={inter.variable}>
      <body>
        <div className="canvas-wash md:grid md:min-h-screen md:grid-cols-[272px_1fr]">
          <aside className="glass sticky top-0 z-20 hidden h-screen flex-col px-4 pb-4 pt-5 md:flex">
            <div className="mb-7 flex items-center gap-2.5 px-2.5">
              <Logo />
              <div className="leading-tight">
                <div className="text-[15px] font-semibold text-text">Agent OS</div>
                <div className="text-[12px] text-muted">TAMU ColorStack</div>
              </div>
            </div>
            <div className="-mx-1 flex-1 overflow-y-auto px-1">
              <SidebarNav pendingCount={pendingCount} />
            </div>
            <div className="pt-3">
              <RoleSwitcher role={role} />
            </div>
          </aside>

          <div className="flex min-h-screen min-w-0 flex-col bg-bg">
            <header className="sticky top-0 z-10 flex h-[60px] shrink-0 items-center justify-between gap-4 border-b border-line bg-bg/90 px-4 backdrop-blur md:px-8">
              <div className="flex min-w-0 items-center gap-3">
                <span className="md:hidden">
                  <Logo />
                </span>
                <Breadcrumbs />
              </div>
              <div className="flex items-center gap-2">
                <AlertsBell alerts={alerts.data} align="right" />
                <span className="md:hidden">
                  <RoleSwitcher role={role} compact />
                </span>
              </div>
            </header>
            <main className="w-full flex-1 pb-28 md:pb-16">{children}</main>
          </div>
        </div>
        <MobileTabBar pendingCount={pendingCount} />
        <SearchPalette />
      </body>
    </html>
  );
}
