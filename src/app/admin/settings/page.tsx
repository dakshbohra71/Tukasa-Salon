import { requireAdmin } from "@/lib/admin/auth";
import { getStore } from "@/lib/booking/store";
import { getSalon } from "@/lib/salon/settings";
import s from "../admin.module.css";
import { SettingsEditor } from "./SettingsEditor";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  await requireAdmin();
  if (!getStore()) return <p className={`${s.notice} ${s.err}`}>No database is connected.</p>;
  const salon = await getSalon();
  return (
    <>
      <h1 className={s.h1}>Services &amp; hours</h1>
      <p className={s.muted}>Everything the booking system and price menu use. Changes go live as soon as you save.</p>
      <SettingsEditor initial={salon} />
    </>
  );
}
