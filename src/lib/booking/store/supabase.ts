import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import type { Salon } from "@/lib/salon/types";
import type { Block, Booking, InsertResult } from "../types";
import type { Store } from "./index";
import type { SlotCheck } from "./util";

/*
 * Production store. Tables + the atomic booking functions are created by
 * supabase/migrations/001_tukasa.sql. The service-role key is server-only.
 *   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
 */

export const supabaseConfigured = () => Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

type Row = {
  ref: string;
  idempotency_key: string;
  status: Booking["status"];
  created_at: string;
  updated_at: string | null;
  items: Booking["items"];
  duration_min: number;
  total: number;
  total_from: boolean;
  date: string;
  start_min: number;
  end_min: number;
  stylist_id: string | null;
  stylist_choice: Booking["stylistChoice"];
  name: string;
  phone: string;
  email: string | null;
  notes: string | null;
  whatsapp_opt_in: boolean;
  token_hash: string;
  notifications: Booking["notifications"];
  reminders: Booking["reminders"];
};

const toRow = (b: Booking): Row => ({
  ref: b.ref,
  idempotency_key: b.idempotencyKey,
  status: b.status,
  created_at: b.createdAt,
  updated_at: b.updatedAt ?? null,
  items: b.items,
  duration_min: b.durationMin,
  total: b.total,
  total_from: b.totalFrom,
  date: b.date,
  start_min: b.startMin,
  end_min: b.endMin,
  stylist_id: b.stylistId,
  stylist_choice: b.stylistChoice,
  name: b.name,
  phone: b.phone,
  email: b.email,
  notes: b.notes,
  whatsapp_opt_in: b.whatsappOptIn,
  token_hash: b.tokenHash,
  notifications: b.notifications,
  reminders: b.reminders,
});

const fromRow = (r: Row): Booking => ({
  ref: r.ref,
  idempotencyKey: r.idempotency_key,
  status: r.status,
  createdAt: r.created_at,
  updatedAt: r.updated_at ?? undefined,
  items: r.items,
  durationMin: r.duration_min,
  total: Number(r.total),
  totalFrom: r.total_from,
  date: r.date,
  startMin: r.start_min,
  endMin: r.end_min,
  stylistId: r.stylist_id,
  stylistChoice: r.stylist_choice,
  name: r.name,
  phone: r.phone,
  email: r.email,
  notes: r.notes,
  whatsappOptIn: r.whatsapp_opt_in,
  tokenHash: r.token_hash,
  notifications: r.notifications ?? [],
  reminders: r.reminders ?? {},
});

const patchToRow = (p: Partial<Booking>) => {
  const map: Record<string, keyof Row> = {
    status: "status",
    items: "items",
    durationMin: "duration_min",
    total: "total",
    totalFrom: "total_from",
    date: "date",
    startMin: "start_min",
    endMin: "end_min",
    stylistId: "stylist_id",
    name: "name",
    phone: "phone",
    email: "email",
    notes: "notes",
    whatsappOptIn: "whatsapp_opt_in",
    notifications: "notifications",
    reminders: "reminders",
  };
  const out: Record<string, unknown> = { updated_at: new Date().toISOString() };
  for (const [k, v] of Object.entries(p)) if (map[k]) out[map[k]] = v;
  return out;
};

export class SupabaseStore implements Store {
  readonly kind = "supabase" as const;
  private db: SupabaseClient;

  constructor() {
    this.db = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  private async rows(q: PromiseLike<{ data: unknown; error: { message: string } | null }>) {
    const { data, error } = await q;
    if (error) throw new Error(`Supabase: ${error.message}`);
    return ((data as Row[]) ?? []).map(fromRow);
  }

  listByDate(date: string) {
    return this.rows(this.db.from("bookings").select("*").eq("date", date));
  }
  listRange(from: string, to: string) {
    return this.rows(this.db.from("bookings").select("*").gte("date", from).lte("date", to).order("date").order("start_min"));
  }
  async getByRef(ref: string) {
    return (await this.rows(this.db.from("bookings").select("*").eq("ref", ref).limit(1)))[0] ?? null;
  }
  listByPhone(phone: string) {
    return this.rows(this.db.from("bookings").select("*").eq("phone", phone));
  }

  async insertIfFree(b: Booking, check: SlotCheck): Promise<InsertResult> {
    const { data, error } = await this.db.rpc("tukasa_book", {
      p: toRow(b),
      p_capacity: check.capacity,
      p_buffer: check.bufferMin,
    });
    if (error) throw new Error(`Supabase: ${error.message}`);
    if (data === "duplicate") {
      const existing = await this.rows(this.db.from("bookings").select("*").eq("idempotency_key", b.idempotencyKey).limit(1));
      return { status: "duplicate", booking: existing[0] };
    }
    return data === "ok" ? { status: "ok" } : { status: "conflict" };
  }

  async moveIfFree(ref: string, to: Pick<Booking, "date" | "startMin" | "endMin" | "stylistId">, check: SlotCheck) {
    const { data, error } = await this.db.rpc("tukasa_move", {
      p_ref: ref,
      p_date: to.date,
      p_start: to.startMin,
      p_end: to.endMin,
      p_stylist: to.stylistId,
      p_capacity: check.capacity,
      p_buffer: check.bufferMin,
    });
    if (error) throw new Error(`Supabase: ${error.message}`);
    return data === "ok" ? ("ok" as const) : ("conflict" as const);
  }

  async update(ref: string, patch: Partial<Booking>) {
    return (await this.rows(this.db.from("bookings").update(patchToRow(patch)).eq("ref", ref).select("*")))[0] ?? null;
  }

  async listBlocks(from?: string) {
    let q = this.db.from("blocks").select("*").order("date").order("start_min");
    if (from) q = q.gte("date", from);
    const { data, error } = await q;
    if (error) throw new Error(`Supabase: ${error.message}`);
    return (data ?? []).map(
      (r): Block => ({
        id: r.id,
        date: r.date,
        startMin: r.start_min,
        endMin: r.end_min,
        stylistId: r.stylist_id,
        reason: r.reason ?? undefined,
        createdAt: r.created_at,
      }),
    );
  }
  async addBlock(k: Block) {
    const { error } = await this.db.from("blocks").insert({
      id: k.id,
      date: k.date,
      start_min: k.startMin,
      end_min: k.endMin,
      stylist_id: k.stylistId,
      reason: k.reason ?? null,
      created_at: k.createdAt,
    });
    if (error) throw new Error(`Supabase: ${error.message}`);
  }
  async removeBlock(id: string) {
    const { error } = await this.db.from("blocks").delete().eq("id", id);
    if (error) throw new Error(`Supabase: ${error.message}`);
  }

  async getSettings() {
    const { data, error } = await this.db.from("settings").select("data").eq("id", 1).maybeSingle();
    if (error) throw new Error(`Supabase: ${error.message}`);
    return (data?.data as Partial<Salon>) ?? null;
  }
  async saveSettings(s: Salon) {
    const { error } = await this.db.from("settings").upsert({ id: 1, data: s, updated_at: new Date().toISOString() });
    if (error) throw new Error(`Supabase: ${error.message}`);
  }
}
