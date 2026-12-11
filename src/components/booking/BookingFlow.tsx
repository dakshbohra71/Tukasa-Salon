"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";

import type { Day, Slot } from "@/lib/booking/availability";
import { formatDate, formatDuration, formatPrice, formatTime } from "@/lib/booking/time";
import { track } from "@/lib/analytics";
import type { AddOn, Category, Service, Stylist } from "@/lib/salon/types";
import s from "./Booking.module.css";

export type FlowMode =
  | { kind: "new" }
  | { kind: "reschedule"; ref: string; serviceIds: string[]; addOnIds: string[]; stylist: string; current: string };

type Props = {
  categories: Category[];
  services: Service[];
  addOns: AddOn[];
  /** Only passed when the salon allows choosing a stylist. */
  stylists: Stylist[];
  days: Day[];
  presetServiceIds: string[];
  initialCategory?: string;
  cancelHours: number;
  mode: FlowMode;
};

type StepId = "services" | "stylist" | "time" | "details";
const STEP_LABEL: Record<StepId, string> = { services: "Services", stylist: "Stylist", time: "Date & time", details: "Details" };

const PERIODS = [
  { label: "Morning", test: (m: number) => m < 12 * 60 },
  { label: "Afternoon", test: (m: number) => m >= 12 * 60 && m < 17 * 60 },
  { label: "Evening", test: (m: number) => m >= 17 * 60 },
];

const money = (n: number, from: boolean) => `${from ? "from " : ""}${formatPrice(n)}`;
const CheckIcon = () => (
  <svg width="12" height="10" viewBox="0 0 12 10" fill="none" aria-hidden="true">
    <path d="M1 5l3.5 3.5L11 1.5" stroke="currentColor" strokeWidth="1.6" />
  </svg>
);

export function BookingFlow({ categories, services, addOns, stylists, days, presetServiceIds, initialCategory, cancelHours, mode }: Props) {
  const router = useRouter();
  const resched = mode.kind === "reschedule";
  const steps: StepId[] = resched ? ["time"] : ["services", ...(stylists.length ? (["stylist"] as const) : []), "time", "details"];

  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const reduce = useReducedMotion();
  const [cart, setCart] = useState<string[]>(resched ? mode.serviceIds : presetServiceIds);
  const [extras, setExtras] = useState<string[]>(resched ? mode.addOnIds : []);
  const [stylist, setStylist] = useState(resched ? mode.stylist : "any");
  const [categoryId, setCategoryId] = useState(
    initialCategory ?? services.find((x) => x.id === presetServiceIds[0])?.categoryId ?? categories[0]?.id,
  );
  const [query, setQuery] = useState("");
  const [date, setDate] = useState<string | null>(null);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [slotsError, setSlotsError] = useState(false);
  const [startMin, setStartMin] = useState<number | null>(null);
  const [finding, setFinding] = useState(false);
  const [noneFound, setNoneFound] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [optIn, setOptIn] = useState(true);
  const [showErrors, setShowErrors] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<{ message: string; nearest?: number[] } | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [reload, setReload] = useState(0);
  const key = useRef("");
  if (!key.current) key.current = crypto.randomUUID();
  const topRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    track("begin_booking", { mode: mode.kind });
  }, [mode.kind]);

  /* ---------- derived ---------- */
  const selected = cart.map((id) => services.find((x) => x.id === id)).filter(Boolean) as Service[];
  const selectedCats = new Set(selected.map((x) => x.categoryId));
  const availableAddOns = addOns.filter((a) => a.categoryIds.some((c) => selectedCats.has(c)));
  const chosenAddOns = extras.map((id) => availableAddOns.find((a) => a.id === id)).filter(Boolean) as AddOn[];
  const itemsAll = [...selected, ...chosenAddOns];
  const durationMin = itemsAll.reduce((n, x) => n + x.durationMin, 0);
  const total = itemsAll.reduce((n, x) => n + x.price, 0);
  const totalFrom = selected.some((x) => x.priceFrom);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q
      ? services.filter((x) => `${x.group ?? ""} ${x.name}`.toLowerCase().includes(q))
      : services.filter((x) => x.categoryId === categoryId);
  }, [services, query, categoryId]);
  const current = steps[step];
  const stylistName = stylist === "any" ? "Any available stylist" : stylists.find((x) => x.id === stylist)?.name;
  const cartKey = cart.join(",");

  // drop add-ons that no longer apply to the selected categories
  useEffect(() => {
    setExtras((e) => e.filter((id) => addOns.some((a) => a.id === id && a.categoryIds.some((c) => selected.some((x) => x.categoryId === c)))));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartKey]);

  /* ---------- availability ---------- */
  const qs = useCallback(
    (extra: Record<string, string>) => new URLSearchParams({ services: cartKey, addons: extras.join(","), stylist, ...extra }).toString(),
    [cartKey, extras, stylist],
  );

  useEffect(() => {
    if (current !== "time" || !date || !cartKey) return;
    let cancelled = false;
    setSlots(null);
    setSlotsError(false);
    fetch(`/api/availability?${qs({ date })}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(r)))
      .then((d: { slots: Slot[] }) => {
        if (cancelled) return;
        setSlots(d.slots);
        setStartMin((m) => (m !== null && d.slots.some((x) => x.startMin === m && x.available) ? m : null));
      })
      .catch(() => !cancelled && setSlotsError(true));
    return () => {
      cancelled = true;
    };
  }, [current, date, qs, reload, cartKey]);

  // after "next available" picks a slot, bring it into view once the times have loaded
  const revealSlot = useRef(false);
  useEffect(() => {
    if (!revealSlot.current || !slots) return;
    revealSlot.current = false;
    requestAnimationFrame(() =>
      document.querySelector('[aria-label="Time"] [aria-checked="true"]')?.scrollIntoView({ behavior: "smooth", block: "center" }),
    );
  }, [slots]);

  const findNext = useCallback(async () => {
    setFinding(true);
    setNoneFound(false);
    setError(null);
    try {
      const r = await fetch(`/api/availability?${qs({ next: "1" })}`, { cache: "no-store" });
      if (!r.ok) {
        const errBody = (await r.json().catch(() => null)) as { error?: string } | null;
        setError({
          message:
            errBody?.error ?? "The booking system is temporarily unavailable. Please try again in a moment.",
        });
        setFinding(false);
        return;
      }
      const d = (await r.json()) as { next: { date: string; startMin: number } | null };
      if (d.next) {
        revealSlot.current = true;
        setDate(d.next.date);
        setStartMin(d.next.startMin);
        track("select_slot", { date: d.next.date, via: "next_available" });
      } else setNoneFound(true);
    } catch {
      setError({ message: "We couldn't reach the booking system. Please try again." });
    }
    setFinding(false);
  }, [qs]);

  // entering the time step with no date yet: jump to the next available slot
  useEffect(() => {
    if (current === "time" && !date) void findNext();
  }, [current, date, findNext]);

  /* ---------- navigation ---------- */
  const goStep = (i: number) => {
    setDir(i >= step ? 1 : -1);
    setStep(i);
    setError(null);
    setSheetOpen(false);
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const toggleService = (id: string) => {
    const adding = !cart.includes(id);
    setCart((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
    setStartMin(null);
    if (adding) track("view_service", { service_id: id });
  };

  const phoneDigits = phone.replace(/\D/g, "");
  const errors = {
    name: name.trim().length < 2 ? "Please enter your name." : null,
    phone: !/^[6-9]\d{9}$/.test(phoneDigits) ? "Please enter a valid 10-digit mobile number." : null,
    email: email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? "Please enter a valid email address." : null,
  };
  const canContinue = current === "services" ? cart.length > 0 : current === "time" ? startMin !== null : true;

  async function submit(e?: FormEvent) {
    e?.preventDefault();
    if (submitting) return;
    if (!resched && current !== "details") {
      if (canContinue) goStep(step + 1);
      return;
    }
    if (startMin === null || !date) return;
    if (!resched && (errors.name || errors.phone || errors.email)) {
      setShowErrors(true);
      (errors.name ? nameRef : errors.phone ? phoneRef : emailRef).current?.focus();
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = resched
        ? await fetch(`/api/bookings/${encodeURIComponent(mode.ref)}/reschedule`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ date, startMin }),
          })
        : await fetch("/api/bookings", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              serviceIds: cart,
              addOnIds: extras,
              stylist,
              date,
              startMin,
              name: name.trim(),
              phone: phoneDigits,
              email: email.trim() || undefined,
              notes: notes.trim() || undefined,
              whatsappOptIn: optIn,
              idempotencyKey: key.current,
            }),
          });
      const d = (await res.json()) as { ref?: string; error?: string; code?: string; nearest?: number[] };
      if (res.ok && resched) {
        router.push(`/book/confirmation/${mode.ref}?updated=1`);
        return;
      }
      if (res.ok && d.ref) {
        router.push(`/book/confirmation/${d.ref}?new=1`);
        return;
      }
      if (d.code === "slot_taken") {
        key.current = crypto.randomUUID();
        setStartMin(null);
        setReload((n) => n + 1);
        if (!resched) goStep(steps.indexOf("time"));
        setError({ message: d.error ?? "That slot was just booked.", nearest: d.nearest ?? [] });
      } else {
        setError({ message: d.error ?? "Something went wrong. Please try again." });
      }
    } catch {
      setError({ message: "We couldn't reach the booking system. Please check your connection and try again." });
    }
    setSubmitting(false);
  }

  const ctaLabel = submitting
    ? "Confirming…"
    : resched
      ? startMin === null
        ? "Pick a time"
        : "Confirm new time"
      : current === "details"
        ? "Book appointment"
        : current === "services" && !cart.length
          ? "Choose a service"
          : current === "time" && startMin === null
            ? "Pick a time"
            : "Continue";
  const ctaDisabled = submitting || (current === "details" ? false : !canContinue);

  /* ---------- summary (desktop aside + mobile sheet) ---------- */
  const summary = (
    <>
      {itemsAll.length ? (
        <ul className={s.items}>
          {itemsAll.map((x) => (
            <li key={x.id} className={s.item}>
              <span className={s.itemName}>
                {!resched && (
                  <button
                    type="button"
                    className={s.remove}
                    aria-label={`Remove ${x.name}`}
                    onClick={() => ("categoryId" in x ? toggleService(x.id) : setExtras((e) => e.filter((id) => id !== x.id)))}
                  >
                    ×
                  </button>
                )}
                {x.name}
              </span>
              <span>{money(x.price, "priceFrom" in x && !!x.priceFrom)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className={s.empty}>No services selected yet</p>
      )}
      <dl className={s.meta}>
        {stylists.length > 0 && (
          <div>
            <dt>Stylist</dt>
            <dd>{stylistName}</dd>
          </div>
        )}
        <div>
          <dt>Date &amp; time</dt>
          <dd>
            {date && startMin !== null
              ? `${formatDate(date, { weekday: "short", day: "numeric", month: "short" })}, ${formatTime(startMin)}`
              : "Not selected"}
          </dd>
        </div>
        <div>
          <dt>Duration</dt>
          <dd>{durationMin ? formatDuration(durationMin) : "—"}</dd>
        </div>
        <div className={s.totalRow}>
          <dt>Total</dt>
          <dd>{itemsAll.length ? money(total, totalFrom) : "—"}</dd>
        </div>
      </dl>
    </>
  );

  const openSlots = slots?.filter((x) => x.available) ?? [];
  const count = itemsAll.length;

  return (
    <div className={s.wrap}>
      <form onSubmit={submit} noValidate id="booking-form">
        <div ref={topRef} style={{ scrollMarginTop: "6rem" }}>
          <h1 className={s.h1}>
            {resched ? (
              <>
                Choose a new <em>time</em>
              </>
            ) : (
              <>
                Book an <em>appointment</em>
              </>
            )}
          </h1>
          {resched && (
            <p className={s.muted} style={{ marginTop: "0.75rem" }}>
              Currently booked: {mode.current}
            </p>
          )}
        </div>

        {steps.length > 1 && (
          <div className={s.progressBar} aria-hidden="true">
            <motion.span
              className={s.progressFill}
              initial={false}
              animate={{ scaleX: (step + 1) / steps.length }}
              transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 120, damping: 22 }}
            />
          </div>
        )}
        {steps.length > 1 ? (
          <ol className={s.progress} aria-label="Booking steps">
            {steps.map((id, i) => (
              <li key={id}>
                <button
                  type="button"
                  className={s.progStep}
                  data-state={i < step ? "done" : i === step ? "current" : "todo"}
                  aria-current={i === step ? "step" : undefined}
                  disabled={i >= step}
                  onClick={() => goStep(i)}
                >
                  {i + 1}
                  <span> · {STEP_LABEL[id]}</span>
                </button>
              </li>
            ))}
          </ol>
        ) : (
          <div style={{ height: "1.75rem" }} />
        )}

        <AnimatePresence mode="wait" initial={false} custom={dir}>
        <motion.div
          key={current}
          custom={dir}
          initial={reduce ? false : { opacity: 0, x: 48 * dir }}
          animate={{ opacity: 1, x: 0 }}
          exit={reduce ? undefined : { opacity: 0, x: -48 * dir }}
          transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
        >
        {/* ---------------- Services ---------------- */}
        {current === "services" && (
          <section className={s.panel} aria-labelledby="t-services">
            <h2 id="t-services" className={s.stepTitle}>
              Choose your services
            </h2>
            <label className={s.search}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <circle cx="7" cy="7" r="5.5" stroke="currentColor" />
                <path d="M11 11l4 4" stroke="currentColor" />
              </svg>
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search services" aria-label="Search services" />
            </label>
            {!query && (
              <div className={s.tabs} role="tablist" aria-label="Service categories">
                {categories.map((c) => (
                  <button key={c.id} type="button" role="tab" aria-selected={c.id === categoryId} className={s.tab} onClick={() => setCategoryId(c.id)}>
                    {c.label}
                  </button>
                ))}
              </div>
            )}
            <div className={s.list} role="group" aria-label="Services">
              {shown.length === 0 && <p className={s.muted}>No services match “{query}”.</p>}
              {shown.map((x, idx) => (
                <div key={x.id} className={s.optWrap}>
                {x.group && x.group !== shown[idx - 1]?.group && <p className={s.groupHead}>{x.group}</p>}
                <button type="button" role="checkbox" aria-checked={cart.includes(x.id)} className={s.option} onClick={() => toggleService(x.id)}>
                  <span className={s.check}>
                    <CheckIcon />
                  </span>
                  <span>
                    <span className={s.optName}>{query && x.group ? x.name : (x.label ?? x.name)}</span>
                    <span className={s.optMeta}>
                      {formatDuration(x.durationMin)}
                      {x.included ? ` · ${x.included}` : ""}
                    </span>
                  </span>
                  <span className={s.price}>{money(x.price, !!x.priceFrom)}</span>
                </button>
                </div>
              ))}
            </div>

            {availableAddOns.length > 0 && (
              <>
                <p className={s.sub}>Add-ons</p>
                <div className={s.list} role="group" aria-label="Add-ons">
                  {availableAddOns.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      role="checkbox"
                      aria-checked={extras.includes(a.id)}
                      className={s.option}
                      onClick={() => {
                        setExtras((e) => (e.includes(a.id) ? e.filter((id) => id !== a.id) : [...e, a.id]));
                        setStartMin(null);
                      }}
                    >
                      <span className={s.check}>
                        <CheckIcon />
                      </span>
                      <span>
                        <span className={s.optName}>{a.name}</span>
                        <span className={s.optMeta}>+ {formatDuration(a.durationMin)}</span>
                      </span>
                      <span className={s.price}>+ {formatPrice(a.price)}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </section>
        )}

        {/* ---------------- Stylist ---------------- */}
        {current === "stylist" && (
          <section className={s.panel} aria-labelledby="t-stylist">
            <h2 id="t-stylist" className={s.stepTitle}>
              Choose a stylist
            </h2>
            <div className={s.stylists} role="radiogroup" aria-label="Stylist">
              {[{ id: "any", name: "Any available", speciality: "Earliest availability" } as Stylist, ...stylists].map((x) => (
                <button
                  key={x.id}
                  type="button"
                  role="radio"
                  aria-checked={stylist === x.id}
                  className={s.stylistCard}
                  onClick={() => {
                    setStylist(x.id);
                    setDate(null);
                    setStartMin(null);
                  }}
                >
                  <span className={s.avatar}>{x.photo ? <Image src={x.photo} alt="" fill sizes="72px" /> : x.id === "any" ? "∗" : x.name.charAt(0)}</span>
                  <span className={s.optName}>{x.name}</span>
                  <span className={s.optMeta}>
                    {x.speciality}
                    {x.years ? ` · ${x.years} yrs` : ""}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* ---------------- Date & time ---------------- */}
        {current === "time" && (
          <section className={s.panel} aria-labelledby="t-time">
            <h2 id="t-time" className={s.stepTitle}>
              Pick a date &amp; time
            </h2>
            <div className={s.dates} role="radiogroup" aria-label="Date">
              {days.map((d) => (
                <button
                  key={d.date}
                  type="button"
                  role="radio"
                  aria-checked={d.date === date}
                  disabled={!d.open}
                  className={s.date}
                  aria-label={`${formatDate(d.date)}${d.open ? "" : ", closed"}`}
                  onClick={() => {
                    setDate(d.date);
                    setStartMin(null);
                    setError(null);
                  }}
                >
                  <span className={s.dow}>{formatDate(d.date, { weekday: "short" })}</span>
                  <span className={s.dnum}>{formatDate(d.date, { day: "numeric" })}</span>
                  <span className={s.mon}>{d.open ? formatDate(d.date, { month: "short" }) : "Closed"}</span>
                </button>
              ))}
            </div>
            <button type="button" className={s.nextBtn} onClick={findNext} disabled={finding}>
              {finding ? "Finding…" : "Jump to next available"}
            </button>
            {noneFound && <p className={s.muted}>No free times in the next {days.length} days for this selection. Please contact the salon.</p>}

            {error && (
              <div className={s.error} role="alert">
                {error.message}
                {!!error.nearest?.length && (
                  <div className={s.nearest}>
                    {error.nearest.map((m) => (
                      <button
                        key={m}
                        type="button"
                        className={s.slot}
                        style={{ padding: "0 1rem" }}
                        onClick={() => {
                          setStartMin(m);
                          setError(null);
                        }}
                      >
                        {formatTime(m)}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {date && (
              <div style={{ marginTop: "1rem" }} aria-live="polite">
                {slotsError ? (
                  <div>
                    <p className={s.muted}>We couldn&apos;t load times for this day. The booking system may be waking up.</p>
                    <button
                      type="button"
                      className={s.nextBtn}
                      style={{ marginTop: "0.75rem" }}
                      onClick={() => setReload((n) => n + 1)}
                    >
                      Try again
                    </button>
                  </div>
                ) : !slots ? (
                  <div className={s.slots} aria-label="Loading times">
                    {Array.from({ length: 10 }, (_, i) => (
                      <span key={i} className={s.skeleton} />
                    ))}
                  </div>
                ) : openSlots.length === 0 ? (
                  <p className={s.muted}>No times left on {formatDate(date)}. Try another day or jump to the next available time.</p>
                ) : (
                  <div role="radiogroup" aria-label="Time">
                    {PERIODS.map((p) => {
                      const group = slots.filter((x) => p.test(x.startMin));
                      if (!group.some((x) => x.available)) return null;
                      return (
                        <div key={p.label} className={s.group}>
                          <p className={s.period}>{p.label}</p>
                          <div className={s.slots}>
                            {group.map((x) => (
                              <button
                                key={x.startMin}
                                type="button"
                                role="radio"
                                aria-checked={x.startMin === startMin}
                                disabled={!x.available}
                                className={s.slot}
                                onClick={() => {
                                  setStartMin(x.startMin);
                                  setError(null);
                                  track("select_slot", { date, time: formatTime(x.startMin) });
                                }}
                              >
                                {formatTime(x.startMin)}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* ---------------- Details ---------------- */}
        {current === "details" && (
          <section className={s.panel} aria-labelledby="t-details">
            <h2 id="t-details" className={s.stepTitle}>
              Your details
            </h2>
            <div className={s.fields}>
              <label className={s.field}>
                <span className={s.label}>Name</span>
                <input
                  ref={nameRef}
                  className={s.input}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  maxLength={60}
                  aria-invalid={showErrors && !!errors.name}
                />
                {showErrors && errors.name && <span className={s.fieldError}>{errors.name}</span>}
              </label>
              <label className={s.field}>
                <span className={s.label}>Mobile number</span>
                <span className={s.phoneWrap}>
                  <span className={s.prefix}>+91</span>
                  <input
                    ref={phoneRef}
                    className={s.input}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/[^\d\s]/g, "").slice(0, 12))}
                    inputMode="numeric"
                    autoComplete="tel-national"
                    placeholder="98765 43210"
                    aria-invalid={showErrors && !!errors.phone}
                  />
                </span>
                {showErrors && errors.phone && <span className={s.fieldError}>{errors.phone}</span>}
              </label>
              <label className={`${s.field} ${s.full}`}>
                <span className={s.label}>
                  Email<span className={s.optional}>optional</span>
                </span>
                <input
                  ref={emailRef}
                  className={s.input}
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  maxLength={120}
                  aria-invalid={showErrors && !!errors.email}
                />
                {showErrors && errors.email && <span className={s.fieldError}>{errors.email}</span>}
              </label>
              <label className={`${s.field} ${s.full}`}>
                <span className={s.label}>
                  Notes<span className={s.optional}>optional</span>
                </span>
                <textarea
                  className={s.textarea}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  maxLength={500}
                  placeholder="Anything we should know: hair length, allergies, occasion…"
                />
              </label>
            </div>
            <label className={s.checkRow}>
              <input type="checkbox" checked={optIn} onChange={(e) => setOptIn(e.target.checked)} />
              <span>Send my confirmation and reminders on WhatsApp</span>
            </label>
            <p className={s.privacy}>
              By booking you agree to our <Link href="/privacy">privacy policy</Link>. No advance payment is needed.
            </p>
            {error && (
              <p className={s.error} role="alert">
                {error.message}
              </p>
            )}
          </section>
        )}
        </motion.div>
        </AnimatePresence>
      </form>

      {/* ---------------- desktop summary ---------------- */}
      <aside className={s.aside} aria-label="Your appointment">
        <h2 className={s.asideTitle}>Your appointment</h2>
        {summary}
        <button type="submit" form="booking-form" className={`btn-gold ${s.cta}`} disabled={ctaDisabled} data-cta="booking-summary">
          {ctaLabel}
        </button>
        {step > 0 && (
          <button type="button" className={s.backStep} onClick={() => goStep(step - 1)}>
            ← Back
          </button>
        )}
        <p className={s.trust}>Instant confirmation · No advance payment · Free cancellation up to {cancelHours} h before</p>
      </aside>

      {/* ---------------- mobile bottom sheet ---------------- */}
      <motion.div
        className={s.sheet}
        role="region"
        aria-label="Your appointment summary"
        drag={reduce ? false : "y"}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={0.25}
        onDragEnd={(_, info) => {
          if (info.offset.y < -40 || info.velocity.y < -300) setSheetOpen(true);
          else if (info.offset.y > 40 || info.velocity.y > 300) setSheetOpen(false);
        }}
      >
        <span className={s.grabber} aria-hidden="true" />
        <AnimatePresence initial={false}>
          {sheetOpen && (
            <motion.div
              key="body"
              className={s.sheetBody}
              initial={reduce ? false : { height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={reduce ? undefined : { height: 0, opacity: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              {summary}
            </motion.div>
          )}
        </AnimatePresence>
        <div className={s.sheetBar}>
          <button type="button" className={s.sheetToggle} aria-expanded={sheetOpen} onClick={() => setSheetOpen((o) => !o)}>
            <span className={s.sheetLine}>{count ? `${count} item${count > 1 ? "s" : ""} · ${money(total, totalFrom)}` : "No services yet"}</span>
            <span className={s.sheetMeta}>
              {durationMin ? formatDuration(durationMin) : "Tap for summary"}
              {date && startMin !== null ? ` · ${formatDate(date, { day: "numeric", month: "short" })}, ${formatTime(startMin)}` : ""} {sheetOpen ? "▾" : "▴"}
            </span>
          </button>
          {step > 0 && !resched && (
            <button type="button" className="btn-outline" style={{ minHeight: "2.9rem", padding: "0 0.9rem" }} onClick={() => goStep(step - 1)} aria-label="Back">
              ←
            </button>
          )}
          <button type="submit" form="booking-form" className={`btn-gold ${s.sheetCta}`} disabled={ctaDisabled} data-cta="booking-sheet">
            {ctaLabel}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
