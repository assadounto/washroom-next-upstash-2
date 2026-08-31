"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const nav = [
  ["/admin", "Overview", "⌂"],
  ["/admin/students", "Students", "◎"],
  ["/admin/inside", "Inside", "↳"],
  ["/admin/attendance", "Attendance", "≡"],
] as const;

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const schoolName = process.env.NEXT_PUBLIC_SCHOOL_NAME || "Student Washroom Access";

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">W</div>
          <div>
            <strong>Washroom Access</strong>
            <span>{schoolName}</span>
          </div>
        </div>

        <div className="admin-mode-label">ADMIN MODE</div>

        <nav className="nav-list">
          {nav.map(([href, label, icon]) => {
            const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
            return (
              <Link className={active ? "nav-item active" : "nav-item"} href={href} key={href}>
                <span className="nav-icon">{icon}</span>
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <Link className="sidebar-register" href="/admin/register">+ Register student</Link>
        <Link className="sidebar-public" href="/scan">▣ Open public scanner</Link>
        <form action="/api/admin/logout" method="post" className="logout-form">
          <button type="submit" className="sidebar-logout">Sign out</button>
        </form>
        <div className="sidebar-note">Next.js · Upstash · ESP8266</div>
      </aside>

      <main className="main-content">
        <header className="mobile-header">
          <div className="brand-mark small">W</div>
          <div>
            <strong>Admin panel</strong>
            <span>{schoolName}</span>
          </div>
          <Link className="mini-public-action" href="/scan">▣</Link>
          <Link className="mini-action" href="/admin/register">+</Link>
        </header>
        {children}
      </main>

      <nav className="mobile-nav admin-mobile-nav">
        {nav.map(([href, label, icon]) => {
          const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
          return (
            <Link className={active ? "mobile-nav-item active" : "mobile-nav-item"} href={href} key={href}>
              <span>{icon}</span>
              <small>{label}</small>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
