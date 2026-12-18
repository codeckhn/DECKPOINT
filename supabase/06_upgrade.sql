-- DECK POINT · 06 · Ampliación: perfil, capturas de evidencia, insignias automáticas, tienda grande.
-- Ejecutar DESPUÉS de 01..04. Se puede repetir sin problema.
alter table profiles add column if not exists country text, add column if not exists city text, add column if not exists bio text,
 add column if not exists favorite_car text, add column if not exists social_tiktok text, add column if not exists social_youtube text,
 add column if not exists social_kick text, add column if not exists social_twitch text;
alter table submissions add column if not exists image_url text;
alter table missions add column if not exists requires_image boolean default false;
alter table badges add column if not exists kind text default 'manual', add column if not exists threshold int default 0;

-- Almacenamiento: evidencias (privado) e imagenes (público: premios, rangos, insignias, avatares)
insert into storage.buckets(id,name,public) values('evidencias','evidencias',false),('imagenes','imagenes',true) on conflict(id) do nothing;
drop policy if exists ev_ins on storage.objects; drop policy if exists ev_sel on storage.objects;
drop policy if exists im_sel on storage.objects; drop policy if exists im_adm on storage.objects; drop policy if exists im_av on storage.objects;
create policy ev_ins on storage.objects for insert to authenticated with check(bucket_id='evidencias' and (storage.foldername(name))[1]=auth.uid()::text);
create policy ev_sel on storage.objects for select to authenticated using(bucket_id='evidencias' and ((storage.foldername(name))[1]=auth.uid()::text or public.is_admin()));
create policy im_sel on storage.objects for select using(bucket_id='imagenes');
create policy im_adm on storage.objects for all to authenticated using(bucket_id='imagenes' and public.is_admin()) with check(bucket_id='imagenes' and public.is_admin());
create policy im_av on storage.objects for insert to authenticated with check(bucket_id='imagenes' and (storage.foldername(name))[1]='avatars' and (storage.foldername(name))[2]=auth.uid()::text);

-- Ranking público con país
create or replace view public.public_ranking with(security_invoker=false) as
 select username,avatar_url,points_total,country from profiles where approved and not blocked order by points_total desc;
grant select on public.public_ranking to authenticated;

-- Insignias automáticas configurables por el admin (kind: registro | puntos | misiones | canjes | manual)
create or replace function public.check_badges(u uuid) returns void language plpgsql security definer set search_path=public as $$
begin
 insert into user_badges(user_id,badge_id)
 select u,b.id from badges b where b.kind<>'manual' and (
  b.kind='registro'
  or (b.kind='puntos' and (select points_total from profiles where id=u)>=b.threshold)
  or (b.kind='misiones' and (select count(*) from submissions where user_id=u and status='aprobada')>=b.threshold)
  or (b.kind='canjes' and (select count(*) from redemptions where user_id=u and status<>'Rechazado')>=b.threshold))
 on conflict do nothing;
end $$;
revoke all on function public.check_badges(uuid) from public,anon,authenticated;
create or replace function public.admin_award_badge(p_user uuid,p_badge int) returns void language plpgsql security definer set search_path=public as $$
begin if not is_admin() then raise exception 'No autorizado'; end if;
 insert into user_badges(user_id,badge_id) values(p_user,p_badge) on conflict do nothing;
 perform notify(p_user,'¡Nueva insignia!','Un administrador te otorgó una insignia.'); end $$;
grant execute on function public.admin_award_badge(uuid,int) to authenticated;

-- Participación con captura
drop function if exists public.submit_mission(uuid,text,text);
create or replace function public.submit_mission(p_mission uuid,p_answer text,p_link text,p_image text default null) returns uuid language plpgsql security definer set search_path=public as $$
declare m missions; sid uuid;
begin if not is_ok() then raise exception 'Cuenta no autorizada'; end if;
 select * into m from missions where id=p_mission and active and (starts_at is null or starts_at<=now()) and (ends_at is null or ends_at>=now());
 if not found then raise exception 'Misión no disponible'; end if;
 if m.requires_image and p_image is null then raise exception 'Debes subir una captura'; end if;
 if p_image is not null and p_image not like auth.uid()::text||'/%' then raise exception 'Imagen no válida'; end if;
 if m.kind<>'diaria' and exists(select 1 from submissions where mission_id=p_mission and user_id=auth.uid() and status<>'rechazada') then raise exception 'Ya participaste'; end if;
 insert into submissions(mission_id,user_id,answer,link,image_url) values(p_mission,auth.uid(),left(p_answer,1000),left(p_link,500),p_image) returning id into sid; return sid; end $$;
grant execute on function public.submit_mission(uuid,text,text,text) to authenticated;

-- Insignias
update badges set kind='registro' where name='Primer registro';
update badges set kind='misiones',threshold=1 where name='Primera misión';
update badges set kind='canjes',threshold=1 where name='Primer canje';
update badges set kind='puntos',threshold=1000 where name='1000 puntos';
insert into badges(name,description,kind,threshold)
select v.* from (values
 ('Constante','Completa 10 misiones','misiones',10),('Coleccionista','Realiza 5 canjes','canjes',5),
 ('10.000 puntos','Acumula 10.000 puntos','puntos',10000),('Élite','Acumula 50.000 puntos','puntos',50000),
 ('Leyenda','Acumula 150.000 puntos','puntos',150000),('Fundador','Insignia especial otorgada por el admin','manual',0)) v(name,description,kind,threshold)
where not exists(select 1 from badges b where b.name=v.name);

-- Rangos con puntos más exigentes (solo si siguen con los valores de ejemplo)
update ranks set min_points=2000,sort_order=2000 where name='Plata' and min_points=500;
update ranks set min_points=10000,sort_order=10000 where name='Oro' and min_points=2000;
update ranks set min_points=40000,sort_order=40000 where name='Diamante' and min_points=5000;

-- Tienda: se quita el premio de ejemplo y se cargan premios grandes
delete from rewards r where name='Premio de ejemplo' and not exists(select 1 from redemptions d where d.reward_id=r.id);
insert into rewards(name,description,category,price,stock)
select v.* from (values
 ('Auto Deportivo','Un auto deportivo para tu garaje','Autos',80000,5),
 ('Muscle Car','Potencia clásica de calle','Autos',100000,5),
 ('SUV Premium','Lujo y espacio','Autos',130000,5),
 ('Supercar','Velocidad extrema','Autos',170000,3),
 ('Auto de Drift','Preparado para derrapar','Autos',210000,3),
 ('Hypercar','El auto más exclusivo de la tienda','Autos',280000,2),
 ('Dinero 10M','10 millones de dinero en el juego','Dinero',15000,20),
 ('Dinero 20M','20 millones de dinero en el juego','Dinero',28000,20),
 ('Dinero 30M','30 millones de dinero en el juego','Dinero',40000,15),
 ('Dinero 40M','40 millones de dinero en el juego','Dinero',52000,10),
 ('Dinero 50M','50 millones de dinero en el juego','Dinero',65000,10),
 ('Pack 1.000 monedas','1.000 monedas del juego','Monedas',20000,20),
 ('Pack 2.200 monedas','2.200 monedas del juego','Monedas',45000,15),
 ('Pack 3.500 monedas','3.500 monedas del juego','Monedas',70000,10),
 ('Mención en directo','Te saludamos y mencionamos en un directo','Extras',25000,10),
 ('Rol VIP 30 días','Rol VIP en la comunidad durante 30 días','Extras',35000,10)
) v(name,description,category,price,stock) where not exists(select 1 from rewards r where r.name=v.name);

-- Misiones de seguir redes con captura obligatoria
update missions set requires_image=true where title='Sigue nuestras redes';
insert into missions(title,description,instructions,reward,kind,requires_image)
select v.* from (values
 ('Sigue en TikTok','Síguenos en TikTok','Sube una captura donde se vea que sigues la cuenta',50,'especial',true),
 ('Suscríbete en YouTube','Suscríbete a nuestro canal','Sube una captura de tu suscripción',80,'especial',true),
 ('Sigue en Kick','Síguenos en Kick','Sube una captura donde se vea que sigues el canal',50,'especial',true),
 ('Sigue en Twitch','Síguenos en Twitch','Sube una captura donde se vea que sigues el canal',50,'especial',true),
 ('Únete al grupo de WhatsApp','Entra a la comunidad','Sube una captura de que ya estás dentro',60,'especial',true)
) v(title,description,instructions,reward,kind,requires_image) where not exists(select 1 from missions m where m.title=v.title);
