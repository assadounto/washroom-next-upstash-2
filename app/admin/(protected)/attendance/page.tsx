"use client";

import { useEffect, useState } from "react";
import type { Visit } from "@/lib/types";

function dt(value: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function visitDuration(v: Visit) {
  if (!v.exited_at) return "—";
  const seconds = Math.max(0, Math.round((Date.parse(v.exited_at) - Date.parse(v.entered_at)) / 1000));
  const mins = Math.floor(seconds / 60);
  return mins < 1 ? `${seconds}s` : `${mins} min`;
}

export default function AttendancePage() {
  const [visits, setVisits] = useState<Visit[] | null>(null);
  useEffect(() => { fetch("/api/attendance?limit=200", { cache: "no-store" }).then((r) => r.json()).then((d) => setVisits(d.visits || [])); }, []);

  return (
    <div className="page">
      <div className="page-heading"><div><div className="eyebrow">Records</div><h1>Attendance history</h1><p>Each visit begins at the student's entry scan and is completed when the same student scans again to leave.</p></div></div>
      <div className="card"><div className="card-header"><div><h2>Washroom visits</h2><span className="muted" style={{ fontSize: 11 }}>{visits ? `${visits.length} recent records` : "Loading…"}</span></div></div>
        <div className="table-wrap">
          {!visits ? <div className="loading">Loading attendance…</div> : visits.length === 0 ? <div className="empty"><div className="empty-mark">≡</div>No visits recorded yet.</div> : (
            <table><thead><tr><th>Student</th><th>Device</th><th>Entered</th><th>Exited</th><th>Duration</th><th>Status</th></tr></thead>
              <tbody>{visits.map((v) => <tr key={v.id}><td className="student-cell"><strong>{v.student_name}</strong><span>{v.student_number}</span></td><td>{v.device_id}</td><td>{dt(v.entered_at)}</td><td>{dt(v.exited_at)}</td><td>{visitDuration(v)}</td><td><span className={v.status === "inside" ? "badge green" : "badge gray"}><i className="dot" />{v.status === "inside" ? "Inside" : "Completed"}</span></td></tr>)}</tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
