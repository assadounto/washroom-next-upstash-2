"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type Created = { id: string; name: string; student_number: string };

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [number, setNumber] = useState("");
  const [department, setDepartment] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<Created | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(""); setLoading(true); setCreated(null);
    try {
      const response = await fetch("/api/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, student_number: number, department }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Registration failed.");
      setCreated(data.student);
      setName(""); setNumber(""); setDepartment("");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Registration failed.");
    } finally { setLoading(false); }
  }

  return (
    <div className="page">
      <div className="page-heading">
        <div><div className="eyebrow">Enrollment</div><h1>Register student</h1><p>Create the student record and a secure QR token. The QR can be printed and attached to the student ID card.</p></div>
        <Link className="btn secondary" href="/admin/students">View students</Link>
      </div>

      <div className="card form-card">
        <div className="card-header"><div><h2>Student information</h2><span className="muted" style={{ fontSize: 11 }}>Student number must be unique.</span></div></div>
        <form className="card-body form-grid" onSubmit={submit}>
          {error && <div className="alert error">{error}</div>}
          {created && (
            <div className="alert success">
              <strong>{created.name}</strong> was registered. <Link href={`/admin/students/${created.id}`} style={{ textDecoration: "underline" }}>Open QR card →</Link>
            </div>
          )}
          <div className="field"><label>Student name</label><input autoFocus placeholder="e.g. Kwame Mensah" value={name} onChange={(e) => setName(e.target.value)} required /></div>
          <div className="field"><label>Student number</label><input placeholder="e.g. ATU/EE/2026/001" value={number} onChange={(e) => setNumber(e.target.value)} required /><div className="help">Used for identification only; the QR contains a random token instead.</div></div>
          <div className="field"><label>Department</label><input placeholder="e.g. Electrical Engineering" value={department} onChange={(e) => setDepartment(e.target.value)} /></div>
          <div className="form-actions"><button className="btn primary large" disabled={loading}>{loading ? "Registering…" : "Register student"}</button><Link className="btn secondary large" href="/admin">Cancel</Link></div>
        </form>
      </div>
    </div>
  );
}
