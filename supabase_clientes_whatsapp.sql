-- ============================================================================
-- CLIENTES WHATSAPP — base de clientes y prospectos sacada de WhatsApp Business
-- ============================================================================
-- Una fila por contacto (cliente, prospecto o lead). Se llenó con la revisión
-- de chats del 15-dic-2026 y de ahí en adelante se edita desde /admin/clientes-whatsapp.
-- Datos personales: RLS activo y SIN políticas → solo la service key (admin) lee/escribe.
-- Idempotente.
-- ============================================================================

create table if not exists public.clientes_whatsapp (
  id                 uuid primary key default gen_random_uuid(),
  nombre             text not null,
  telefono           text,                -- como se muestra (+61 4xx xxx xxx)
  telefono_wa        text,                -- solo dígitos, para wa.me
  email              text,
  servicio           text,
  destino            text,                -- USA, Australia, Canadá, Schengen, ...
  resultado          text not null default 'Sin respuesta / Ghost'
                       check (resultado in (
                         'En proceso','Cita agendada','Aprobada','Aprobada (por etiqueta)',
                         'Negada','Negada (por etiqueta)','Devolución','Cotizado – sin pago',
                         'Primer contacto / llamada','Sin respuesta / Ghost','Cerrado / no avanzó')),
  en_que_va          text,
  etiqueta_whatsapp  text,                -- etiqueta que tenía en WhatsApp Business
  ultimo_mensaje     date,
  notas              text,
  mensaje_whatsapp   text,                -- propuesta lista para enviar
  email_asunto       text,
  email_cuerpo       text,
  contactado_at      timestamptz,         -- cuándo se le envió la propuesta
  fuente             text not null default 'whatsapp_revision_2026_12',
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

comment on table public.clientes_whatsapp is
  'CRM de clientes y prospectos sacados de WhatsApp Business (revisión 15-dic-2026). Datos personales: solo admin (service key).';

create index if not exists clientes_whatsapp_resultado_idx on public.clientes_whatsapp (resultado);
create index if not exists clientes_whatsapp_ultimo_idx on public.clientes_whatsapp (ultimo_mensaje desc);

alter table public.clientes_whatsapp enable row level security;
revoke all on public.clientes_whatsapp from anon, authenticated;

create or replace function public.clientes_whatsapp_touch() returns trigger
language plpgsql set search_path = public as $$
begin new.updated_at := now(); return new; end $$;

drop trigger if exists clientes_whatsapp_touch on public.clientes_whatsapp;
create trigger clientes_whatsapp_touch before update on public.clientes_whatsapp
  for each row execute function public.clientes_whatsapp_touch();
