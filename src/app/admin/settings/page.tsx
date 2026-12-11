import { requireAdmin } from "@/lib/admin/auth";
import { getCrmPortalUrl } from "@/lib/booking/crm-client";
import { getSettingsStore } from "@/lib/booking/store";
import { getSalon } from "@/lib/salon/settings";
import s from "../admin.module.css";
import { SettingsEditor } from "./SettingsEditor";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  await requireAdmin();
  const crmUrl = getCrmPortalUrl();
  const settingsStore = getSettingsStore();
  if (!settingsStore) {
    return (
      <>
        <h1 className={s.h1}>Services &amp; hours</h1>
        <p className={s.notice}>
          Service catalogue, prices, and booking rules are loaded live from <strong>Tukasa CRM</strong>.
          Manage them directly inside the CRM Services &amp; Staff sections.
        </p>
        {crmUrl && (
          <p style={{ marginTop: "1rem" }}>
            <a href={`${crmUrl}/services`} className={`${s.btn} ${s.primary}`} target="_blank" rel="noopener noreferrer">
              Manage Services in CRM ↗
            </a>
          </p>
        )}
      </>
    );
  }
  const salon = await getSalon();
  return (
    <>
      <h1 className={s.h1}>Site Closures &amp; Display Settings</h1>
      <p className={s.muted}>
        Services, prices, and opening hours are governed by Tukasa CRM. Optional website closure dates may be stored here when Supabase settings are enabled.
      </p>
      <SettingsEditor initial={salon} />
    </>
  );
}
