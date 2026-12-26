alter table users
  add column active boolean not null default true,
  add column owner boolean not null default false,
  add column created_at timestamptz not null default now();
