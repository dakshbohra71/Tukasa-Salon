import { adminEnabled, isAdmin } from "@/lib/admin/auth";
import { getStore } from "@/lib/booking/store";
import { addDays, formatDate, formatDuration, formatPrice, formatTime, salonNow } from "@/lib/booking/time";
import type { Booking } from "@/lib/booking/types";
import { getSalon } from "@/lib/salon/settings";
import { login, setStatus } from "./actions";
import s from "./admin.module.css";

export const dynamic = "force-dynamic";

const LABEL: Record<Booking["status"], string> = { confirmed: "Confirmed", completed: "Completed", no_show: "No-show", cancelled: "Cancelled" };

function BookingRow({ b, stylistName }: { b: Booking; stylistName?: string }) {
  return (
    <div className={s.row}>
      <div>
        <div className={s.time}>{formatTime(b.startMin)}</div>
        <div className={s.small}>{formatDuration(b.durationMin)}</div>
      </div>
      <div className={s.who}>
        <strong>{b.name}</strong> · <a href={`tel:${b.phone}`}>{b.phone}</a>
        {b.email && <span className={s.small}> · {b.email}</span>}
        <div>{b.items.map((i) => i.name).join(", ")}</div>
        <div className={s.small}>
          {b.ref} · {b.totalFrom ? "from " : ""}
          {formatPrice(b.total)}
          {stylistName ? ` · ${stylistName}${b.stylistChoice === "specific" ? " (requested)" : ""}` : ""}
          {b.whatsappOptIn ? " · WhatsApp ✓" : ""}
        </div>
        {b.notes && <div className={s.small}>Notes: {b.notes}</div>}
      </div>
      <div className={s.actions}>
        <span className={`${s.badge} ${s[`b_${b.status}`]}`}>{LABEL[b.status]}</span>
        {b.status === "confirmed" && (
          <>
            {(["completed", "no_show", "cancelled"] as const).map((st) => (
              <form key={st} action={setStatus}>
                <input type="hidden" name="ref" value={b.ref} />
                <input type="hidden" name="status" value={st} />
                <button type="submit" className={`${s.btn} ${st === "cancelled" ? s.danger : ""}`}>
                  {st === "completed" ? "Complete" : st === "no_show" ? "No-show" : "Cancel"}
                </button>
              </form>
            ))}
          </>
        )}
        {b.status !== "confirmed" && b.status !== "cancelled" && (
          <form action={setStatus}>
            <input type="hidden" name="ref" value={b.ref} />
            <input type="hidden" name="status" value="confirmed" />
            <button type="submit" className={s.btn}>
              Undo
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;

  if (!adminEnabled()) {
    return (
      <>
        <h1 className={s.h1}>Admin is not set up</h1>
        <p className={s.muted}>Set an ADMIN_PASSWORD environment variable (in Vercel → Settings → Environment Variables) and redeploy.</p>
      </>
    );
  }

  if (!(await isAdmin())) {
    return (
      <form action={login} className={s.form} style={{ marginTop: "8vh" }}>
        <h1 className={s.h1}>Sign in</h1>
        {error && <p className={`${s.notice} ${s.err}`}>{error === "locked" ? "Too many attempts. Try again in 15 minutes." : "Incorrect password."}</p>}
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

  const store = getStore();
  if (!store) return <p className={`${s.notice} ${s.err}`}>No database is connected. Add the Supabase keys to see bookings.</p>;

  const salon = await getSalon();
  const today = salonNow().date;
  const all = await store.listRange(today, addDays(today, 30));
  const byDate = new Map<string, Booking[]>();
  for (const b of all.sort((a, z) => a.date.localeCompare(z.date) || a.startMin - z.startMin)) {
    byDate.set(b.date, [...(byDate.get(b.date) ?? []), b]);
  }
  const todays = byDate.get(today) ?? [];
  const upcoming = all.filter((b) => b.date > today && b.status === "confirmed");
  const name = (id: string | null) => (id ? salon.stylists.find((x) => x.id === id)?.name : undefined);

  return (
    <>
      <h1 className={s.h1}>Bookings</h1>
      <p className={s.muted}>{formatDate(today)}</p>
      {!salon.verified && (
        <p className={s.notice}>
          The live site keeps online booking and prices hidden until you confirm your services, prices and hours in <a href="/admin/settings">Services &amp; hours</a>.
        </p>
      )}

      <div className={s.stats}>
        <div className={s.stat}>
          <strong>{todays.filter((b) => b.status === "confirmed").length}</strong>
          <span className={s.small}>Today, to come</span>
        </div>
        <div className={s.stat}>
          <strong>{todays.filter((b) => b.status === "completed").length}</strong>
          <span className={s.small}>Today, completed</span>
        </div>
        <div className={s.stat}>
          <strong>{upcoming.length}</strong>
          <span className={s.small}>Next 30 days</span>
        </div>
      </div>

      <h2 className={s.h2}>Today</h2>
      <div className={s.list}>
        {todays.length ? todays.map((b) => <BookingRow key={b.ref} b={b} stylistName={name(b.stylistId)} />) : <p className={s.muted}>No bookings today.</p>}
      </div>

      {[...byDate.entries()]
        .filter(([d]) => d > today)
        .map(([d, list]) => (
          <section key={d}>
            <h2 className={s.h2}>{formatDate(d)}</h2>
            <div className={s.list}>
              {list.map((b) => (
                <BookingRow key={b.ref} b={b} stylistName={name(b.stylistId)} />
              ))}
            </div>
          </section>
        ))}
      {upcoming.length === 0 && <p className={s.muted} style={{ marginTop: "2rem" }}>No upcoming bookings in the next 30 days.</p>}
    </>
  );
}
