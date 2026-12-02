"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { BookButton } from "@/components/site/BookButton";
import { formatDuration, formatPrice } from "@/lib/booking/time";
import type { BookAction } from "@/lib/salon/book-action";
import type { Category, Service } from "@/lib/salon/types";
import { Head } from "./SectionHead";
import s from "./sections.module.css";

type Props = { categories: Category[]; services: Service[]; bookingOpen: boolean; book: BookAction | null; showDuration: boolean };

/** Full price menu: category tabs → collapsible sections. Rows deep-link into booking when it's open. */
export function PriceMenu({ categories, services, bookingOpen, book, showDuration }: Props) {
  const [tab, setTab] = useState(categories[0]?.id);
  const groups = useMemo(() => {
    const map = new Map<string, Service[]>();
    for (const x of services.filter((x) => x.categoryId === tab)) {
      const g = x.group ?? "";
      map.set(g, [...(map.get(g) ?? []), x]);
    }
    return [...map.entries()];
  }, [services, tab]);
  const count = (id: string) => services.filter((x) => x.categoryId === id).length;

  return (
    <section id="prices" data-chrome-zone="dark" data-bg="espresso" className={`${s.section} ${s.espresso}`} aria-labelledby="prices-title">
      <div className={s.inner} style={{ maxWidth: "56rem" }}>
        <Head
          eyebrow="Price menu"
          title={<span id="prices-title">Services &amp; prices</span>}
          intro="Our full menu for hair, beauty, makeup and nails. Length-based services are priced by hair length."
        />
        <div className={s.menuTabs} role="tablist" aria-label="Price menu categories">
          {categories.map((c) => (
            <button key={c.id} type="button" role="tab" aria-selected={tab === c.id} aria-controls="price-panel" className={s.menuTab} onClick={() => setTab(c.id)}>
              {c.label}
              <span className={s.menuCount}>{count(c.id)}</span>
            </button>
          ))}
        </div>
        <div id="price-panel" role="tabpanel" className={s.menuGroups}>
          {groups.map(([group, rows], gi) => (
            <details key={`${tab}-${group}`} className={s.menuGroup} open={gi === 0}>
              <summary className={s.menuGroupHead}>
                <span>{group || "Services"}</span>
                <span className={s.menuGroupMeta}>
                  {rows.length > 1 ? `from ${formatPrice(Math.min(...rows.map((r) => r.price)))}` : formatPrice(rows[0].price)}
                </span>
              </summary>
              <ul className={s.menuList}>
                {rows.map((x) => (
                  <li key={x.id} className={s.menuRow}>
                    <span className={s.menuName}>{x.label ?? x.name}</span>
                    <span className={s.menuPrice}>
                      {x.priceFrom ? "from " : ""}
                      {formatPrice(x.price)}
                    </span>
                    {showDuration && <span className={s.menuMeta}>{formatDuration(x.durationMin)}</span>}
                    {bookingOpen && (
                      <Link href={`/book?service=${x.id}`} className={`btn-outline ${s.menuBook}`} aria-label={`Book ${x.name}`} data-track="view_service" data-track-location={x.id}>
                        Book
                      </Link>
                    )}
                    {x.included && (
                      <details className={s.included}>
                        <summary>What&apos;s included</summary>
                        <p>{x.included}</p>
                      </details>
                    )}
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </div>
        {book && (
          <div className={s.menuCta}>
            <p>{book.kind === "call" ? "Found your service? Call us and we'll find a time that suits you." : "Found your service? Book it online."}</p>
            <BookButton action={book} cta="price-menu" className="btn-gold" primary />
          </div>
        )}
      </div>
    </section>
  );
}
