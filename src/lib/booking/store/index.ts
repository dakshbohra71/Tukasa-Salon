import type { Salon } from "@/lib/salon/types";
import type { Block, Booking, InsertResult } from "../types";
import type { SlotCheck } from "./util";

export { overlaps, type SlotCheck } from "./util";

export interface Store {
  readonly kind: "file" | "supabase";
  listByDate(date: string): Promise<Booking[]>;
  listRange(fromDate: string, toDate: string): Promise<Booking[]>;
  getByRef(ref: string): Promise<Booking | null>;
  listByPhone(phone: string): Promise<Booking[]>;
  /** Atomic: inserts only if the slot is still free (stylist overlap or capacity). */
  insertIfFree(b: Booking, check: SlotCheck): Promise<InsertResult>;
  /** Atomic: moves a booking only if the new slot is free (ignoring the booking itself). */
  moveIfFree(ref: string, to: Pick<Booking, "date" | "startMin" | "endMin" | "stylistId">, check: SlotCheck): Promise<"ok" | "conflict">;
  update(ref: string, patch: Partial<Booking>): Promise<Booking | null>;
  listBlocks(fromDate?: string): Promise<Block[]>;
  addBlock(b: Block): Promise<void>;
  removeBlock(id: string): Promise<void>;
  getSettings(): Promise<Partial<Salon> | null>;
  saveSettings(s: Salon): Promise<void>;
}

let cachedSettingsStore: Store | null = null;

/**
 * Legacy booking store accessor is intentionally disabled for bookings:
 * CRM MongoDB Atlas (`CRM_API_URL`) is the single source of truth for bookings,
 * availability, services, and customers. Never fall back to Supabase or JSON booking writes.
 */
export function getStore(): Store | null {
  return null;
}

/**
 * Optional Supabase store strictly for non-booking website settings/closures metadata.
 */
export function getSettingsStore(): Pick<Store, "getSettings" | "saveSettings"> | null {
  if (cachedSettingsStore) return cachedSettingsStore;
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { SupabaseStore } = require("./supabase") as typeof import("./supabase");
    cachedSettingsStore = new SupabaseStore();
  }
  return cachedSettingsStore;
}

