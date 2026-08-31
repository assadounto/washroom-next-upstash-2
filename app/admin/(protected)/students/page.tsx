"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Student } from "@/lib/types";

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[] | null>(null);
  const [query, setQuery] = useState("");

  async function load() {
    const data = await fetch("/api/students", { cache: "no-store" }).then((r) => r.json());
    setStudents(data.students || []);
  }
  useEffect(() => { load(); }, []);

  async function toggle(id: string) {
    await fetch(`/api/students/${id}/toggle`, { method: "POST" });
    await load();
  }

  const filtered = (students || []).filter((s) => `${s.name} ${s.student_number} ${s.department}`.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="page">
      <div className="page-heading">
        <div><div className="eyebrow">Registry</div><h1>Students</h1><p>Every registered student has a private QR token. Disable access at any time without reprinting the card.</p></div>
        <Link className="btn primary" href="/admin/register">+ Register student</Link>
      </div>

      <div className="card">
        <div className="card-header">
          <div><h2>Student registry</h2><span className="muted" style={{ fontSize: 11 }}>{students ? `${students.length} registered` : "Loading…"}</span></div>
          <input aria-label="Search students" placeholder="Search students…" value={query} onChange={(e) => setQuery(e.target.value)} style={{ border: "1px solid var(--line)", borderRadius: 11, padding: "9px 12px", width: 220, outline: "none" }} />
        </div>
        <div className="table-wrap">
          {!students ? <div className="loading">Loading students…</div> : filtered.length === 0 ? (
            <div className="empty"><div className="empty-mark">◎</div>No matching students.</div>
          ) : (
            <table>
              <thead><tr><th>Student</th><th>Department</th><th>Status</th><th>Registered</th><th /></tr></thead>
              <tbody>{filtered.map((student) => (
                <tr key={student.id}>
                  <td className="student-cell"><strong>{student.name}</strong><span>{student.student_number}</span></td>
                  <td>{student.department || "—"}</td>
                  <td><span className={student.active ? "badge green" : "badge red"}><i className="dot" />{student.active ? "Active" : "Disabled"}</span></td>
                  <td>{new Date(student.created_at).toLocaleDateString()}</td>
                  <td style={{ textAlign: "right" }}><Link className="btn secondary" href={`/admin/students/${student.id}`}>QR / Details</Link> <button className={student.active ? "btn danger" : "btn secondary"} onClick={() => toggle(student.id)}>{student.active ? "Disable" : "Enable"}</button></td>
                </tr>
              ))}</tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
