create table workspaces (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  -- Null means permanent. Only the owner has one like that.
  expires_at timestamptz
);
create index workspaces_expires_at on workspaces (expires_at);

create table users (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces (id) on delete cascade,
  email text not null unique,
  name text not null,
  role text not null check (role in ('admin', 'viewer')),
  password_hash text not null
);
create index users_workspace_id on users (workspace_id);

create table sessions (
  token_hash text primary key,
  user_id uuid not null references users (id) on delete cascade,
  -- True when the visitor came in without signing in.
  guest boolean not null default false,
  expires_at timestamptz not null
);
create index sessions_user_id on sessions (user_id);

create table products (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  sku text not null,
  category text not null,
  price_cents integer not null check (price_cents between 1 and 1000000),
  stock integer not null check (stock between 0 and 9999),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, sku)
);

create table rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits integer not null default 1,
  primary key (key, window_start)
);
