-- ============================================================================
-- ASISTENTE DE VOZ — borradores que deja la empleada de voz (/admin/asistente)
-- ============================================================================
-- La asistente NO envía nada: escribe aquí y Cristian abre el correo o el
-- WhatsApp ya redactado y le da enviar.
-- Datos personales: RLS activo y SIN políticas → solo la service key (admin).
-- Idempotente.
-- ============================================================================

create table if not exists public.asistente_borradores (
  id          uuid primary key default gen_random_uuid(),
  cliente_id  uuid references public.clientes_whatsapp(id) on delete cascade,
  canal       text not null check (canal in ('correo', 'whatsapp')),
  asunto      text,
  mensaje     text not null,
  estado      text not null default 'pendiente' check (estado in ('pendiente', 'abierto', 'descartado')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists asistente_borradores_estado_idx on public.asistente_borradores (estado, created_at desc);

alter table public.asistente_borradores enable row level security;
revoke all on public.asistente_borradores from anon, authenticated;
