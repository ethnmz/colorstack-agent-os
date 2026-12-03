import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { AlertsBell } from "@/components/AlertsBell";
import { MobileTabBar, SidebarNav } from "@/components/Nav";
import { RoleSwitcher } from "@/components/RoleSwitcher";
import { getAlerts, getDrafts } from "@/lib/api";
import { currentRole } from "@/lib/session";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: { default: "Agent OS", template: "%s · Agent OS" },
  description: "Officer workspace for TAMU ColorStack",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f4f2" },
    { media: "(prefers-color-scheme: dark)", color: "#1f1f1d" },
  ],
};

function Logo() {
  return (
    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-[13px] font-bold text-on-accent">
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
        <div className="md:grid md:min-h-screen md:grid-cols-[232px_1fr]">
          <aside className="sticky top-0 hidden h-screen flex-col border-r border-line bg-subtle px-3 py-4 md:flex">
            <div className="mb-6 flex items-center justify-between px-1.5">
              <div className="flex items-center gap-2.5">
                <Logo />
                <div className="leading-tight">
                  <div className="text-[14px] font-semibold">Agent OS</div>
                  <div className="text-[11.5px] text-faint">TAMU ColorStack</div>
                </div>
              </div>
              <AlertsBell alerts={alerts.data} />
            </div>
            <SidebarNav pendingCount={pendingCount} />
            <div className="mt-auto">
              <RoleSwitcher role={role} />
            </div>
          </aside>

          <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-subtle/95 px-4 py-2.5 backdrop-blur md:hidden">
            <div className="flex items-center gap-2.5">
              <Logo />
              <span className="text-[15px] font-semibold">Agent OS</span>
            </div>
            <div className="flex items-center gap-2">
              <AlertsBell alerts={alerts.data} align="right" />
              <RoleSwitcher role={role} compact />
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1040px] px-4 pb-28 pt-6 md:px-10 md:pb-16 md:pt-10">
            {children}
          </main>
        </div>
        <MobileTabBar pendingCount={pendingCount} />
      </body>
    </html>
  );
}
