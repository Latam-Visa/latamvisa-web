-- Pañuelo NOCTIVE · LATAM — solo agrega el producto (VISIBLE en la tienda)
-- Ejecutar en Supabase → SQL Editor. Se puede correr más de una vez.
-- No cambia tablas ni toca otros productos.

insert into public.bandana_products (slug, name, description, price_aud, images, active)
values (
  'panuelo-noctive-latam',
  'Pañuelo NOCTIVE · LATAM',
  'Pañuelo cuadrado en satín de seda con patrón botánico simétrico en negro azabache, crema marfil y gris topo. Bordes con el logo oficial de NOCTIVE y LATAM orientados hacia afuera en los cuatro costados.',
  40.00,
  array['/bandanas/panuelo-rombo.jpg', '/bandanas/panuelo-plana.jpg'],
  true
)
on conflict (slug) do nothing;
