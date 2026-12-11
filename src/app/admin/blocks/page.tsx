import { requireAdmin } from "@/lib/admin/auth";
import { getCrmPortalUrl } from "@/lib/booking/crm-client";
import s from "../admin.module.css";

export const dynamic = "force-dynamic";

export default async function BlocksPage() {
  await requireAdmin();
  const crmUrl = getCrmPortalUrl();

  return (
    <>
      <h1 className={s.h1}>Time off &amp; Availability</h1>
      <p className={s.notice}>
        Staff shifts and appointment availability blocking are managed directly in <strong>Tukasa CRM</strong>.
      </p>
      <p className={s.muted}>
        To block off a stylist or day, update staff schedules or add an appointment inside the CRM so online availability stays synchronized.
      </p>
      {crmUrl && (
        <p style={{ marginTop: "1.5rem" }}>
          <a href={`${crmUrl}/staff`} className={`${s.btn} ${s.primary}`} target="_blank" rel="noopener noreferrer">
            Open CRM Staff Schedules ↗
          </a>
        </p>
      )}
    </>
  );
}
