-- Run this once in your Supabase project's SQL Editor (Dashboard → SQL Editor → New query)

create table if not exists users (
  id serial primary key,
  username text unique not null,
  password_hash text not null,
  pin_hash text not null,
  wallet_address text unique not null,
  balance bigint not null default 1000000,  -- stored in paise (₹10,000.00 starting balance)
  created_at timestamptz not null default now()
);

create table if not exists transactions (
  id serial primary key,
  from_user_id integer references users(id),
  to_user_id integer references users(id),
  from_address text not null,
  to_address text not null,
  from_username text not null,
  to_username text not null,
  amount bigint not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_tx_from on transactions(from_user_id);
create index if not exists idx_tx_to on transactions(to_user_id);
