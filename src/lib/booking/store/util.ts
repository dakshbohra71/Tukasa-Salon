export type SlotCheck = { capacity: number | null; bufferMin: number };

/** Overlap test used by both stores and the availability engine. */
export const overlaps = (aStart: number, aEnd: number, bStart: number, bEnd: number) => aStart < bEnd && bStart < aEnd;
