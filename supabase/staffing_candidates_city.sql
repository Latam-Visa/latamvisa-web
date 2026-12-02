-- Staffing — ciudad de cada candidato (Brisbane / Adelaide / Perth)
-- Ejecutar en Supabase → SQL Editor. Se puede correr más de una vez.
-- Los candidatos que ya existen quedan como Brisbane.

alter table public.staffing_candidates
  add column if not exists city text not null default 'Brisbane';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'staffing_candidates_city_check') then
    alter table public.staffing_candidates
      add constraint staffing_candidates_city_check check (city in ('Brisbane', 'Adelaide', 'Perth'));
  end if;
end $$;

notify pgrst, 'reload schema';
