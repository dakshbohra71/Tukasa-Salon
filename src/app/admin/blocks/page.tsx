import { requireAdmin } from "@/lib/admin/auth";
import { getStore } from "@/lib/booking/store";
import { formatDate, formatTime, salonNow } from "@/lib/booking/time";
import { getSalon } from "@/lib/salon/settings";
import { addBlock, removeBlock } from "../actions";
import s from "../admin.module.css";

export const dynamic = "force-dynamic";

export default async function BlocksPage({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string }> }) {
  await requireAdmin();
  const { error, saved } = await searchParams;
  const store = getStore();
  if (!store) return <p className={`${s.notice} ${s.err}`}>No database is connected.</p>;
  const salon = await getSalon();
  const today = salonNow().date;
  const blocks = await store.listBlocks(today);

  return (
    <>
      <h1 className={s.h1}>Time off</h1>
      <p className={s.muted}>Block a time range so it can&apos;t be booked online, for the whole salon or one stylist. For full-day holidays, use closures in Services &amp; hours.</p>
      {error && <p className={`${s.notice} ${s.err}`}>Please enter a date and an end time after the start time.</p>}
      {saved && <p className={s.notice}>Time blocked.</p>}

      <form action={addBlock} className={s.grid} style={{ marginTop: "1.5rem" }}>
        <label className={s.field}>
          Date
          <input className={s.input} type="date" name="date" min={today} required />
        </label>
        <label className={s.field}>
          From
          <input className={s.input} type="time" name="from" required />
        </label>
        <label className={s.field}>
          To
          <input className={s.input} type="time" name="to" required />
        </label>
        {salon.stylists.length > 0 && (
          <label className={s.field}>
            Who
            <select className={s.input} name="stylistId" defaultValue="">
              <option value="">Whole salon</option>
              {salon.stylists.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className={s.field}>
          Reason (internal)
          <input className={s.input} name="reason" maxLength={120} />
        </label>
        <button type="submit" className={`${s.btn} ${s.primary}`}>
          Block time
        </button>
      </form>

      <h2 className={s.h2}>Upcoming blocks</h2>
      <div className={s.list}>
        {blocks.length === 0 && <p className={s.muted}>No blocked time.</p>}
        {blocks.map((k) => (
          <div key={k.id} className={s.row}>
            <div className={s.time}>{formatTime(k.startMin)}</div>
            <div>
              {formatDate(k.date)} · {formatTime(k.startMin)}–{formatTime(k.endMin)}
              <div className={s.small}>
                {k.stylistId ? salon.stylists.find((x) => x.id === k.stylistId)?.name ?? k.stylistId : "Whole salon"}
                {k.reason ? ` · ${k.reason}` : ""}
              </div>
            </div>
            <form action={removeBlock} className={s.actions}>
              <input type="hidden" name="id" value={k.id} />
              <button type="submit" className={`${s.btn} ${s.danger}`}>
                Remove
              </button>
            </form>
          </div>
        ))}
      </div>
    </>
  );
}
