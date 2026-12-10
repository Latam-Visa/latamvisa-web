insert into public.bandana_products (slug, name, description, price_aud, images, active)
values ('bandana-turquesa','Bandana Turquesa','Bandana cuadrada de satín de seda 90×90 cm en estilo toile-de-jouy grabado fino en turquesa petróleo sobre seda crema champaña: borde petróleo con firma NOCTIVE · LATINOAMÉRICA, cenefa de grecas, medallón central, águilas en vuelo, escenas pastorales, montañas y nudos infinitos.',40.00,array['/bandanas/turquesa-rombo.jpg','/bandanas/turquesa-plana.jpg'],true)
on conflict (slug) do nothing;
