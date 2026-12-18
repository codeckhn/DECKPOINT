-- DECK POINT · 04 · Datos iniciales (rangos, insignias, premios y misión de ejemplo).
insert into ranks(name,description,min_points,sort_order) values
('Bronce','Rango inicial',0,1),('Plata','Jugador constante',500,2),('Oro','Jugador destacado',2000,3),('Diamante','Élite de DECK POINT',5000,4) on conflict do nothing;
insert into badges(name,description,condition) values
('Primer registro','Te uniste a DECK POINT','registro'),('Primera misión','Completaste tu primera misión','1 misión'),
('Primer canje','Canjeaste tu primer premio','1 canje'),('1000 puntos','Acumulaste 1000 puntos','1000 pts') on conflict do nothing;
insert into rewards(name,description,category,price,stock,image_url) values
('Premio de ejemplo','Reemplázalo desde el panel admin','General',100,5,null);
insert into missions(title,description,instructions,reward,kind) values
('Sigue nuestras redes','Síguenos en TikTok y YouTube','Envía el enlace de tu perfil como evidencia',50,'especial');
