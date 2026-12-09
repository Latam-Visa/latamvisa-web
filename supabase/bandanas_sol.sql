insert into public.bandana_products (slug, name, description, price_aud, images, active)
values ('bandana-sol','Bandana Sol','Bandana cuadrada de satín de seda 90×90 cm pintada en acuarela botánica: campo azul cielo con ramos de girasoles amarillo mantequilla, margaritas y espigas de trigo, ribete azul cerúleo, banda crema limón con LATINOAMÉRICA en los cuatro bordes y el logo NOCTIVE.',40.00,array['/bandanas/sol-rombo.jpg','/bandanas/sol-plana.jpg'],true)
on conflict (slug) do nothing;
