"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Visit } from "@/lib/types";

type DashboardData = {
  stats: { students: number; inside: number; visits: number; completed: number };
  recent: Visit[];
};

function fmtTime(value: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    fetch("/api/stats", { cache: "no-store" })
      .then((r) => r.json())
      .then((r) => setData(r))
      .catch(() => setData(null));
  }, []);

  const cards = [
    ["Registered students", data?.stats.students ?? "—", "◎", "Shared in Upstash"],
    ["Currently inside", data?.stats.inside ?? "—", "↳", "Open visits"],
    ["Total visits", data?.stats.visits ?? "—", "≡", "Entry records"],
    ["Completed visits", data?.stats.completed ?? "—", "✓", "Entry + exit"],
  ];

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">Access control</div>
          <h1>Washroom dashboard</h1>
          <p>Register students, scan printed QR cards, track entry and exit, and trigger the ESP8266-controlled door.</p>
        </div>
        <Link className="btn primary large" href="/scan">▣ Scan student QR</Link>
      </div>

      <section className="stats-grid">
        {cards.map(([label, value, icon, foot]) => (
          <div className="stat-card" key={String(label)}>
            <div className="stat-top"><span>{label}</span><span className="stat-icon">{icon}</span></div>
            <div className="stat-number">{value}</div>
            <div className="stat-foot">{foot}</div>
          </div>
        ))}
      </section>

      <section className="grid-2">
        <div className="card">
          <div className="card-header">
            <div><h2>Recent attendance</h2><span className="muted" style={{ fontSize: 11 }}>Latest washroom visits</span></div>
            <Link className="btn secondary" href="/admin/attendance">View all</Link>
          </div>
          <div className="table-wrap">
            {!data ? <div className="loading">Loading dashboard…</div> : data.recent.length === 0 ? (
              <div className="empty"><div className="empty-mark">≡</div>No attendance records yet.</div>
            ) : (
              <table>
                <thead><tr><th>Student</th><th>Entry</th><th>Exit</th><th>Status</th></tr></thead>
                <tbody>
                  {data.recent.map((visit) => (
                    <tr key={visit.id}>
                      <td className="student-cell"><strong>{visit.student_name}</strong><span>{visit.student_number}</span></td>
                      <td>{fmtTime(visit.entered_at)}</td>
                      <td>{fmtTime(visit.exited_at)}</td>
                      <td><span className={visit.status === "inside" ? "badge green" : "badge gray"}><i className="dot" />{visit.status === "inside" ? "Inside" : "Completed"}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header"><div><h2>Quick actions</h2><span className="muted" style={{ fontSize: 11 }}>Common tasks</span></div></div>
          <div className="card-body quick-grid">
            <Link className="quick-card" href="/admin/register"><span className="quick-icon">+</span><div><strong>Register student</strong><span>Create a student and printable QR.</span></div></Link>
            <Link className="quick-card" href="/scan"><span className="quick-icon">▣</span><div><strong>Open scanner</strong><span>Validate a QR and unlock the door.</span></div></Link>
            <Link className="quick-card" href="/admin/inside"><span className="quick-icon">↳</span><div><strong>Who is inside?</strong><span>See students with open visits.</span></div></Link>
          </div>
        </div>
      </section>
    </div>
  );
}
