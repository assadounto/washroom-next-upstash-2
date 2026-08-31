"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import type { Student } from "@/lib/types";

export default function StudentDetailPage() {
  const params = useParams<{ id: string }>();
  const [student, setStudent] = useState<Student | null>(null);
  const [qrValue, setQrValue] = useState("");
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    fetch(`/api/students/${params.id}`, { cache: "no-store" }).then(async (r) => {
      if (!r.ok) { setMissing(true); return; }
      const data = await r.json(); setStudent(data.student); setQrValue(data.qr_value);
    });
  }, [params.id]);

  if (missing) return <div className="page"><div className="empty"><div className="empty-mark">!</div>Student not found.</div></div>;
  if (!student) return <div className="page"><div className="loading">Loading student…</div></div>;

  const initials = student.name.split(/\s+/).slice(0, 2).map((s) => s[0]).join("").toUpperCase();

  return (
    <div className="page">
      <div className="page-heading no-print">
        <div><div className="eyebrow">Student card</div><h1>{student.name}</h1><p>Use this QR on the student ID. Scanning it determines entry or exit and queues the door unlock.</p></div>
        <Link className="btn secondary" href="/admin/students">← Students</Link>
      </div>

      <div className="profile-layout">
        <div className="card no-print">
          <div className="card-header"><div className="profile-block"><div className="avatar">{initials}</div><div><h2>{student.name}</h2><span className="muted" style={{ fontSize: 12 }}>{student.student_number}</span></div></div><span className={student.active ? "badge green" : "badge red"}><i className="dot" />{student.active ? "Active" : "Disabled"}</span></div>
          <div className="card-body detail-list">
            <div className="detail-item"><span>Student number</span><strong>{student.student_number}</strong></div>
            <div className="detail-item"><span>Department</span><strong>{student.department || "Not specified"}</strong></div>
            <div className="detail-item"><span>Registered</span><strong>{new Date(student.created_at).toLocaleString()}</strong></div>
            <div className="detail-item"><span>Access</span><strong>{student.active ? "Allowed" : "Disabled"}</strong></div>
          </div>
        </div>

        <div className="card print-card">
          <div className="qr-card">
            <div className="eyebrow">Student washroom access</div>
            <h2>{student.name}</h2>
            <p className="muted" style={{ margin: "6px 0 0", fontSize: 12 }}>{student.student_number}</p>
            <div className="qr-frame"><QRCodeSVG value={qrValue} size={220} level="M" /></div>
            <div style={{ fontSize: 11, fontWeight: 800 }}>{student.department || "Student"}</div>
            <p className="qr-code-text">{qrValue}</p>
            <div className="no-print" style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 18 }}><button className="btn primary" onClick={() => window.print()}>Print QR card</button><Link className="btn secondary" href="/scan">Test scan</Link></div>
          </div>
        </div>
      </div>
    </div>
  );
}
