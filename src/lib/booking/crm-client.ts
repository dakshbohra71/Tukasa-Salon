import type { Booking, BookingItem } from "@/lib/booking/types";
import { toMin } from "@/lib/booking/time";
import { site } from "@/lib/salon/content";
import type { AddOn, DayHours, Rules, Salon, Service } from "@/lib/salon/types";
import type { Day } from "./availability";

const CATALOGUE_TIMEOUT_MS = 12_000;
const MUTATION_TIMEOUT_MS = 35_000;

export class CrmClientError extends Error {
  constructor(
    message: string,
    public status = 500,
    public code = "crm_error",
    public extra: Record<string, unknown> = {},
  ) {
    super(message);
  }
}

export function getCrmApiUrl(): string | null {
  const raw = process.env.CRM_API_URL?.trim();
  if (!raw) return null;
  return raw.replace(/\/+$/, "");
}

export const crmConfigured = () => Boolean(getCrmApiUrl());

export function getCrmPortalUrl(): string | null {
  return process.env.CRM_ADMIN_URL?.trim()?.replace(/\/+$/, "") || getCrmApiUrl();
}

const minToHhmm = (min: number) =>
  `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

type CrmApiEnvelope<T> =
  | { success: true; data: T }
  | { success: false; error?: { code?: string; message?: string; details?: Record<string, unknown> } };

async function crmRequest<T>(
  path: string,
  options: {
    method?: "GET" | "POST";
    body?: unknown;
    headers?: Record<string, string>;
    timeoutMs?: number;
    retryTransientGet?: boolean;
  } = {},
): Promise<T> {
  const baseUrl = getCrmApiUrl();
  if (!baseUrl) {
    throw new CrmClientError("Online booking isn't configured right now.", 503, "crm_unconfigured");
  }

  const method = options.method ?? "GET";
  const timeoutMs = options.timeoutMs ?? (method === "GET" ? 25_000 : MUTATION_TIMEOUT_MS);
  const maxAttempts = method === "GET" && options.retryTransientGet !== false ? 2 : 1;

  let lastNetworkErr: unknown = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    let res: Response;
    try {
      res = await fetch(`${baseUrl}${path}`, {
        method,
        cache: "no-store",
        headers: {
          ...(options.body !== undefined ? { "Content-Type": "application/json" } : {}),
          ...(options.headers ?? {}),
        },
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (err) {
      lastNetworkErr = err;
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 600));
        continue;
      }
      throw new CrmClientError(
        "The booking system is waking up or temporarily unreachable. Please try again in a moment.",
        503,
        "crm_unavailable",
      );
    }

    if ((res.status === 502 || res.status === 503 || res.status === 504) && attempt < maxAttempts) {
      await new Promise((r) => setTimeout(r, 600));
      continue;
    }

    const payload = (await res.json().catch(() => null)) as CrmApiEnvelope<T> | null;
    if (!res.ok || !payload || !payload.success) {
      const errCode = payload && "error" in payload ? payload.error?.code || "crm_error" : "crm_error";
      const errMsg =
        payload && "error" in payload && payload.error?.message
          ? payload.error.message
          : res.status >= 500
            ? "The booking system is temporarily unavailable. Please try again shortly."
            : "Booking request could not be completed.";
      const details =
        payload && "error" in payload && payload.error?.details ? payload.error.details : {};
      const status = res.status >= 500 ? 503 : res.status;
      throw new CrmClientError(errMsg, status, errCode, details);
    }

    return payload.data;
  }

  console.error("CRM request failed after retries", lastNetworkErr);
  throw new CrmClientError(
    "The booking system is temporarily unavailable. Please try again in a moment.",
    503,
    "crm_unavailable",
  );
}

/* ------------------------------------------------------------------ Catalogue */

interface CrmPublicServiceItem {
  id: string;
  slug: string | null;
  name: string;
  category: string;
  websiteCategoryId: string | null;
  group: string | null;
  label: string | null;
  durationMinutes: number;
  bufferTimeMinutes: number;
  price: number;
  priceFrom: boolean;
  signature: boolean;
  description: string;
  addOnCategoryIds?: string[];
}

interface CrmCataloguePayload {
  services: CrmPublicServiceItem[];
  addOns: CrmPublicServiceItem[];
  count: number;
  slugToId: Record<string, string>;
  hours?: Record<string, DayHours>;
  rules?: Partial<Rules>;
}

const CRM_TO_WEBSITE_CATEGORY: Record<string, string> = {
  HAIRCUT: "hair",
  HAIR_COLOR: "hair",
  HAIR_SPA: "hair",
  FACIAL_SKINCARE: "beauty",
  MASSAGE_BODY: "beauty",
  WAXING_THREADING: "beauty",
  MAKEUP_BRIDAL: "makeup",
  NAILS: "nails",
  OTHER: "beauty",
};

export async function fetchCrmCatalogue(timeoutMs = CATALOGUE_TIMEOUT_MS): Promise<{
  services: Service[];
  addOns: AddOn[];
  hours?: Record<number, DayHours>;
  rules?: Partial<Rules>;
}> {
  const data = await crmRequest<CrmCataloguePayload>("/api/v1/public/services", {
    method: "GET",
    timeoutMs,
  });

  const services: Service[] = data.services.map((s) => ({
    id: s.slug || s.id,
    categoryId: s.websiteCategoryId || CRM_TO_WEBSITE_CATEGORY[s.category] || "hair",
    name: s.name,
    group: s.group ?? undefined,
    label: s.label ?? undefined,
    durationMin: s.durationMinutes,
    price: s.price,
    priceFrom: s.priceFrom || undefined,
    included: s.description || undefined,
    signature: s.signature || undefined,
  }));

  const addOns: AddOn[] = (data.addOns ?? []).map((a) => ({
    id: a.slug || a.id,
    name: a.name,
    durationMin: a.durationMinutes,
    price: a.price,
    categoryIds: a.addOnCategoryIds?.length
      ? a.addOnCategoryIds
      : [a.websiteCategoryId || CRM_TO_WEBSITE_CATEGORY[a.category] || "hair"],
  }));

  let hours: Record<number, DayHours> | undefined;
  if (data.hours) {
    hours = {};
    for (const [k, v] of Object.entries(data.hours)) {
      const idx = Number(k);
      if (!Number.isNaN(idx)) hours[idx] = v;
    }
  }

  return {
    services,
    addOns,
    hours,
    rules: data.rules,
  };
}

/* ------------------------------------------------------------------ Availability */

interface CrmSlotsPayload {
  date: string;
  closed: boolean;
  slots: Array<{ time: string; startMin: number; available: boolean }>;
  durationMinutes: number;
  bufferTimeMinutes: number;
  totalAmount: number;
  totalFrom?: boolean;
}

interface CrmNextSlotPayload {
  next: { date: string; time: string; startMin: number } | null;
  durationMinutes: number;
  totalAmount: number;
  totalFrom?: boolean;
}

function buildSlotsSearchParams(q: {
  serviceIds: string[];
  addOnIds: string[];
  stylist: string;
  date?: string;
  next?: boolean;
}) {
  const sp = new URLSearchParams();
  if (q.serviceIds.length) sp.set("serviceIds", q.serviceIds.join(","));
  if (q.addOnIds.length) sp.set("addOnIds", q.addOnIds.join(","));
  if (q.stylist && q.stylist !== "any") sp.set("staffId", q.stylist);
  if (q.date) sp.set("date", q.date);
  if (q.next) sp.set("next", "1");
  return sp.toString();
}

export async function fetchCrmAvailability(q: {
  serviceIds: string[];
  addOnIds: string[];
  stylist: string;
  date: string;
}): Promise<{
  slots: Array<{ startMin: number; available: boolean }>;
  durationMin: number;
  total: number;
  totalFrom: boolean;
}> {
  const qs = buildSlotsSearchParams(q);
  const data = await crmRequest<CrmSlotsPayload>(`/api/v1/public/slots?${qs}`, {
    method: "GET",
  });

  return {
    slots: (data.slots ?? []).map((s) => ({ startMin: s.startMin, available: s.available })),
    durationMin: data.durationMinutes,
    total: data.totalAmount,
    totalFrom: Boolean(data.totalFrom),
  };
}

export async function fetchCrmNextAvailable(q: {
  serviceIds: string[];
  addOnIds: string[];
  stylist: string;
  fromDate?: string;
}): Promise<{ date: string; startMin: number } | null> {
  const qs = buildSlotsSearchParams({ ...q, date: q.fromDate, next: true });
  const data = await crmRequest<CrmNextSlotPayload>(`/api/v1/public/slots?${qs}`, {
    method: "GET",
  });
  return data.next ? { date: data.next.date, startMin: data.next.startMin } : null;
}

export async function findNearestCrmSlots(
  q: { serviceIds: string[]; addOnIds: string[]; stylist: string; date: string },
  targetStartMin: number,
  count = 4,
): Promise<number[]> {
  try {
    const avail = await fetchCrmAvailability(q);
    return avail.slots
      .filter((s) => s.available)
      .sort((a, b) => Math.abs(a.startMin - targetStartMin) - Math.abs(b.startMin - targetStartMin))
      .slice(0, count)
      .sort((a, b) => a.startMin - b.startMin)
      .map((s) => s.startMin);
  } catch {
    return [];
  }
}

/* ------------------------------------------------------------------ Bookings */

interface CrmServiceSnapshot {
  id: string;
  slug: string | null;
  name: string;
  durationMinutes: number;
  price: number;
  priceFrom?: boolean;
}

interface CrmBookingCreatePayload {
  bookingReference: string;
  manageToken: string;
  status: string;
  services: CrmServiceSnapshot[];
  addOns: CrmServiceSnapshot[];
  durationMinutes: number;
  totalAmount: number;
  totalFrom?: boolean;
  staffName: string;
  date: string;
  startTime: string;
  endTime: string;
}

function mapCrmStatus(crmStatus: string): Booking["status"] {
  switch (crmStatus) {
    case "CANCELLED":
      return "cancelled";
    case "COMPLETED":
      return "completed";
    case "NO_SHOW":
      return "no_show";
    default:
      return "confirmed";
  }
}

export async function createCrmBooking(input: {
  serviceIds: string[];
  addOnIds: string[];
  stylist: string;
  date: string;
  startMin: number;
  name: string;
  phone: string;
  email?: string;
  notes?: string;
  whatsappOptIn: boolean;
  idempotencyKey: string;
}): Promise<{ ref: string; token: string | null; booking: Booking; duplicate?: boolean }> {
  try {
    const data = await crmRequest<CrmBookingCreatePayload>("/api/v1/public/bookings", {
      method: "POST",
      body: {
        serviceIds: input.serviceIds,
        addOnIds: input.addOnIds,
        date: input.date,
        startTime: minToHhmm(input.startMin),
        customerName: input.name,
        customerPhone: input.phone,
        customerEmail: input.email || undefined,
        staffId: input.stylist !== "any" ? input.stylist : undefined,
        notes: input.notes || undefined,
        whatsappOptIn: input.whatsappOptIn,
        idempotencyKey: input.idempotencyKey,
      },
    });

    const items: BookingItem[] = [
      ...(data.services ?? []).map((s) => ({
        kind: "service" as const,
        id: s.slug || s.id,
        name: s.name,
        durationMin: s.durationMinutes,
        price: s.price,
        priceFrom: s.priceFrom,
      })),
      ...(data.addOns ?? []).map((a) => ({
        kind: "addon" as const,
        id: a.slug || a.id,
        name: a.name,
        durationMin: a.durationMinutes,
        price: a.price,
      })),
    ];

    const booking: Booking = {
      ref: data.bookingReference,
      idempotencyKey: input.idempotencyKey,
      status: mapCrmStatus(data.status),
      createdAt: new Date().toISOString(),
      items,
      durationMin: data.durationMinutes,
      total: data.totalAmount,
      totalFrom: Boolean(data.totalFrom),
      date: data.date,
      startMin: toMin(data.startTime),
      endMin: toMin(data.endTime),
      stylistId: null,
      stylistChoice: input.stylist === "any" ? "any" : "specific",
      name: input.name,
      phone: input.phone,
      email: input.email ?? null,
      notes: input.notes ?? null,
      whatsappOptIn: input.whatsappOptIn,
      tokenHash: "",
      notifications: [],
      reminders: {},
    };

    return { ref: data.bookingReference, token: data.manageToken, booking };
  } catch (err) {
    if (err instanceof CrmClientError) {
      if (err.code === "DUPLICATE_BOOKING") {
        const ref = String(err.extra.bookingReference ?? "");
        const stubBooking: Booking = {
          ref,
          idempotencyKey: input.idempotencyKey,
          status: mapCrmStatus(String(err.extra.status ?? "CONFIRMED")),
          createdAt: new Date().toISOString(),
          items: [],
          durationMin: 0,
          total: 0,
          totalFrom: false,
          date: input.date,
          startMin: input.startMin,
          endMin: input.startMin,
          stylistId: null,
          stylistChoice: input.stylist === "any" ? "any" : "specific",
          name: input.name,
          phone: input.phone,
          email: input.email ?? null,
          notes: input.notes ?? null,
          whatsappOptIn: input.whatsappOptIn,
          tokenHash: "",
          notifications: [],
          reminders: {},
        };
        return { ref, token: null, booking: stubBooking, duplicate: true };
      }

      if (
        err.code === "SLOT_ALREADY_BOOKED" ||
        err.code === "SALON_CLOSED" ||
        err.code === "STAFF_UNAVAILABLE"
      ) {
        const nearest = await findNearestCrmSlots(
          {
            serviceIds: input.serviceIds,
            addOnIds: input.addOnIds,
            stylist: input.stylist,
            date: input.date,
          },
          input.startMin,
        );
        throw new CrmClientError(
          "That slot was just booked. Here are the nearest available times.",
          409,
          "slot_taken",
          { nearest },
        );
      }
    }
    throw err;
  }
}

interface CrmPublicLookupPayload {
  bookingReference: string;
  status: string;
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  totalAmount: number;
  services: CrmServiceSnapshot[];
  addOns: CrmServiceSnapshot[];
  staffId: string | null;
  staffName: string;
  customerFirstName: string;
  canChange: boolean;
  confirmationSentAt: string | null;
  reminderSentAt: string | null;
}

export async function fetchCrmBookingWithToken(
  ref: string,
  token: string | undefined,
): Promise<Booking | null> {
  if (!token || !crmConfigured()) return null;

  try {
    const data = await crmRequest<CrmPublicLookupPayload>(
      `/api/v1/public/bookings/${encodeURIComponent(ref)}`,
      {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
      },
    );

    const items: BookingItem[] = [
      ...(data.services ?? []).map((s) => ({
        kind: "service" as const,
        id: s.slug || s.id,
        name: s.name,
        durationMin: s.durationMinutes,
        price: s.price,
        priceFrom: s.priceFrom,
      })),
      ...(data.addOns ?? []).map((a) => ({
        kind: "addon" as const,
        id: a.slug || a.id,
        name: a.name,
        durationMin: a.durationMinutes,
        price: a.price,
      })),
    ];

    const notifications: Booking["notifications"] = [];
    if (data.confirmationSentAt) {
      notifications.push({
        channel: "whatsapp",
        to: "customer",
        type: "confirmation",
        status: "sent",
        at: data.confirmationSentAt,
      });
    }

    return {
      ref: data.bookingReference,
      idempotencyKey: "",
      status: mapCrmStatus(data.status),
      createdAt: data.confirmationSentAt || new Date().toISOString(),
      items,
      durationMin: data.durationMinutes,
      total: data.totalAmount,
      totalFrom: items.some((i) => Boolean(i.priceFrom)),
      date: data.date,
      startMin: toMin(data.startTime),
      endMin: toMin(data.endTime),
      stylistId: data.staffId,
      stylistChoice: data.staffId ? "specific" : "any",
      name: data.customerFirstName || "Guest",
      phone: "",
      email: null,
      notes: null,
      whatsappOptIn: true,
      tokenHash: "",
      notifications,
      reminders: data.reminderSentAt ? { h24: data.reminderSentAt } : {},
    };
  } catch (err) {
    if (err instanceof CrmClientError && (err.status === 401 || err.status === 403 || err.status === 404)) {
      return null;
    }
    throw err;
  }
}

export async function cancelCrmBooking(
  ref: string,
  token: string,
): Promise<{ status: Booking["status"] }> {
  try {
    const data = await crmRequest<{ bookingReference: string; status: string }>(
      `/api/v1/public/bookings/${encodeURIComponent(ref)}/cancel`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: {},
      },
    );
    return { status: mapCrmStatus(data.status) };
  } catch (err) {
    if (err instanceof CrmClientError) {
      if (err.status === 401 || err.status === 403 || err.status === 404) {
        throw new CrmClientError("Booking not found.", 404, "not_found");
      }
      if (err.status === 409) {
        throw new CrmClientError(
          "This appointment can no longer be cancelled online. Please contact the salon.",
          409,
          "too_late",
        );
      }
    }
    throw err;
  }
}

export async function rescheduleCrmBooking(
  ref: string,
  input: { token: string; date: string; startMin: number; booking?: Booking | null },
): Promise<{ ref: string; date: string; startMin: number }> {
  try {
    const data = await crmRequest<{
      bookingReference: string;
      status: string;
      date: string;
      startTime: string;
    }>(`/api/v1/public/bookings/${encodeURIComponent(ref)}/reschedule`, {
      method: "POST",
      headers: { Authorization: `Bearer ${input.token}` },
      body: {
        date: input.date,
        startTime: minToHhmm(input.startMin),
      },
    });
    return {
      ref: data.bookingReference,
      date: data.date,
      startMin: toMin(data.startTime),
    };
  } catch (err) {
    if (err instanceof CrmClientError) {
      if (err.status === 401 || err.status === 403 || err.status === 404) {
        throw new CrmClientError("Booking not found.", 404, "not_found");
      }
      if (err.code === "RESCHEDULE_WINDOW_CLOSED" || err.code === "INVALID_STATE") {
        throw new CrmClientError(
          "This appointment can no longer be changed online. Please contact the salon.",
          409,
          "too_late",
        );
      }
      if (
        err.code === "SLOT_ALREADY_BOOKED" ||
        err.code === "SALON_CLOSED" ||
        err.code === "STAFF_UNAVAILABLE"
      ) {
        const serviceIds =
          input.booking?.items.filter((i) => i.kind === "service").map((i) => i.id) ?? [];
        const addOnIds =
          input.booking?.items.filter((i) => i.kind === "addon").map((i) => i.id) ?? [];
        const nearest = serviceIds.length
          ? await findNearestCrmSlots(
              {
                serviceIds,
                addOnIds,
                stylist:
                  input.booking?.stylistChoice === "specific" && input.booking.stylistId
                    ? input.booking.stylistId
                    : "any",
                date: input.date,
              },
              input.startMin,
            )
          : [];
        throw new CrmClientError(
          "That slot was just booked. Here are the nearest available times.",
          409,
          "slot_taken",
          { nearest },
        );
      }
    }
    throw err;
  }
}

export function buildBookableDaysFromSalon(salon: Salon, nowDate: string): Day[] {
  return Array.from({ length: salon.rules.bookingWindowDays }, (_, i) => {
    const [y, m, d] = nowDate.split("-").map(Number);
    const date = new Date(Date.UTC(y, m - 1, d + i)).toISOString().slice(0, 10);
    const wd = new Date(Date.UTC(y, m - 1, d + i)).getUTCDay();
    const open = !salon.closures.includes(date) && salon.hours[wd] !== null;
    return { date, open };
  });
}

export function getWebsiteSalonMetadata() {
  return {
    name: site.name,
    address: site.address,
  };
}
