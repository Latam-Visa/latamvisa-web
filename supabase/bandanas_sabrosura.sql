insert into public.bandana_products (slug, name, description, price_aud, images, active)
values ('bandana-sabrosura','Bandana Sabrosura','Bandana cuadrada de satín de seda 90×90 cm de estética beach-club en naranja solar: 12 filas de la palabra SABROSURA en degradado térmico de naranja quemado a terracota carmesí, con la firma NOCTIVE · LATINOAMÉRICA al pie.',40.00,array['/bandanas/sabrosura-rombo.jpg','/bandanas/sabrosura-plana.jpg'],true)
on conflict (slug) do nothing;
