-- ============================================================================
-- PORTAL DE CLIENTES v2 — link corto + plantilla de la Embajada + grupos
-- ============================================================================
-- Cambio INCREMENTAL sobre supabase_portal_clientes.sql (+ _fix1), que ya está
-- corrido en producción. Idempotente: se puede volver a correr sin romper nada.
--
-- Qué cambia
--   1. Link corto: clientes_portal.codigo_invitacion (6 caracteres, sin 0/O/1/I)
--      para https://www.latamvisatravel.com/i/ABC234. Expira en 30 días.
--   2. Tabla invitacion_intentos: base del rate limiting de /i/[codigo].
--   3. documentos_requeridos: columnas `grupo` y `prepara_latam` (reemplaza a
--      `origen`, que se mantiene derivada para no romper lo desplegado).
--   4. Plantilla de documentos de la guía de la Embajada de Australia en
--      Colombia (junio 2026), con grupos.
--   5. Katherine: documentos re-sembrados con la plantilla nueva y cuotas 2-4
--      con fecha por confirmar.
--
-- Qué NO cambia: RLS, vista cotizaciones_estudio_cliente, bucket y funciones
-- de pagos. invite_token queda como columna heredada (ya no obligatoria) hasta
-- que el código nuevo esté desplegado; se puede borrar en una limpieza posterior.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1) Código de invitación corto
--    Alfabeto de 32 caracteres sin 0, O, 1, I → 32^6 ≈ 1.07 mil millones.
--    256 es múltiplo de 32, así que get_byte() % 32 es uniforme. gen_random_uuid()
--    sale del generador criptográfico de Postgres.
-- ---------------------------------------------------------------------------
create or replace function public.generar_codigo_invitacion()
returns text
language plpgsql
as $$
declare
  alfabeto constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  intento  int := 0;
  codigo   text;
  bytes    bytea;
  i        int;
begin
  loop
    bytes := uuid_send(gen_random_uuid());
    codigo := '';
    for i in 0..5 loop
      codigo := codigo || substr(alfabeto, (get_byte(bytes, i) % 32) + 1, 1);
    end loop;
    exit when not exists (select 1 from public.clientes_portal where codigo_invitacion = codigo);
    intento := intento + 1;
    if intento > 20 then
      raise exception 'No se pudo generar un código de invitación único';
    end if;
  end loop;
  return codigo;
end;
$$;

revoke all on function public.generar_codigo_invitacion() from public, anon, authenticated;
grant execute on function public.generar_codigo_invitacion() to service_role;

alter table public.clientes_portal
  add column if not exists codigo_invitacion text;

-- Clientes que ya existían (Katherine): se les asigna código y 30 días nuevos
-- si todavía no activaron su perfil.
update public.clientes_portal
   set codigo_invitacion = public.generar_codigo_invitacion()
 where codigo_invitacion is null;

update public.clientes_portal
   set invite_expira_at = now() + interval '30 days'
 where activado_at is null;

alter table public.clientes_portal
  alter column codigo_invitacion set default public.generar_codigo_invitacion(),
  alter column codigo_invitacion set not null,
  alter column invite_expira_at  set default (now() + interval '30 days'),
  alter column invite_token      drop not null,
  alter column invite_token      drop default;

alter table public.clientes_portal
  drop constraint if exists clientes_portal_codigo_formato;
alter table public.clientes_portal
  add constraint clientes_portal_codigo_formato
    check (codigo_invitacion ~ '^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$');

create unique index if not exists clientes_portal_codigo_invitacion_key
  on public.clientes_portal (codigo_invitacion);

comment on column public.clientes_portal.codigo_invitacion is
  'Código corto del link /i/<codigo>. 6 caracteres A-Z/2-9 sin 0,O,1,I. Solo se valida desde el servidor (service key).';
comment on column public.clientes_portal.invite_token is
  'HEREDADO (link largo de la v1). Ya no se usa; se puede borrar cuando el código nuevo esté desplegado.';

-- ---------------------------------------------------------------------------
-- 2) Rate limiting de /i/[codigo]
--    Se guarda el intento (IP + código probado + si acertó). El servidor cuenta
--    los fallos recientes por IP y bloquea. Solo service_role.
-- ---------------------------------------------------------------------------
create table if not exists public.invitacion_intentos (
  id          bigint generated always as identity primary key,
  ip          text not null,
  codigo      text,
  acierto     boolean not null default false,
  created_at  timestamptz not null default now()
);

create index if not exists invitacion_intentos_ip_idx on public.invitacion_intentos (ip, created_at desc);

alter table public.invitacion_intentos enable row level security;
revoke all on table public.invitacion_intentos from anon, authenticated;
drop policy if exists "service role invitacion_intentos" on public.invitacion_intentos;
create policy "service role invitacion_intentos" on public.invitacion_intentos
  for all to service_role using (true) with check (true);

comment on table public.invitacion_intentos is
  'Intentos de abrir /i/<codigo>, para bloquear a quien pruebe códigos. Se puede limpiar: delete where created_at < now() - interval ''7 days''.';

-- ---------------------------------------------------------------------------
-- 3) documentos_requeridos: grupo + prepara_latam
-- ---------------------------------------------------------------------------
alter table public.documentos_requeridos
  add column if not exists grupo text,
  add column if not exists prepara_latam boolean not null default false;

update public.documentos_requeridos
   set prepara_latam = true
 where origen = 'latam' and prepara_latam = false;

-- `origen` queda como columna derivada de prepara_latam, para que el código ya
-- desplegado (que la lee) siga funcionando hasta el próximo deploy. Si una
-- inserción vieja trae origen='latam', cuenta como prepara_latam.
create or replace function public.documentos_sync_origen()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' and new.origen = 'latam' then
    new.prepara_latam := true;
  end if;
  new.origen := case when new.prepara_latam then 'latam' else 'cliente' end;
  return new;
end;
$$;

drop trigger if exists documentos_requeridos_sync_origen on public.documentos_requeridos;
create trigger documentos_requeridos_sync_origen
  before insert or update on public.documentos_requeridos
  for each row execute function public.documentos_sync_origen();

-- ---------------------------------------------------------------------------
-- 4) Plantilla de documentos — Visa 500 ELICOS, offshore, Colombia
--    Guía de la Embajada de Australia en Colombia (junio 2026).
--    Se reemplaza la plantilla anterior con el mismo nombre.
-- ---------------------------------------------------------------------------
alter table public.plantillas_documentos_estudio
  add column if not exists grupo text,
  add column if not exists prepara_latam boolean not null default false;

delete from public.plantillas_documentos_estudio where plantilla = 'visa500_elicos_offshore';

insert into public.plantillas_documentos_estudio
  (plantilla, codigo, grupo, nombre, descripcion, origen, prepara_latam, obligatorio, orden)
select 'visa500_elicos_offshore', v.codigo, v.grupo, v.nombre, v.descripcion,
       case when v.prepara_latam then 'latam' else 'cliente' end, v.prepara_latam, v.obligatorio, v.orden
from (values
  -- ── Identidad ──
  ('pasaporte', 'Identidad', 'Pasaporte vigente con páginas de visas',
   'Es tu documento principal. Sube la hoja de datos (la de tu foto) y también las páginas con visas y sellos, si las tienes. Que se vean completas y sin cortar los bordes.',
   false, true, 110),
  ('cedula', 'Identidad', 'Cédula de ciudadanía, ambos lados',
   'Sirve para confirmar tu identidad en Colombia. Sube el frente y el reverso, bien legibles.',
   false, true, 120),
  ('registro_civil', 'Identidad', 'Registro civil de nacimiento',
   'Confirma tus datos y tu filiación (quiénes son tus padres). Sube una copia legible. Es obligatorio si tu papá o tu mamá te patrocina.',
   false, false, 130),

  -- ── Plata ──
  ('extractos', 'Plata', 'Extractos bancarios de los últimos 3 meses',
   'Muestran de dónde sale el dinero para tu estudio y tu estadía. Descárgalos desde la página o la app de tu banco, en PDF y completos, de los últimos 3 meses.',
   false, true, 210),
  ('dian_210', 'Plata', 'DIAN 210: declaración de renta de los últimos 3 años',
   'Es la declaración de renta que presentas ante la DIAN. Sube la de cada uno de los últimos 3 años. Si no estás obligada(o) a declarar, cuéntanos y vemos cómo lo soportamos.',
   false, true, 220),
  ('dian_220', 'Plata', 'DIAN 220: certificado de ingresos y retenciones de los últimos 3 años',
   'Lo emite tu empleador cada año y resume lo que ganaste y los impuestos retenidos. Sube el de los últimos 3 años.',
   false, true, 230),
  ('rut', 'Plata', 'RUT',
   'El Registro Único Tributario de la DIAN. Descárgalo actualizado desde el portal de la DIAN.',
   false, true, 240),
  ('propiedades', 'Plata', 'Propiedades o bienes (si aplica)',
   'Si tienes casa, apartamento, carro u otros bienes, sube los documentos que lo muestren (escritura, certificado de tradición, tarjeta de propiedad). Cuentan tu historia económica.',
   false, false, 250),
  ('consignaciones', 'Plata', 'Explicación de consignaciones grandes (si aplica)',
   'Si en tus extractos hay una consignación grande o poco usual, explica de dónde salió y súbela con su soporte (venta, préstamo, ahorro). Si no sabes si te aplica, escríbenos.',
   false, false, 260),

  -- ── Trabajo ──
  ('cv', 'Trabajo', 'Hoja de vida',
   'Un resumen de tu estudio y tu trabajo. No tiene que ser perfecta; si no la tienes, cuéntanos y te orientamos.',
   false, true, 310),
  ('carta_laboral', 'Trabajo', 'Carta laboral',
   'La emite tu empresa. Debe traer el NIT, la dirección, tu cargo, la fecha de ingreso y tu salario, y estar firmada por el dueño o gerente con su cédula, correo, teléfono y página web.',
   false, true, 320),
  ('pension_ruaf', 'Trabajo', 'Certificado de pensión (SISPRO - RUAF)',
   'Se descarga en línea del RUAF de SISPRO. Muestra tu afiliación al sistema de pensiones.',
   false, true, 330),
  ('contrato_desprendibles', 'Trabajo', 'Contrato y desprendibles de nómina de los últimos 3 meses',
   'Tu contrato laboral y los 3 últimos desprendibles de pago. Si no los tienes, cuéntanos.',
   false, false, 340),
  ('cesantias', 'Trabajo', 'Certificado de cesantías',
   'Lo pides al fondo de cesantías donde estés afiliada(o). Muestra tus ahorros por trabajo.',
   false, false, 350),

  -- ── Negocio propio (si aplica) ──
  ('camara_comercio', 'Negocio propio (si aplica)', 'Certificado de Cámara de Comercio',
   'Solo si tienes negocio propio. Lo descargas de la Cámara de Comercio de tu ciudad, actualizado.',
   false, false, 410),
  ('extractos_negocio', 'Negocio propio (si aplica)', 'Extractos del negocio de los últimos 3 meses',
   'Solo si tienes negocio propio. Los extractos bancarios de la cuenta del negocio, de los últimos 3 meses.',
   false, false, 420),
  ('rut_negocio', 'Negocio propio (si aplica)', 'RUT del negocio',
   'Solo si tienes negocio propio. El RUT actualizado de tu negocio.',
   false, false, 430),

  -- ── Estudios ──
  ('estudios', 'Estudios', 'Diplomas y notas',
   'Muestran tu formación hasta hoy. Sube los diplomas o actas de grado y las notas de bachillerato y, si estudiaste, de la universidad o de otros estudios.',
   false, true, 510),

  -- ── Antecedentes ──
  ('antecedentes', 'Antecedentes', 'Certificado de antecedentes judiciales (Policía Nacional)',
   'Es el certificado de antecedentes judiciales de la Policía Nacional de Colombia. Se descarga en línea; sube el PDF.',
   false, true, 610),

  -- ── Patrocinador (si aplica) ──
  ('pat_parentesco', 'Patrocinador (si aplica)', 'Registro civil que muestre el parentesco',
   'Solo si alguien te patrocina. El registro civil que demuestre el parentesco entre esa persona y tú.',
   false, false, 710),
  ('pat_cedula', 'Patrocinador (si aplica)', 'Cédula de tu patrocinador',
   'Solo si alguien te patrocina. Su cédula, por ambos lados.',
   false, false, 720),
  ('pat_declaracion', 'Patrocinador (si aplica)', 'Declaración juramentada del patrocinador',
   'Solo si alguien te patrocina. Una declaración donde esa persona afirma que te va a apoyar económicamente. Te ayudamos con el modelo.',
   false, false, 730),
  ('pat_plata_trabajo', 'Patrocinador (si aplica)', 'Documentos de plata y trabajo del patrocinador',
   'Solo si alguien te patrocina. Sus extractos, declaración de renta y carta laboral o documentos de su negocio, igual que los tuyos.',
   false, false, 740),
  ('pat_transferencia', 'Patrocinador (si aplica)', 'Prueba de la transferencia del patrocinador',
   'Solo si alguien te patrocina. El comprobante que muestre que ya te transfirió o te va a transferir el dinero.',
   false, false, 750),

  -- ── Pareja (si aplica) ──
  ('pareja', 'Pareja (si aplica)', 'Registro de matrimonio y fotos, o pruebas de 12 meses de convivencia',
   'Solo si viajas con tu pareja o la incluyes. Sube el registro de matrimonio y fotos juntos, o pruebas de 12 meses de convivencia (contratos, recibos, cuentas compartidas).',
   false, false, 810),

  -- ── Los prepara LATAM VISA (sin subida) ──
  ('carta_oferta', 'Los prepara LATAM VISA', 'Carta de oferta',
   'La emite el colegio cuando aceptan tu cupo. La gestionamos nosotros y te avisamos cuando esté lista.',
   true, false, 910),
  ('coe', 'Los prepara LATAM VISA', 'CoE (Confirmation of Enrolment)',
   'Es la confirmación oficial de tu matrícula. La necesitas para aplicar a la visa. La gestionamos nosotros.',
   true, false, 920),
  ('oshc', 'Los prepara LATAM VISA', 'OSHC (seguro médico para estudiantes)',
   'Es el seguro de salud obligatorio para estudiar en Australia. Lo contratamos nosotros por ti.',
   true, false, 930),
  ('genuine_student', 'Los prepara LATAM VISA', 'Carta Genuine Student',
   'Una carta donde cuentas tus razones para estudiar en Australia. La preparamos contigo, con tu historia.',
   true, false, 940),
  ('traducciones', 'Los prepara LATAM VISA', 'Traducciones',
   'Traducción al inglés de los documentos que lo necesiten. La coordinamos nosotros.',
   true, false, 950),
  ('formulario_956a', 'Los prepara LATAM VISA', 'Formulario 956A',
   'Un formulario de Inmigración de Australia que autoriza a una persona a recibir la correspondencia de tu solicitud. Lo preparamos nosotros y tú solo lo firmas.',
   true, false, 960)
) as v(codigo, grupo, nombre, descripcion, prepara_latam, obligatorio, orden);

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
  insert into public.documentos_requeridos
    (cotizacion_id, codigo, grupo, nombre, descripcion, prepara_latam, obligatorio, orden)
  select p_cotizacion, p.codigo, p.grupo, p.nombre, p.descripcion, p.prepara_latam, p.obligatorio, p.orden
  from public.plantillas_documentos_estudio p
  where p.plantilla = p_plantilla
  on conflict (cotizacion_id, codigo) do nothing;

  get diagnostics n = row_count;
  return n;
end;
$$;

revoke all on function public.sembrar_documentos_estudio(uuid, text) from public, anon, authenticated;
grant execute on function public.sembrar_documentos_estudio(uuid, text) to service_role;

-- ---------------------------------------------------------------------------
-- 5) Katherine Puerta (cotización ca7e0500-0000-4000-8000-000000000001)
--    · Se reemplaza su lista vieja (solo los documentos pendientes y SIN
--      archivos subidos; nada que ella haya subido se borra) y se siembra la
--      plantilla nueva.
--    · Cuota 1 (AUD 250) sigue pagada el 2026-12-15; las demás quedan con
--      fecha por confirmar.
-- ---------------------------------------------------------------------------
do $$
declare
  k constant uuid := 'ca7e0500-0000-4000-8000-000000000001';
begin
  if exists (select 1 from public.cotizaciones_estudio where id = k) then
    delete from public.documentos_requeridos d
     where d.cotizacion_id = k
       and d.estado = 'pendiente'
       and not exists (select 1 from public.documentos_archivos a where a.documento_id = d.id);

    perform public.sembrar_documentos_estudio(k);

    update public.pagos_estudio
       set fecha_limite = null, por_confirmar = true
     where cotizacion_id = k and orden > 1 and estado = 'pendiente';

    update public.cotizaciones_estudio set estado_proceso = 'reserva' where id = k;
  end if;
end $$;
