-- Agrega la vista rombo a la Bandana Barroca (primero rombo, luego plana).
update public.bandana_products
set images = array['/bandanas/barroca-rombo.jpg', '/bandanas/barroca-plana.jpg']
where slug = 'bandana-barroca';
