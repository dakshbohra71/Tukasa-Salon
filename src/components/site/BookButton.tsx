"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import type { BookAction } from "@/lib/salon/book-action";

/** Window event that opens the desktop call panel (CallDialog). */
export const CALL_EVENT = "tukasa:call";

export function PhoneIcon({ className, size = 16 }: { className?: string; size?: number }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M5 3h3l2 5-2.5 1.5a11 11 0 0 0 5 5L14 12l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2Z" />
    </svg>
  );
}

type Props = {
  action: BookAction;
  /** analytics location, e.g. "hero", "reviews" */
  cta: string;
  /** appended to /book for online booking, e.g. "?category=hair" */
  query?: string;
  className?: string;
  children?: ReactNode;
  /** marks the button as a primary booking button (the mobile bar steps aside while it is visible) */
  primary?: boolean;
  /** show the phone icon in call mode (default true) */
  icon?: boolean;
  iconClassName?: string;
  magnetic?: boolean;
};

/**
 * One "Book appointment" button for the whole site. Online booking → /book. Otherwise it calls the
 * salon: on phones the tel: link dials straight away; on desktops (where tel: links usually do
 * nothing) it opens the call panel with both numbers and copy buttons.
 */
export function BookButton({ action, cta, query = "", className, children = "Book appointment", primary, icon = true, iconClassName, magnetic }: Props) {
  const common = {
    className,
    "data-cta": cta,
    "data-primary-cta": primary ? "" : undefined,
    "data-magnetic": magnetic ? "" : undefined,
  };
  if (action.kind === "online") {
    return (
      <Link href={`/book${query}`} {...common}>
        {children}
      </Link>
    );
  }
  return (
    <a
      href={action.href}
      {...common}
      data-track="call_click"
      data-track-location={cta}
      onClick={(e) => {
        if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return; // phones dial directly
        e.preventDefault();
        window.dispatchEvent(new CustomEvent(CALL_EVENT));
      }}
    >
      {icon && <PhoneIcon className={iconClassName} />}
      {children}
    </a>
  );
}
