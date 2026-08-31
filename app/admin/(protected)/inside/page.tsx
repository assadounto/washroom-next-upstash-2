"use client";

import { useEffect, useState } from "react";
import type { Student, Visit } from "@/lib/types";

type InsideRow = { student: Student; visit: Visit };

export default function InsidePage() {
  const [rows, setRows] = useState<InsideRow[] | null>(null);
  useEffect(() => {
    const load = () => fetch("/api/inside", { cache: "no-store" }).then((r) => r.json()).then((d) => setRows(d.inside || []));
    load(); const timer = setInterval(load, 10000); return () => clearInterval(timer);
  }, []);

  return (
    <div className="page">
      <div className="page-heading"><div><div className="eyebrow">Live state</div><h1>Currently inside</h1><p>A student remains here until their next valid QR scan records an exit.</p></div><span className="badge green"><i className="dot" />Auto refresh · 10s</span></div>
      {!rows ? <div className="card loading">Loading current state…</div> : rows.length === 0 ? <div className="card empty"><div className="empty-mark">✓</div>No students are currently marked inside.</div> : (
        <div className="inside-list">{rows.map(({ student, visit }) => {
          const initials = student.name.split(/\s+/).slice(0,2).map((x) => x[0]).join("").toUpperCase();
          return <div className="inside-card" key={student.id}><div className="inside-top"><div className="avatar">{initials}</div><div className="student-cell"><strong>{student.name}</strong><span>{student.student_number}</span></div></div><div className="inside-time"><span>Entered</span><strong>{new Date(visit.entered_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</strong></div></div>;
        })}</div>
      )}
    </div>
  );
}
