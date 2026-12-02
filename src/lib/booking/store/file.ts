import { promises as fs } from "node:fs";
import path from "node:path";

import type { Salon } from "@/lib/salon/types";
import type { Block, Booking, InsertResult } from "../types";
import type { Store } from "./index";
import { overlaps, type SlotCheck } from "./util";

/*
 * DEVELOPMENT STORE — JSON files in .data/ on this computer. Every read-check-write runs in
 * one process-wide lock, so parallel requests can't double-book. Not usable on Vercel.
 */

const DIR = path.join(process.cwd(), ".data");
const g = globalThis as unknown as { __tukasaLock?: Promise<unknown> };

function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const prev = g.__tukasaLock ?? Promise.resolve();
  const run = prev.then(fn, fn);
  g.__tukasaLock = run.catch(() => undefined);
  return run;
}

async function read<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await fs.readFile(path.join(DIR, file), "utf8")) as T;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return fallback;
    throw e;
  }
}

async function write(file: string, data: unknown) {
  await fs.mkdir(DIR, { recursive: true });
  const target = path.join(DIR, file);
  const tmp = `${target}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2), "utf8");
  await fs.rename(tmp, target);
}

const B = "bookings.json";
const K = "blocks.json";
const S = "settings.json";

export function slotTaken(all: Booking[], blocks: Block[], b: Pick<Booking, "date" | "startMin" | "endMin" | "stylistId">, check: SlotCheck, ignoreRef?: string) {
  const end = b.endMin + check.bufferMin;
  const active = all.filter((x) => x.status === "confirmed" && x.date === b.date && x.ref !== ignoreRef);
  const clash = active.filter((x) => overlaps(b.startMin, end, x.startMin, x.endMin + check.bufferMin));
  const blocked = blocks.some(
    (k) => k.date === b.date && (k.stylistId === null || k.stylistId === b.stylistId) && overlaps(b.startMin, b.endMin, k.startMin, k.endMin),
  );
  if (blocked) return true;
  if (b.stylistId) return clash.some((x) => x.stylistId === b.stylistId);
  return check.capacity !== null && clash.length >= check.capacity;
}

export class FileStore implements Store {
  readonly kind = "file" as const;

  async listByDate(date: string) {
    return (await read<Booking[]>(B, [])).filter((b) => b.date === date);
  }
  async listRange(from: string, to: string) {
    return (await read<Booking[]>(B, [])).filter((b) => b.date >= from && b.date <= to);
  }
  async getByRef(ref: string) {
    return (await read<Booking[]>(B, [])).find((b) => b.ref === ref) ?? null;
  }
  async listByPhone(phone: string) {
    return (await read<Booking[]>(B, [])).filter((b) => b.phone === phone);
  }

  insertIfFree(b: Booking, check: SlotCheck): Promise<InsertResult> {
    return withLock(async () => {
      const all = await read<Booking[]>(B, []);
      const dup = all.find((x) => x.idempotencyKey === b.idempotencyKey);
      if (dup) return { status: "duplicate", booking: dup };
      if (slotTaken(all, await read<Block[]>(K, []), b, check)) return { status: "conflict" };
      await write(B, [...all, b]);
      return { status: "ok" };
    });
  }

  moveIfFree(ref: string, to: Pick<Booking, "date" | "startMin" | "endMin" | "stylistId">, check: SlotCheck) {
    return withLock(async () => {
      const all = await read<Booking[]>(B, []);
      const b = all.find((x) => x.ref === ref);
      if (!b) return "conflict" as const;
      if (slotTaken(all, await read<Block[]>(K, []), to, check, ref)) return "conflict" as const;
      Object.assign(b, to, { updatedAt: new Date().toISOString(), reminders: {} });
      await write(B, all);
      return "ok" as const;
    });
  }

  update(ref: string, patch: Partial<Booking>) {
    return withLock(async () => {
      const all = await read<Booking[]>(B, []);
      const b = all.find((x) => x.ref === ref);
      if (!b) return null;
      Object.assign(b, patch, { updatedAt: new Date().toISOString() });
      await write(B, all);
      return b;
    });
  }

  async listBlocks(from?: string) {
    const all = await read<Block[]>(K, []);
    return from ? all.filter((k) => k.date >= from) : all;
  }
  addBlock(k: Block) {
    return withLock(async () => write(K, [...(await read<Block[]>(K, [])), k]));
  }
  removeBlock(id: string) {
    return withLock(async () => write(K, (await read<Block[]>(K, [])).filter((k) => k.id !== id)));
  }

  getSettings() {
    return read<Partial<Salon> | null>(S, null);
  }
  saveSettings(s: Salon) {
    return withLock(() => write(S, s));
  }
}
