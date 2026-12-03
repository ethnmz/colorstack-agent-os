import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "ColorStack Agent OS",
  description: "Officer workspace for TAMU ColorStack",
};

const NAV = [
  { href: "/", label: "This week" },
  { href: "/approvals", label: "Approvals" },
  { href: "/ask", label: "Ask" },
  { href: "/agents", label: "Agents" },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="shell">
          <aside className="sidebar">
            <div className="brand">
              Agent OS
              <small>TAMU ColorStack</small>
            </div>
            <nav className="nav">
              {NAV.map((item) => (
                <Link key={item.href} href={item.href}>
                  {item.label}
                </Link>
              ))}
            </nav>
          </aside>
          <main>{children}</main>
        </div>
      </body>
    </html>
  );
}
