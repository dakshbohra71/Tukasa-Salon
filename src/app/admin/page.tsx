import { adminEnabled, isAdmin } from "@/lib/admin/auth";
import { crmConfigured, getCrmPortalUrl } from "@/lib/booking/crm-client";
import { login } from "./actions";
import s from "./admin.module.css";

export const dynamic = "force-dynamic";

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;

  if (!adminEnabled()) {
    const crmUrl = getCrmPortalUrl();
    return (
      <>
        <h1 className={s.h1}>Managed in Tukasa CRM</h1>
        <p className={s.muted}>
          Bookings, customers, services, staff schedules, invoicing, and WhatsApp notifications are managed centrally in Tukasa CRM.
        </p>
        {crmUrl && (
          <p style={{ marginTop: "1.25rem" }}>
            <a href={`${crmUrl}/login`} className={`${s.btn} ${s.primary}`} target="_blank" rel="noopener noreferrer">
              Open Tukasa CRM ↗
            </a>
          </p>
        )}
      </>
    );
  }

  if (!(await isAdmin())) {
    return (
      <form action={login} className={s.form} style={{ marginTop: "8vh" }}>
        <h1 className={s.h1}>Sign in</h1>
        {error && (
          <p className={`${s.notice} ${s.err}`}>
            {error === "locked" ? "Too many attempts. Try again in 15 minutes." : "Incorrect password."}
          </p>
        )}
        <label className={s.field}>
          Password
          <input className={s.input} type="password" name="password" autoComplete="current-password" required autoFocus />
        </label>
        <button type="submit" className={`${s.btn} ${s.primary}`}>
          Sign in
        </button>
      </form>
    );
  }

  const crmUrl = getCrmPortalUrl();
  return (
    <>
      <h1 className={s.h1}>Bookings &amp; Salon Operations</h1>
      <p className={s.notice}>
        All online bookings, walk-ins, customer profiles, services, and WhatsApp messages are now managed centrally in{" "}
        <strong>Tukasa CRM</strong> (single source of truth on MongoDB Atlas).
        {!crmConfigured() && " CRM_API_URL is not currently configured."}
      </p>
      <p className={s.muted}>
        Website-side Supabase booking storage has been disabled so every appointment updates availability across both online booking and front-desk billing without duplicates.
      </p>
      {crmUrl && (
        <div className={s.actions} style={{ marginTop: "1.5rem" }}>
          <a href={`${crmUrl}/appointments`} className={`${s.btn} ${s.primary}`} target="_blank" rel="noopener noreferrer">
            Open CRM Appointments ↗
          </a>
          <a href={`${crmUrl}/services`} className={s.btn} target="_blank" rel="noopener noreferrer">
            Manage Services ↗
          </a>
          <a href={`${crmUrl}/staff`} className={s.btn} target="_blank" rel="noopener noreferrer">
            Manage Staff ↗
          </a>
        </div>
      )}
    </>
  );
}
