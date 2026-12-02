-- Tukasa Salon — bookings schema.
-- Run once in Supabase → SQL Editor (or `supabase db push`). Safe to re-run.

create extension if not exists btree_gist;

create table if not exists public.bookings (
  ref              text primary key,
  idempotency_key  text not null unique,
  status           text not null default 'confirmed'
                     check (status in ('confirmed','cancelled','completed','no_show')),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz,
  items            jsonb not null,
  duration_min     int  not null check (duration_min > 0),
  total            numeric(10,2) not null,
  total_from       boolean not null default false,
  date             date not null,
  start_min        int  not null check (start_min between 0 and 1439),
  end_min          int  not null check (end_min > start_min),
  stylist_id       text,
  stylist_choice   text not null default 'any' check (stylist_choice in ('any','specific')),
  name             text not null,
  phone            text not null,
  email            text,
  notes            text,
  whatsapp_opt_in  boolean not null default true,
  token_hash       text not null,
  notifications    jsonb not null default '[]'::jsonb,
  reminders        jsonb not null default '{}'::jsonb
);

create index if not exists bookings_date_idx  on public.bookings (date, start_min);
create index if not exists bookings_phone_idx on public.bookings (phone);

-- Last line of defence: the same stylist can never hold two overlapping confirmed bookings.
do $$ begin
  alter table public.bookings add constraint bookings_no_stylist_overlap
    exclude using gist (stylist_id with =, date with =, int4range(start_min, end_min) with &&)
    where (status = 'confirmed' and stylist_id is not null);
exception when duplicate_object then null; end $$;

create table if not exists public.blocks (
  id          text primary key,
  date        date not null,
  start_min   int  not null,
  end_min     int  not null check (end_min > start_min),
  stylist_id  text,
  reason      text,
  created_at  timestamptz not null default now()
);
create index if not exists blocks_date_idx on public.blocks (date);

create table if not exists public.settings (
  id          int primary key default 1 check (id = 1),
  data        jsonb not null,
  updated_at  timestamptz not null default now()
);

-- Only the server (service-role key) touches these tables; no public access.
alter table public.bookings enable row level security;
alter table public.blocks   enable row level security;
alter table public.settings enable row level security;

-- Is [p_start, p_end) free on p_date? Buffer is added after every appointment.
create or replace function public.tukasa_slot_taken(
  p_date date, p_start int, p_end int, p_stylist text,
  p_capacity int, p_buffer int, p_ignore_ref text default null
) returns boolean language plpgsql as $$
declare clashes int;
begin
  if exists (
    select 1 from public.blocks k
    where k.date = p_date and (k.stylist_id is null or k.stylist_id = p_stylist)
      and k.start_min < p_end and p_start < k.end_min
  ) then return true; end if;

  select count(*) into clashes from public.bookings b
  where b.date = p_date and b.status = 'confirmed'
    and (p_ignore_ref is null or b.ref <> p_ignore_ref)
    and b.start_min < p_end + p_buffer and p_start < b.end_min + p_buffer
    and (p_stylist is null or b.stylist_id = p_stylist);

  if p_stylist is not null then return clashes > 0; end if;
  return p_capacity is not null and clashes >= p_capacity;
end $$;

-- Atomic create. Serialises all bookings for the same date with a transaction-level lock.
create or replace function public.tukasa_book(p jsonb, p_capacity int, p_buffer int)
returns text language plpgsql as $$
declare d date := (p->>'date')::date;
begin
  perform pg_advisory_xact_lock(hashtext('tukasa:' || d::text));

  if exists (select 1 from public.bookings where idempotency_key = p->>'idempotency_key') then
    return 'duplicate';
  end if;

  if public.tukasa_slot_taken(d, (p->>'start_min')::int, (p->>'end_min')::int,
                              nullif(p->>'stylist_id',''), p_capacity, p_buffer) then
    return 'conflict';
  end if;

  insert into public.bookings
  select * from jsonb_populate_record(null::public.bookings, p);
  return 'ok';
exception when exclusion_violation then
  return 'conflict';
end $$;

-- Atomic reschedule.
create or replace function public.tukasa_move(
  p_ref text, p_date date, p_start int, p_end int, p_stylist text, p_capacity int, p_buffer int
) returns text language plpgsql as $$
begin
  perform pg_advisory_xact_lock(hashtext('tukasa:' || p_date::text));
  if public.tukasa_slot_taken(p_date, p_start, p_end, p_stylist, p_capacity, p_buffer, p_ref) then
    return 'conflict';
  end if;
  update public.bookings
     set date = p_date, start_min = p_start, end_min = p_end, stylist_id = p_stylist,
         reminders = '{}'::jsonb, updated_at = now()
   where ref = p_ref and status = 'confirmed';
  return case when found then 'ok' else 'conflict' end;
exception when exclusion_violation then
  return 'conflict';
end $$;

revoke all on function public.tukasa_book(jsonb, int, int) from public, anon, authenticated;
revoke all on function public.tukasa_move(text, date, int, int, text, int, int) from public, anon, authenticated;
revoke all on function public.tukasa_slot_taken(date, int, int, text, int, int, text) from public, anon, authenticated;
