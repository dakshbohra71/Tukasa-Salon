"use client";

import { useEffect, useRef, useState } from "react";

import { telHref } from "@/lib/salon/content";
import { useSmoothScroll } from "@/lib/smooth-scroll";
import { CALL_EVENT, PhoneIcon } from "./BookButton";
import s from "./CallDialog.module.css";

type Props = { phones: string[]; whatsappHref: string | null; mapsUrl: string; address: string };

/** Desktop call panel opened by any call-mode BookButton: numbers, copy buttons, directions. */
export function CallDialog({ phones, whatsappHref, mapsUrl, address }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const { lenis } = useSmoothScroll();

  useEffect(() => {
    const dlg = ref.current!;
    const open = () => {
      if (dlg.open) return;
      dlg.showModal();
      lenis?.stop();
    };
    const onClose = () => {
      lenis?.start();
      setCopied(null);
    };
    window.addEventListener(CALL_EVENT, open);
    dlg.addEventListener("close", onClose);
    return () => {
      window.removeEventListener(CALL_EVENT, open);
      dlg.removeEventListener("close", onClose);
    };
  }, [lenis]);

  const copy = async (p: string) => {
    try {
      await navigator.clipboard.writeText(p);
      setCopied(p);
    } catch {
      setCopied(null);
    }
  };

  return (
    <dialog
      ref={ref}
      className={s.dialog}
      aria-labelledby="call-title"
      data-lenis-prevent
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close(); // click on the backdrop
      }}
    >
      <div className={s.panel}>
        <button type="button" className={s.close} aria-label="Close" onClick={() => ref.current?.close()}>
          ×
        </button>
        <p className={s.eyebrow}>Book an appointment</p>
        <h2 id="call-title" className={s.title}>
          Call us <em>to book</em>
        </h2>
        <p className={s.lede}>Tell us what you&apos;d like done and we&apos;ll find a time that suits you. No advance payment.</p>

        <ul className={s.phones}>
          {phones.map((p) => (
            <li key={p} className={s.phone}>
              <a href={telHref(p)} className={s.number} data-track="call_click" data-track-location="call-dialog">
                <PhoneIcon size={18} />
                {p}
              </a>
              <button type="button" className={s.copy} onClick={() => copy(p)} aria-label={`Copy ${p}`}>
                {copied === p ? "Copied" : "Copy"}
              </button>
            </li>
          ))}
        </ul>
        <p className={s.live} aria-live="polite">
          {copied ? `${copied} copied to the clipboard` : ""}
        </p>

        <div className={s.foot}>
          {whatsappHref && (
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="btn-outline" data-track="whatsapp_click" data-track-location="call-dialog">
              Message on WhatsApp
            </a>
          )}
          <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className={s.directions} data-cta="call-dialog-directions">
            <span>{address}</span>
            Get directions →
          </a>
        </div>
      </div>
    </dialog>
  );
}
