-- ============================================================================
-- PORTAL DE CLIENTES (visa de estudiante) — migración
-- ============================================================================
-- Lo corre el dueño a mano en el SQL Editor de Supabase ANTES de desplegar el
-- código. Idempotente: se puede volver a correr sin duplicar ni romper nada.
--
-- MODELO DE ACCESO (mismo criterio que el portal de /mi-cuenta):
--   · El navegador (anon key + sesión del cliente) SOLO puede LEER lo suyo,
--     filtrado por user_id = auth.uid(). Nada de INSERT/UPDATE/DELETE desde el
--     navegador: una política de UPDATE dejaría editar cualquier columna
--     (estado, nota_admin, ...). Toda escritura va por el servidor con la
--     service key, que primero verifica que el registro es del cliente.
--   · El admin (cookie admin_auth) usa la service key → ve y edita todo.
--   · cotizaciones_estudio sigue SIN política para el cliente. El portal lee
--     solo de la vista cotizaciones_estudio_cliente, que NO tiene matricula_neta,
--     comision_*, costos_pago_*, ganancia_*, oshc_neto, inscripcion_destino,
--     notas_internas, precio_semana_neto ni datos_por_confirmar.
--   · Storage: bucket privado documentos-estudiantes SIN políticas para
--     anon/authenticated. Subidas con URL firmada que genera el servidor y
--     descargas con URL firmada de corta duración.
--
-- Orden del archivo: 1 clientes · 2 cotizaciones · 3 pagos · 4 documentos ·
-- 5 vista · 6 permisos/RLS · 7 storage · 8 funciones de siembra · 9 seed Katherine
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1) clientes_portal
-- ---------------------------------------------------------------------------
create table if not exists public.clientes_portal (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid unique references auth.users(id) on delete set null,
  nombre            text not null default '',
  email             text,
  telefono          text,
  invite_token      text not null unique
                      default replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''),
  invite_expira_at  timestamptz not null default (now() + interval '14 days'),
  activado_at       timestamptz,
  created_at        timestamptz not null default now()
);

comment on table public.clientes_portal is
  'Estudiantes con acceso al portal /portal. user_id queda null hasta que activan con el link de invitación (invite_token, 14 días).';
comment on column public.clientes_portal.invite_token is
  'Solo se lee desde el servidor (service key). Nunca se expone con la anon key.';

create index if not exists clientes_portal_email_idx on public.clientes_portal (lower(email));

-- ---------------------------------------------------------------------------
-- 2) cotizaciones_estudio: cliente + estado del proceso
-- ---------------------------------------------------------------------------
alter table public.cotizaciones_estudio
  add column if not exists cliente_id uuid references public.clientes_portal(id) on delete set null,
  add column if not exists estado_proceso text not null default 'reserva';

alter table public.cotizaciones_estudio
  drop constraint if exists cotizaciones_estudio_estado_proceso_check;
alter table public.cotizaciones_estudio
  add constraint cotizaciones_estudio_estado_proceso_check
    check (estado_proceso in ('reserva','documentos','carta_oferta','coe','visa_aplicada','visa_aprobada','viaje'));

create index if not exists cotizaciones_estudio_cliente_idx on public.cotizaciones_estudio (cliente_id);

comment on column public.cotizaciones_estudio.estado_proceso is
  'Etapa del proceso que ve el estudiante en el portal: reserva → documentos → carta_oferta → coe → visa_aplicada → visa_aprobada → viaje.';

-- ---------------------------------------------------------------------------
-- 3) pagos_estudio (cada cuota del plan, con estado)
--    plan_pagos (jsonb) sigue siendo lo que se cotiza; esta tabla es el
--    seguimiento real de cada cuota (pendiente / pagado) y su comprobante.
-- ---------------------------------------------------------------------------
create table if not exists public.pagos_estudio (
  id                uuid primary key default gen_random_uuid(),
  cotizacion_id     uuid not null references public.cotizaciones_estudio(id) on delete cascade,
  orden             int  not null,
  concepto          text not null,
  monto             numeric(12,2) not null default 0,
  fecha_limite      date,                       -- null = por confirmar
  por_confirmar     boolean not null default false,
  estado            text not null default 'pendiente'
                      check (estado in ('pendiente','pagado')),
  fecha_pago        date,
  comprobante_path  text,                       -- <cotizacion_id>/comprobantes/<archivo>
  comprobante_at    timestamptz,
  created_at        timestamptz not null default now(),
  unique (cotizacion_id, orden)
);

create index if not exists pagos_estudio_cotizacion_idx on public.pagos_estudio (cotizacion_id, orden);

-- ---------------------------------------------------------------------------
-- 4) documentos_requeridos + documentos_archivos (varios archivos por documento)
-- ---------------------------------------------------------------------------
create table if not exists public.documentos_requeridos (
  id             uuid primary key default gen_random_uuid(),
  cotizacion_id  uuid not null references public.cotizaciones_estudio(id) on delete cascade,
  codigo         text not null,
  nombre         text not null,
  descripcion    text,                           -- en español, explicado fácil
  origen         text not null default 'cliente' check (origen in ('cliente','latam')),
                                                 -- 'latam' = lo preparamos nosotros (sin subida del cliente)
  obligatorio    boolean not null default true,
  orden          int not null default 0,
  estado         text not null default 'pendiente'
                   check (estado in ('pendiente','subido','revisado','rechazado')),
  nota_admin     text,
  subido_at      timestamptz,
  created_at     timestamptz not null default now(),
  unique (cotizacion_id, codigo)
);

create index if not exists documentos_requeridos_cotizacion_idx on public.documentos_requeridos (cotizacion_id, orden);

create table if not exists public.documentos_archivos (
  id             uuid primary key default gen_random_uuid(),
  documento_id   uuid not null references public.documentos_requeridos(id) on delete cascade,
  path           text not null,                  -- <cotizacion_id>/<codigo>/<archivo>
  nombre         text not null,
  tamano_bytes   bigint,
  subido_por     text not null default 'cliente' check (subido_por in ('cliente','admin')),
  subido_at      timestamptz not null default now()
);

create index if not exists documentos_archivos_doc_idx on public.documentos_archivos (documento_id);

-- ---------------------------------------------------------------------------
-- 5) Vista para el portal: cotización SIN campos internos
--    Se ejecuta con los permisos del dueño (no security_invoker) y filtra por
--    el cliente de la sesión, así el cliente no necesita acceso a la tabla.
-- ---------------------------------------------------------------------------
create or replace view public.cotizaciones_estudio_cliente as
select
  q.id,
  q.cliente_id,
  q.estado_proceso,
  q.nombre,
  q.colegio,
  q.colegio_nombre_completo,
  q.tipo,
  q.curso,
  q.cricos,
  q.semanas_enrolment,
  q.semanas_pagas,
  q.semanas_gratis,
  q.duracion_texto,
  q.vacaciones_semanas,
  q.fecha_inicio,
  q.promo_banner,
  q.extras_gratis,
  q.matricula_cliente,
  q.materiales,
  q.inscripcion,
  q.oshc,
  q.visa,
  q.fee_servicio_latam,
  q.mostrar_fee_separado,
  q.total,
  q.solvencia_aud,
  q.student_type,
  q.created_at
from public.cotizaciones_estudio q
join public.clientes_portal c on c.id = q.cliente_id
where c.user_id = auth.uid();

comment on view public.cotizaciones_estudio_cliente is
  'Lo único que el portal lee de cotizaciones_estudio. Sin matricula_neta, comision_*, costos_pago_*, ganancia_*, oshc_neto, inscripcion_destino, notas_internas, precio_semana_neto, datos_por_confirmar.';

-- ---------------------------------------------------------------------------
-- 6) Permisos y RLS
-- ---------------------------------------------------------------------------
alter table public.clientes_portal       enable row level security;
alter table public.pagos_estudio         enable row level security;
alter table public.documentos_requeridos enable row level security;
alter table public.documentos_archivos   enable row level security;

-- Se parte de cero: ni anon ni authenticated escriben nada desde el navegador.
revoke all on table public.clientes_portal       from anon, authenticated;
revoke all on table public.pagos_estudio         from anon, authenticated;
revoke all on table public.documentos_requeridos from anon, authenticated;
revoke all on table public.documentos_archivos   from anon, authenticated;
revoke all on table public.cotizaciones_estudio_cliente from anon, authenticated;

-- Solo lectura para el cliente logueado (y solo de lo suyo, vía RLS / vista).
grant select on public.clientes_portal       to authenticated;
grant select on public.pagos_estudio         to authenticated;
grant select on public.documentos_requeridos to authenticated;
grant select on public.documentos_archivos   to authenticated;
grant select on public.cotizaciones_estudio_cliente to authenticated;

-- Service role (admin, servidor): acceso completo.
drop policy if exists "service role clientes_portal" on public.clientes_portal;
create policy "service role clientes_portal" on public.clientes_portal
  for all to service_role using (true) with check (true);
drop policy if exists "service role pagos_estudio" on public.pagos_estudio;
create policy "service role pagos_estudio" on public.pagos_estudio
  for all to service_role using (true) with check (true);
drop policy if exists "service role documentos_requeridos" on public.documentos_requeridos;
create policy "service role documentos_requeridos" on public.documentos_requeridos
  for all to service_role using (true) with check (true);
drop policy if exists "service role documentos_archivos" on public.documentos_archivos;
create policy "service role documentos_archivos" on public.documentos_archivos
  for all to service_role using (true) with check (true);

-- Cliente: SELECT de lo suyo.
drop policy if exists "cliente lee su perfil" on public.clientes_portal;
create policy "cliente lee su perfil" on public.clientes_portal
  for select to authenticated using (user_id = auth.uid());

-- Las políticas NO pueden consultar cotizaciones_estudio directo: el cliente no
-- tiene permiso sobre esa tabla y el subselect devolvería siempre vacío. Se
-- apoyan en la vista cotizaciones_estudio_cliente, que ya filtra por la sesión.
drop policy if exists "cliente lee sus pagos" on public.pagos_estudio;
create policy "cliente lee sus pagos" on public.pagos_estudio
  for select to authenticated using (
    exists (select 1 from public.cotizaciones_estudio_cliente v where v.id = pagos_estudio.cotizacion_id)
  );

drop policy if exists "cliente lee sus documentos" on public.documentos_requeridos;
create policy "cliente lee sus documentos" on public.documentos_requeridos
  for select to authenticated using (
    exists (select 1 from public.cotizaciones_estudio_cliente v where v.id = documentos_requeridos.cotizacion_id)
  );

-- documentos_requeridos ya está filtrada por RLS para este usuario.
drop policy if exists "cliente lee sus archivos" on public.documentos_archivos;
create policy "cliente lee sus archivos" on public.documentos_archivos
  for select to authenticated using (
    exists (select 1 from public.documentos_requeridos d where d.id = documentos_archivos.documento_id)
  );

-- (cotizaciones_estudio ya tiene RLS activado y solo política de service_role:
--  el cliente no puede leerla directo, solo a través de la vista.)

-- ---------------------------------------------------------------------------
-- 7) Storage: bucket privado documentos-estudiantes
--    Sin políticas en storage.objects para anon/authenticated → solo el
--    servidor (service key) crea URLs firmadas de subida y descarga.
--    Límite 10 MB y solo PDF / JPG / PNG, también a nivel de bucket.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'documentos-estudiantes', 'documentos-estudiantes', false, 10485760,
  array['application/pdf', 'image/jpeg', 'image/png']
)
on conflict (id) do update
  set public = false,
      file_size_limit = 10485760,
      allowed_mime_types = array['application/pdf', 'image/jpeg', 'image/png'];

-- ---------------------------------------------------------------------------
-- 8) Funciones de siembra (idempotentes; solo service_role las ejecuta)
-- ---------------------------------------------------------------------------

-- 8a) Plantilla de documentos Visa 500 · ELICOS · offshore desde Colombia.
--     No pisa nada si el documento ya existe (el admin puede editar la lista).
--     La lista vive en la tabla plantillas_documentos_estudio: para otro tipo de
--     visa se agrega otra plantilla (otro valor en "plantilla"), sin tocar código.
create table if not exists public.plantillas_documentos_estudio (
  plantilla    text not null,                    -- ej. 'visa500_elicos_offshore'
  codigo       text not null,
  nombre       text not null,
  descripcion  text,
  origen       text not null default 'cliente' check (origen in ('cliente','latam')),
  obligatorio  boolean not null default true,
  orden        int not null default 0,
  primary key (plantilla, codigo)
);

alter table public.plantillas_documentos_estudio enable row level security;
revoke all on table public.plantillas_documentos_estudio from anon, authenticated;
drop policy if exists "service role plantillas_documentos_estudio" on public.plantillas_documentos_estudio;
create policy "service role plantillas_documentos_estudio" on public.plantillas_documentos_estudio
  for all to service_role using (true) with check (true);

insert into public.plantillas_documentos_estudio (plantilla, codigo, nombre, descripcion, origen, obligatorio, orden)
  select 'visa500_elicos_offshore', v.codigo, v.nombre, v.descripcion, v.origen, v.obligatorio, v.orden
  from (values
    -- Obligatorios (los subes tú)
    ('pasaporte', 'Pasaporte vigente (hoja de datos)',
     'Es tu documento principal para la visa. Sube la hoja donde aparecen tu foto y tus datos, con buena luz y sin cortar los bordes. Revisa que no venza pronto.',
     'cliente', true, 10),
    ('cedula', 'Cédula de ciudadanía, ambos lados',
     'Sirve para confirmar tu identidad en Colombia. Sube el frente y el reverso, bien legibles.',
     'cliente', true, 20),
    ('foto', 'Foto tipo pasaporte, fondo blanco',
     'Una foto reciente de frente, con fondo blanco liso y sin gafas ni gorra. Se usa en tu solicitud de visa.',
     'cliente', true, 30),
    ('estudios', 'Diplomas y actas de grado (bachillerato y universidad, si tiene)',
     'Muestran tu formación hasta hoy. Sube el diploma o el acta de grado de bachillerato y, si estudiaste en la universidad, también el de la universidad.',
     'cliente', true, 40),
    ('extractos', 'Extractos bancarios de los últimos 3 meses (propios o del patrocinador)',
     'Con esto mostramos de dónde sale el dinero para tu estudio y tu estadía. Descárgalos desde la página o la app de tu banco, en PDF y completos.',
     'cliente', true, 50),
    ('laboral', 'Certificados laborales actuales y anteriores',
     'Cuentan tu experiencia de trabajo: cargo, fechas y salario. Pídelos a tu empresa actual y a las anteriores si los tienes.',
     'cliente', true, 60),
    ('cv', 'Hoja de vida',
     'Un resumen de tu estudio y tu trabajo. No tiene que ser perfecta; si no la tienes, cuéntanos y te orientamos.',
     'cliente', true, 70),
    ('arraigo', 'Pruebas de vínculos con Colombia (familia, propiedades, trabajo o estudios a los que vuelves)',
     'Son documentos que muestran lo que te une a Colombia: familia, casa, trabajo o estudios a los que piensas volver. Ayudan a contar tu historia con claridad.',
     'cliente', true, 80),
    -- Si aplica
    ('patrocinador', 'Si alguien te patrocina: su carta, su cédula, sus extractos y prueba de parentesco',
     'Solo si otra persona te ayuda con los gastos. Sube su carta, su cédula, sus extractos y un documento que muestre el parentesco (por ejemplo, el registro civil).',
     'cliente', false, 90),
    ('estado_civil', 'Registro civil de matrimonio o declaración de unión marital, si aplica',
     'Solo si estás casada(o) o en unión marital de hecho. Ayuda a completar tu perfil familiar.',
     'cliente', false, 100),
    ('visas_previas', 'Visas anteriores y sellos de viajes (ayudan a tu historial)',
     'Si ya has viajado, sube fotos de visas anteriores y de los sellos de entrada y salida. Muestran tu historial de viajes.',
     'cliente', false, 110),
    -- Los prepara LATAM VISA (sin subida)
    ('carta_oferta', 'Carta de oferta',
     'La emite el colegio cuando aceptan tu cupo. Lo preparamos nosotros y te avisamos cuando esté lista.',
     'latam', false, 200),
    ('coe', 'CoE (Confirmation of Enrolment)',
     'Es la confirmación oficial de tu matrícula. La necesitas para aplicar a la visa. Lo preparamos nosotros.',
     'latam', false, 210),
    ('oshc', 'OSHC (seguro médico para estudiantes)',
     'Es el seguro de salud obligatorio para estudiar en Australia. Lo contratamos nosotros por ti.',
     'latam', false, 220),
    ('genuine_student', 'Carta Genuine Student',
     'Una carta donde cuentas tus razones para estudiar en Australia. La preparamos nosotros contigo, con tu historia.',
     'latam', false, 230)
  ) as v(codigo, nombre, descripcion, origen, obligatorio, orden)
  on conflict (plantilla, codigo) do nothing;

-- Copia una plantilla a una cotización. No pisa lo que ya exista (el admin
-- puede agregar o quitar documentos por cotización después de sembrar).
create or replace function public.sembrar_documentos_estudio(
  p_cotizacion uuid,
  p_plantilla text default 'visa500_elicos_offshore'
)
returns int
language plpgsql
as $$
declare
  n int;
begin
  insert into public.documentos_requeridos (cotizacion_id, codigo, nombre, descripcion, origen, obligatorio, orden)
  select p_cotizacion, p.codigo, p.nombre, p.descripcion, p.origen, p.obligatorio, p.orden
  from public.plantillas_documentos_estudio p
  where p.plantilla = p_plantilla
  on conflict (cotizacion_id, codigo) do nothing;

  get diagnostics n = row_count;
  return n;
end;
$$;

-- 8b) Cuotas desde plan_pagos (jsonb). Solo si la cotización aún no tiene cuotas.
--     dia_relativo → p_fecha_base + dias · fecha → esa fecha · semana_curso → null (por confirmar)
create or replace function public.sembrar_pagos_estudio(p_cotizacion uuid, p_fecha_base date default current_date)
returns int
language plpgsql
as $$
declare
  n int;
begin
  if exists (select 1 from public.pagos_estudio where cotizacion_id = p_cotizacion) then
    return 0;
  end if;

  insert into public.pagos_estudio (cotizacion_id, orden, concepto, monto, fecha_limite, por_confirmar)
  select
    q.id,
    coalesce((p->>'orden')::int, t.ord::int),
    coalesce(p->>'concepto', 'Cuota'),
    coalesce((p->>'monto')::numeric, 0),
    case p->>'cuando_tipo'
      when 'dia_relativo' then p_fecha_base + coalesce((p->>'dias')::int, 0)
      when 'fecha'        then nullif(p->>'fecha', '')::date
      else null
    end,
    coalesce((p->>'por_confirmar')::boolean, false) or (p->>'cuando_tipo') = 'semana_curso'
  from public.cotizaciones_estudio q
  cross join lateral jsonb_array_elements(q.plan_pagos) with ordinality as t(p, ord)
  where q.id = p_cotizacion;

  get diagnostics n = row_count;
  return n;
end;
$$;

revoke all on function public.sembrar_documentos_estudio(uuid, text) from public, anon, authenticated;
revoke all on function public.sembrar_pagos_estudio(uuid, date) from public, anon, authenticated;
grant execute on function public.sembrar_documentos_estudio(uuid, text) to service_role;
grant execute on function public.sembrar_pagos_estudio(uuid, date) to service_role;

-- ---------------------------------------------------------------------------
-- 9) SEED · Katherine Puerta (cotización ca7e0500-0000-4000-8000-000000000001)
--    · documentos de la plantilla
--    · cuotas desde su plan; fecha base = 2026-12-15 (hoy: 0, +15, +20 días)
--    · cuota 1 (AUD 250) pagada el 2026-12-15
--    El cliente (clientes_portal) y su link de invitación los crea la app
--    (botón "Invitar al portal"); aquí no se escribe ningún token.
-- ---------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from public.cotizaciones_estudio where id = 'ca7e0500-0000-4000-8000-000000000001') then
    perform public.sembrar_documentos_estudio('ca7e0500-0000-4000-8000-000000000001');
    perform public.sembrar_pagos_estudio('ca7e0500-0000-4000-8000-000000000001', date '2026-12-15');

    update public.pagos_estudio
       set estado = 'pagado', fecha_pago = date '2026-12-15'
     where cotizacion_id = 'ca7e0500-0000-4000-8000-000000000001'
       and orden = 1 and estado = 'pendiente';

    update public.cotizaciones_estudio
       set estado_proceso = 'reserva'
     where id = 'ca7e0500-0000-4000-8000-000000000001';
  end if;
end $$;
