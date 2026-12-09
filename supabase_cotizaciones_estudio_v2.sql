-- ============================================================================
-- Cotizaciones Estudio v2 — Tarifas de visa configurables + Panel de ganancia
-- ============================================================================
-- Lo corre el dueño en el SQL Editor de Supabase ANTES de desplegar el código.
-- 100% aditiva e idempotente: se puede volver a correr sin duplicar ni pisar
-- cambios manuales hechos desde el admin.
--
-- MODELO DE ACCESO:
--   · RLS ACTIVADO y solo política para service_role (igual que
--     cotizaciones_estudio). Ningún dato interno sale con la anon key.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1) Tabla nueva: public.tarifas_visa (editable desde el admin)
-- ---------------------------------------------------------------------------
create table if not exists public.tarifas_visa (
  id             uuid primary key default gen_random_uuid(),
  codigo         text not null unique,
  descripcion    text not null,
  monto_aud      numeric(12,4) not null,
  vigente_desde  date not null,
  activa         boolean not null default true,
  notas          text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

comment on table public.tarifas_visa is
  'Tarifas oficiales de Visa 500 y recargos configurables desde el admin (sin tocar código). Para RECARGO_TARJETA_PCT, monto_aud almacena el porcentaje (ej. 1.4 = 1,4%).';

create index if not exists tarifas_visa_activa_idx on public.tarifas_visa (activa, vigente_desde desc);

-- Reutiliza el trigger de updated_at ya creado en supabase_cotizaciones_estudio.sql
create or replace function public.cotizaciones_estudio_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists tarifas_visa_set_updated_at on public.tarifas_visa;
create trigger tarifas_visa_set_updated_at
  before update on public.tarifas_visa
  for each row execute function public.cotizaciones_estudio_set_updated_at();

alter table public.tarifas_visa enable row level security;

drop policy if exists "service role full access tarifas_visa" on public.tarifas_visa;
create policy "service role full access tarifas_visa"
  on public.tarifas_visa
  for all
  to service_role
  using (true)
  with check (true);

-- Seed inicial (on conflict do nothing para respetar ediciones manuales futuras)
insert into public.tarifas_visa (codigo, descripcion, monto_aud, vigente_desde, activa, notas)
values
  (
    '500_ELICOS',
    'Visa 500 ELICOS / non-award (solo inglés), offshore u onshore',
    2050,
    '2026-07-01',
    true,
    'No paga recargo onshore (exento para ELICOS y cursos non-award).'
  ),
  (
    '500_ESTANDAR',
    'Visa 500 VET / Higher Ed, offshore',
    2500,
    '2026-07-01',
    true,
    'Tarifa base offshore para cursos VET y Higher Education.'
  ),
  (
    '500_RECARGO_ONSHORE',
    'Recargo onshore Visa 500 (no aplica a ELICOS ni non-award)',
    1500,
    '2026-11-28',
    true,
    'Se suma a 500_ESTANDAR cuando el estudiante es onshore en VET o Higher Ed.'
  ),
  (
    'RECARGO_TARJETA_PCT',
    '% de recargo por pago con tarjeta en ImmiAccount',
    1.4,
    '2026-07-01',
    true,
    'Porcentaje (1.4 = 1,4%). Verificar en ImmiAccount antes de usarlo.'
  )
on conflict (codigo) do nothing;

-- ---------------------------------------------------------------------------
-- 2) Columnas nuevas en public.cotizaciones_estudio
-- ---------------------------------------------------------------------------
-- Permite también tipo = 'HE' (Higher Ed) además de 'ELICOS' y 'VET'.
alter table public.cotizaciones_estudio
  drop constraint if exists cotizaciones_estudio_tipo_check;
alter table public.cotizaciones_estudio
  add constraint cotizaciones_estudio_tipo_check
    check (tipo is null or tipo in ('ELICOS', 'VET', 'HE'));

alter table public.cotizaciones_estudio
  add column if not exists visa_tarifa_codigo   text,
  add column if not exists visa_onshore         boolean not null default false,
  add column if not exists fee_servicio_latam   numeric(12,2) not null default 0,
  add column if not exists mostrar_fee_separado boolean not null default true,
  add column if not exists comision_pct         numeric(6,4),
  add column if not exists comision_aud         numeric(12,2),
  add column if not exists inscripcion_destino  text not null default 'por_confirmar',
  add column if not exists oshc_neto            numeric(12,2),
  add column if not exists costos_pago_pct      numeric(6,4),
  add column if not exists costos_pago_aud      numeric(12,2),
  add column if not exists ganancia_bruta       numeric(12,2),
  add column if not exists ganancia_neta        numeric(12,2),
  add column if not exists datos_por_confirmar  text[] not null default '{}';

alter table public.cotizaciones_estudio
  drop constraint if exists cotizaciones_estudio_inscripcion_destino_check;
alter table public.cotizaciones_estudio
  add constraint cotizaciones_estudio_inscripcion_destino_check
    check (inscripcion_destino in ('colegio', 'latam', 'por_confirmar'));

-- Sincroniza visa_onshore con student_type en las filas ya existentes
update public.cotizaciones_estudio
set visa_onshore = (student_type = 'onshore')
where visa_onshore is distinct from (student_type = 'onshore');

-- Documentación de columnas (clave para mantener separados datos públicos vs internos)
comment on column public.cotizaciones_estudio.visa_tarifa_codigo is
  'Código de tarifa aplicado desde tarifas_visa (ej. 500_ELICOS, 500_ESTANDAR).';
comment on column public.cotizaciones_estudio.visa_onshore is
  'Derivado de student_type = onshore; se guarda para auditar tarifas vigentes.';
comment on column public.cotizaciones_estudio.fee_servicio_latam is
  'AUD visible al cliente como "Acompañamiento LATAM VISA" cuando mostrar_fee_separado = true.';
comment on column public.cotizaciones_estudio.mostrar_fee_separado is
  'Si true, el PDF muestra Matrícula (neta/CoE) y Acompañamiento LATAM VISA en líneas separadas.';
comment on column public.cotizaciones_estudio.inscripcion_destino is
  'INTERNO: quién se queda con la inscripción (colegio | latam | por_confirmar). Nunca al PDF.';
comment on column public.cotizaciones_estudio.oshc_neto is
  'INTERNO: costo real del OSHC para calcular margen (oshc - oshc_neto). Nunca al PDF.';
comment on column public.cotizaciones_estudio.costos_pago_pct is
  'INTERNO: fracción 0–1 de costos de pago (ej. 0.0175 = 1,75%). Nunca al PDF.';
comment on column public.cotizaciones_estudio.costos_pago_aud is
  'INTERNO: total × costos_pago_pct. Nunca al PDF.';
comment on column public.cotizaciones_estudio.ganancia_bruta is
  'INTERNO: ganancia bruta confirmada de LATAM VISA en AUD. Nunca al PDF.';
comment on column public.cotizaciones_estudio.ganancia_neta is
  'INTERNO: ganancia bruta - costos_pago_aud en AUD. Nunca al PDF.';
comment on column public.cotizaciones_estudio.datos_por_confirmar is
  'INTERNO: lista de campos pendientes por confirmar (ej. {comision_pct,inscripcion_destino}). Nunca al PDF.';
