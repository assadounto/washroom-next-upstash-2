import Link from "next/link";
import { redirect } from "next/navigation";
import AdminLoginForm from "@/components/AdminLoginForm";
import { isAdminAuthenticated } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  if (await isAdminAuthenticated()) redirect("/admin");

  return (
    <main className="login-screen">
      <section className="login-card">
        <div className="brand-mark login-mark">W</div>
        <div className="eyebrow">Administrator</div>
        <h1>Admin panel</h1>
        <p className="muted">Sign in to register students, manage QR cards and view attendance.</p>
        <AdminLoginForm />
        <Link className="public-back-link" href="/scan">← Return to public scanner</Link>
      </section>
    </main>
  );
}
