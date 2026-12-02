"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import s from "./Confirmation.module.css";

/** Two-step cancel (no browser confirm dialogs): ask, then confirm. */
export function CancelBooking({ refCode, token }: { refCode: string; token: string }) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cancel() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/bookings/${encodeURIComponent(refCode)}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      if (res.ok) {
        router.refresh();
        return;
      }
      const data = (await res.json()) as { error?: string };
      setError(data.error ?? "Could not cancel. Please try again.");
    } catch {
      setError("Could not reach the salon's booking system. Please try again.");
    }
    setBusy(false);
  }

  if (!asking) {
    return (
      <button type="button" className={s.cancelBtn} onClick={() => setAsking(true)}>
        Cancel appointment
      </button>
    );
  }
  return (
    <div className={s.confirmBox} role="group" aria-label="Confirm cancellation">
      <p>Cancel this appointment? This frees the time for other guests.</p>
      <div className={s.actions} style={{ marginTop: 0 }}>
        <button type="button" className={s.cancelBtn} onClick={cancel} disabled={busy}>
          {busy ? "Cancelling…" : "Yes, cancel it"}
        </button>
        <button type="button" className="btn-outline" onClick={() => setAsking(false)} disabled={busy}>
          Keep appointment
        </button>
      </div>
      {error && (
        <p className={s.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
