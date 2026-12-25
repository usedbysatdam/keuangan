-- Run this in Supabase SQL Editor before using the Telegram bot.
-- Dev-only: drops and recreates Telegram tables. Safe to run before first use.
--
-- Shape:
--   telegram_links : chat_id <-> app installation link
--   transactions   : one row per transaction, local object stored in `data` jsonb
--   bills          : extracted columns for reminder queries + full object in `data` jsonb

drop table if exists bills cascade;
drop table if exists transactions cascade;
drop table if exists telegram_links cascade;

create table telegram_links (
  id uuid primary key default gen_random_uuid(),
  chat_id bigint not null unique,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table transactions (
  id text primary key,
  chat_id bigint,
  data jsonb not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index if not exists idx_transactions_chat_id on transactions(chat_id);

create table bills (
  id text primary key,
  chat_id bigint,
  name text not null,
  amount bigint not null,
  due_date text not null,
  paid boolean not null default false,
  data jsonb not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index if not exists idx_bills_chat_id on bills(chat_id);
create index if not exists idx_bills_due_date on bills(due_date);

alter table transactions enable row level security;
alter table bills enable row level security;
alter table telegram_links enable row level security;

-- Demo: allow anon read/write (no auth yet). Tighten after Supabase Auth lands.
drop policy if exists "Allow all for demo" on transactions;
create policy "Allow all for demo" on transactions for all using (true) with check (true);

drop policy if exists "Allow all for demo" on bills;
create policy "Allow all for demo" on bills for all using (true) with check (true);

drop policy if exists "Allow all for demo" on telegram_links;
create policy "Allow all for demo" on telegram_links for all using (true) with check (true);
