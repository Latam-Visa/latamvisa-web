-- Carrito + pañuelo NOCTIVE · LATAM — LATAM VISA × NOCTIVE
-- Ejecutar en Supabase → SQL Editor. Se puede correr más de una vez.
-- No borra ni modifica filas existentes.

-- 1) Tipo de producto (para que Stripe diga "Bandana" o "Pañuelo")
alter table public.bandana_products
  add column if not exists tipo text not null default 'bandana'
  check (tipo in ('bandana', 'panuelo'));

-- 2) Una orden puede tener varios productos: detalle por producto
create table if not exists public.bandana_order_items (
  id             uuid primary key default gen_random_uuid(),
  order_id       uuid not null references public.bandana_orders(id) on delete cascade,
  product_id     uuid not null references public.bandana_products(id) on delete restrict,
  quantity       integer not null check (quantity between 1 and 10),
  unit_price_aud numeric(10,2) not null check (unit_price_aud >= 0),
  unique (order_id, product_id)
);
create index if not exists bandana_order_items_order_idx on public.bandana_order_items (order_id);

-- Las órdenes viejas (un solo producto) siguen igual; las nuevas guardan el detalle arriba.
alter table public.bandana_orders alter column product_id drop not null;
alter table public.bandana_orders alter column quantity   drop not null;

-- 3) Permisos: solo el servidor (service role), igual que las órdenes
alter table public.bandana_order_items enable row level security;
revoke all on public.bandana_order_items from anon, authenticated;
grant all on public.bandana_order_items to service_role;

-- 4) Marcar el pañuelo (creado con supabase/panuelo_producto.sql) como tipo 'panuelo'
update public.bandana_products set tipo = 'panuelo' where slug = 'panuelo-noctive-latam';

notify pgrst, 'reload schema';
