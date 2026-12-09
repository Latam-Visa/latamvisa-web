-- Agrega "Bandana Raíces" (NTV-2026-06), AUD 40. Ejecutar en Supabase → SQL Editor. Se puede correr más de una vez.
insert into public.bandana_products (slug, name, description, price_aud, images, active)
values (
  'bandana-raices',
  'Bandana Raíces',
  'Bandana cuadrada de satín de seda 90×90 cm de inspiración folk-editorial: medallón circular carmesí con la firma curva NOCTIVE · LATINOAMÉRICA en coral suave abrazando cuatro espíritus alados y un corazón brillante, rodeado de flores silvestres, libélulas, abejas doradas, vasijas cerámicas estrelladas y borde en dientes de sierra coral y bermellón.',
  40.00,
  array['/bandanas/raices-rombo.jpg', '/bandanas/raices-plana.jpg'],
  true
)
on conflict (slug) do nothing;
-- Si aún no corriste el de la Barroca (rombo), corre también supabase/bandanas_barroca_rombo.sql
