-- Corrección 1 del portal de clientes: las políticas de lectura del cliente
-- consultaban cotizaciones_estudio (sin permiso para el cliente) y devolvían
-- siempre vacío. Ahora usan la vista cotizaciones_estudio_cliente. Idempotente.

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

drop policy if exists "cliente lee sus archivos" on public.documentos_archivos;
create policy "cliente lee sus archivos" on public.documentos_archivos
  for select to authenticated using (
    exists (select 1 from public.documentos_requeridos d where d.id = documentos_archivos.documento_id)
  );
