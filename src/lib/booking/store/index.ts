import type { Salon } from "@/lib/salon/types";
import type { Block, Booking, InsertResult } from "../types";
import { FileStore } from "./file";
import { SupabaseStore, supabaseConfigured } from "./supabase";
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

let cached: Store | null = null;

/**
 * Supabase when configured (required on Vercel), otherwise a local JSON file for development.
 * Returns null on Vercel without Supabase — the site then keeps online booking closed.
 */
export function getStore(): Store | null {
  if (cached) return cached;
  if (supabaseConfigured()) cached = new SupabaseStore();
  else if (!process.env.VERCEL) cached = new FileStore();
  return cached;
}

