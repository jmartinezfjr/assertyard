create table orders (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces (id) on delete cascade,
  number integer not null,
  created_by uuid not null references users (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'cancelled', 'shipped')),
  coupon text,
  subtotal_cents integer not null,
  discount_cents integer not null,
  shipping_cents integer not null,
  tax_cents integer not null,
  total_cents integer not null,
  created_at timestamptz not null default now(),
  unique (workspace_id, number)
);

-- Name, SKU and price are copied, so later changes to a product do not rewrite old orders.
create table order_lines (
  order_id uuid not null references orders (id) on delete cascade,
  position integer not null,
  product_id uuid references products (id) on delete set null,
  name text not null,
  sku text not null,
  price_cents integer not null,
  quantity integer not null check (quantity > 0),
  primary key (order_id, position)
);
create index order_lines_product_id on order_lines (product_id);

create table order_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references orders (id) on delete cascade,
  status text not null,
  by_name text not null,
  reason text,
  at timestamptz not null default now()
);
create index order_events_order_id on order_events (order_id);
