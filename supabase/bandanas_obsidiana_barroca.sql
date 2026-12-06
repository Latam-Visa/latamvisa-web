-- Renombra el pañuelo existente a "Bandana Obsidiana" y agrega "Bandana Barroca".
-- Ejecutar en Supabase → SQL Editor. Se puede correr más de una vez.
-- El slug del pañuelo no cambia (el enlace del anillo y los carritos siguen funcionando).
-- OJO: el precio de la Barroca es provisional (AUD 40, igual que la Obsidiana); cámbialo aquí si es otro.

update public.bandana_products
set name = 'Bandana Obsidiana'
where slug = 'panuelo-noctive-latam';

insert into public.bandana_products (slug, name, description, price_aud, images, active)
values (
  'bandana-barroca',
  'Bandana Barroca',
  'Bandana cuadrada de satín de seda 90×90 cm inspirada en la pañolería ecuestre-barroca: marco exterior en verde esmeralda profundo, cadenas y borlas en oro antiguo, lazos esmeralda y flores carmesí sobre seda marfil cálida. Logo oficial de NOCTIVE y la palabra LATAM orientados hacia afuera en los cuatro costados.',
  40.00,
  array['/bandanas/barroca-plana.jpg'],
  true
)
on conflict (slug) do nothing;
