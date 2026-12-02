"use client";

import { useState, useTransition } from "react";

import type { AddOn, Salon, Service, Stylist } from "@/lib/salon/types";
import { saveSettings } from "../actions";
import s from "../admin.module.css";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const slug = (t: string) =>
  t
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || `item-${Date.now()}`;
const num = (v: string) => (v === "" ? 0 : Number(v));

export function SettingsEditor({ initial }: { initial: Salon }) {
  const [salon, setSalon] = useState<Salon>(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const set = (patch: Partial<Salon>) => {
    setSalon((x) => ({ ...x, ...patch }));
    setMsg(null);
  };
  const setService = (i: number, patch: Partial<Service>) => set({ services: salon.services.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
  const setAddOn = (i: number, patch: Partial<AddOn>) => set({ addOns: salon.addOns.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
  const setStylist = (i: number, patch: Partial<Stylist>) => set({ stylists: salon.stylists.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
  const rules = salon.rules;
  const setRule = (k: keyof Salon["rules"], v: number | boolean) => set({ rules: { ...rules, [k]: v } });

  const save = () =>
    start(async () => {
      const res = await saveSettings(JSON.stringify(salon));
      setMsg(res.ok ? { ok: true, text: "Saved. The site now uses these details." } : { ok: false, text: res.error ?? "Could not save." });
    });

  return (
    <div>
      {/* ---------- confirmation ---------- */}
      <h2 className={s.h2}>Publishing</h2>
      <label className={s.check}>
        <input type="checkbox" checked={salon.verified} onChange={(e) => set({ verified: e.target.checked })} />
        Hours, service durations and booking rules are confirmed by the salon. Open online booking on the live site.
      </label>
      <label className={s.check} style={{ marginTop: "0.6rem" }}>
        <input type="checkbox" checked={!!salon.pricesVerified} onChange={(e) => set({ pricesVerified: e.target.checked })} />
        Services and prices are confirmed. Show the price menu on the live site.
      </label>

      {/* ---------- services ---------- */}
      <h2 className={s.h2}>Services</h2>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead>
            <tr>
              <th>Category</th>
              <th>Section</th>
              <th>Name</th>
              <th>Minutes</th>
              <th>Price ₹</th>
              <th>“From”</th>
              <th>Homepage</th>
              <th>What&apos;s included</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {salon.services.map((x, i) => (
              <tr key={i}>
                <td>
                  <select className={s.input} value={x.categoryId} onChange={(e) => setService(i, { categoryId: e.target.value })}>
                    {salon.categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  <input className={s.input} value={x.group ?? ""} onChange={(e) => setService(i, { group: e.target.value || undefined })} style={{ minWidth: "10rem" }} />
                </td>
                <td>
                  <input
                    className={s.input}
                    value={x.label ?? x.name}
                    onChange={(e) => setService(i, { label: e.target.value, name: x.group && x.name.includes(" · ") ? `${x.name.split(" · ")[0]} · ${e.target.value}` : e.target.value })}
                    style={{ minWidth: "11rem" }}
                  />
                </td>
                <td>
                  <input className={s.input} type="number" min={5} step={5} value={x.durationMin} onChange={(e) => setService(i, { durationMin: num(e.target.value) })} />
                </td>
                <td>
                  <input className={s.input} type="number" min={0} step={50} value={x.price} onChange={(e) => setService(i, { price: num(e.target.value) })} />
                </td>
                <td>
                  <input type="checkbox" checked={!!x.priceFrom} onChange={(e) => setService(i, { priceFrom: e.target.checked })} aria-label="Price is a starting price" />
                </td>
                <td>
                  <input type="checkbox" checked={!!x.signature} onChange={(e) => setService(i, { signature: e.target.checked })} aria-label="Show on homepage card" />
                </td>
                <td>
                  <input className={s.input} value={x.included ?? ""} onChange={(e) => setService(i, { included: e.target.value || undefined })} style={{ minWidth: "12rem" }} />
                </td>
                <td>
                  <button type="button" className={`${s.btn} ${s.danger}`} onClick={() => set({ services: salon.services.filter((_, j) => j !== i) })}>
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button
        type="button"
        className={s.btn}
        style={{ marginTop: "0.75rem" }}
        onClick={() => set({ services: [...salon.services, { id: `service-${Date.now()}`, categoryId: salon.categories[0].id, name: "", durationMin: 30, price: 0 }] })}
      >
        + Add service
      </button>

      {/* ---------- add-ons ---------- */}
      <h2 className={s.h2}>Add-ons</h2>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead>
            <tr>
              <th>Name</th>
              <th>Minutes</th>
              <th>Price ₹</th>
              <th>Offered with</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {salon.addOns.map((a, i) => (
              <tr key={i}>
                <td>
                  <input className={s.input} value={a.name} onChange={(e) => setAddOn(i, { name: e.target.value })} />
                </td>
                <td>
                  <input className={s.input} type="number" min={0} step={5} value={a.durationMin} onChange={(e) => setAddOn(i, { durationMin: num(e.target.value) })} />
                </td>
                <td>
                  <input className={s.input} type="number" min={0} step={50} value={a.price} onChange={(e) => setAddOn(i, { price: num(e.target.value) })} />
                </td>
                <td>
                  {salon.categories.map((c) => (
                    <label key={c.id} className={s.check} style={{ display: "inline-flex", marginRight: "0.75rem" }}>
                      <input
                        type="checkbox"
                        checked={a.categoryIds.includes(c.id)}
                        onChange={(e) => setAddOn(i, { categoryIds: e.target.checked ? [...a.categoryIds, c.id] : a.categoryIds.filter((x) => x !== c.id) })}
                      />
                      {c.label}
                    </label>
                  ))}
                </td>
                <td>
                  <button type="button" className={`${s.btn} ${s.danger}`} onClick={() => set({ addOns: salon.addOns.filter((_, j) => j !== i) })}>
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button type="button" className={s.btn} style={{ marginTop: "0.75rem" }} onClick={() => set({ addOns: [...salon.addOns, { id: `addon-${Date.now()}`, name: "", durationMin: 15, price: 0, categoryIds: [] }] })}>
        + Add add-on
      </button>

      {/* ---------- team ---------- */}
      <h2 className={s.h2}>Team</h2>
      <p className={s.small}>With stylists listed, each booking is assigned to a free stylist who can do every selected service. Leave empty to use “parallel appointments” below.</p>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead>
            <tr>
              <th>Name</th>
              <th>Speciality</th>
              <th>Years</th>
              <th>Photo path</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {salon.stylists.map((x, i) => (
              <tr key={i}>
                <td>
                  <input className={s.input} value={x.name} onChange={(e) => setStylist(i, { name: e.target.value })} />
                </td>
                <td>
                  <input className={s.input} value={x.speciality} onChange={(e) => setStylist(i, { speciality: e.target.value })} />
                </td>
                <td>
                  <input className={s.input} type="number" min={0} value={x.years ?? ""} onChange={(e) => setStylist(i, { years: e.target.value ? Number(e.target.value) : undefined })} />
                </td>
                <td>
                  <input className={s.input} value={x.photo ?? ""} placeholder="/images/team/name.jpg" onChange={(e) => setStylist(i, { photo: e.target.value || undefined })} />
                </td>
                <td>
                  <button type="button" className={`${s.btn} ${s.danger}`} onClick={() => set({ stylists: salon.stylists.filter((_, j) => j !== i) })}>
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button type="button" className={s.btn} style={{ marginTop: "0.75rem" }} onClick={() => set({ stylists: [...salon.stylists, { id: `stylist-${Date.now()}`, name: "", speciality: "" }] })}>
        + Add stylist
      </button>
      <label className={s.check} style={{ marginTop: "1rem" }}>
        <input type="checkbox" checked={rules.allowStylistChoice} onChange={(e) => setRule("allowStylistChoice", e.target.checked)} />
        Let customers choose a specific stylist when booking
      </label>

      {/* ---------- hours ---------- */}
      <h2 className={s.h2}>Opening hours</h2>
      <div className={s.tableWrap}>
        <table className={s.table} style={{ maxWidth: "34rem" }}>
          <tbody>
            {[1, 2, 3, 4, 5, 6, 0].map((d) => {
              const h = salon.hours[d];
              return (
                <tr key={d}>
                  <th scope="row">{DAYS[d]}</th>
                  <td>
                    <label className={s.check}>
                      <input
                        type="checkbox"
                        checked={!!h}
                        onChange={(e) => set({ hours: { ...salon.hours, [d]: e.target.checked ? { open: "10:00", close: "20:00" } : null } })}
                      />
                      Open
                    </label>
                  </td>
                  <td>{h && <input className={s.input} type="time" value={h.open} onChange={(e) => set({ hours: { ...salon.hours, [d]: { ...h, open: e.target.value } } })} />}</td>
                  <td>{h && <input className={s.input} type="time" value={h.close} onChange={(e) => set({ hours: { ...salon.hours, [d]: { ...h, close: e.target.value } } })} />}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <h2 className={s.h2}>Holidays &amp; closures</h2>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
        {salon.closures.map((d, i) => (
          <span key={d} className={s.badge} style={{ display: "inline-flex", gap: "0.4rem", alignItems: "center" }}>
            {d}
            <button type="button" className={s.linkBtn} aria-label={`Remove ${d}`} onClick={() => set({ closures: salon.closures.filter((_, j) => j !== i) })}>
              ×
            </button>
          </span>
        ))}
      </div>
      <input
        className={s.input}
        type="date"
        aria-label="Add a closure date"
        style={{ marginTop: "0.75rem" }}
        onChange={(e) => {
          if (e.target.value && !salon.closures.includes(e.target.value)) set({ closures: [...salon.closures, e.target.value].sort() });
          e.target.value = "";
        }}
      />

      {/* ---------- rules ---------- */}
      <h2 className={s.h2}>Booking rules</h2>
      <div className={s.grid}>
        {(
          [
            ["slotIntervalMin", "Slot every (min)"],
            ["bufferMin", "Buffer after each appointment (min)"],
            ["bookingWindowDays", "Bookable days ahead"],
            ["minNoticeMin", "Minimum notice (min)"],
            ["cancelCutoffMin", "Free cancellation until (min before)"],
            ["maxActiveBookingsPerPhone", "Upcoming bookings per number"],
            ["capacity", "Parallel appointments (no team listed)"],
          ] as const
        ).map(([k, label]) => (
          <label key={k} className={s.field}>
            {label}
            <input className={s.input} type="number" min={0} value={rules[k] as number} onChange={(e) => setRule(k, num(e.target.value))} />
          </label>
        ))}
      </div>

      <div className={s.saveBar}>
        <button type="button" className={`${s.btn} ${s.primary}`} onClick={save} disabled={pending}>
          {pending ? "Saving…" : "Save changes"}
        </button>
        {msg && <span style={{ color: msg.ok ? "#9ad7b1" : "#f0c2b6" }}>{msg.text}</span>}
      </div>
    </div>
  );
}

export { slug };
