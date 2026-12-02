export type BookingStatus = "confirmed" | "cancelled" | "completed" | "no_show";

export type BookingItem = {
  kind: "service" | "addon";
  id: string;
  name: string;
  durationMin: number;
  price: number;
  priceFrom?: boolean;
};

export type NotifyStatus = "sent" | "not_configured" | "failed";
export type NotifyType = "confirmation" | "cancellation" | "reschedule" | "reminder_24h" | "reminder_2h" | "new_booking";

export type NotificationLog = {
  channel: "whatsapp" | "email";
  to: "customer" | "salon";
  type: NotifyType;
  status: NotifyStatus;
  at: string;
};

export type Booking = {
  ref: string;
  idempotencyKey: string;
  status: BookingStatus;
  createdAt: string;
  updatedAt?: string;
  items: BookingItem[];
  durationMin: number;
  total: number;
  /** True when any item is priced "from". */
  totalFrom: boolean;
  date: string;
  startMin: number;
  /** startMin + durationMin (buffer is applied by availability, not stored). */
  endMin: number;
  stylistId: string | null;
  stylistChoice: "any" | "specific";
  name: string;
  phone: string;
  email: string | null;
  notes: string | null;
  whatsappOptIn: boolean;
  tokenHash: string;
  notifications: NotificationLog[];
  reminders: { h24?: string; h2?: string };
};

export type Block = {
  id: string;
  date: string;
  startMin: number;
  endMin: number;
  /** null = whole salon */
  stylistId: string | null;
  reason?: string;
  createdAt: string;
};

export type InsertResult = { status: "ok" } | { status: "conflict" } | { status: "duplicate"; booking: Booking };
