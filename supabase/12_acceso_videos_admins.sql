-- DECK POINT · 12 · Sin confirmación de correo (solo aprobación del admin), videos en publicaciones,
-- seguir a los admins automáticamente y baneados sin publicaciones visibles. Ejecutar DESPUÉS de 11. Se puede repetir.
-- Además, en Supabase: Authentication > Sign In / Providers > Email > desactiva "Confirm email".

-- 1) Quien ya se registró sin confirmar queda confirmado, y entrar ya no exige correo confirmado
update auth.users set email_confirmed_at=now() where email_confirmed_at is null;
create or replace function public.is_ok() returns boolean language sql security definer stable set search_path=public as
$$ select exists(select 1 from profiles where id=auth.uid() and approved and not blocked) $$;

-- 2) Videos
alter table posts add column if not exists media_type text not null default 'image';
do $$ begin alter table posts add constraint posts_media_type_chk check(media_type in('image','video')); exception when duplicate_object then null; end $$;
update storage.buckets set file_size_limit=52428800 where id='imagenes';

-- 3) Las publicaciones de cuentas baneadas dejan de verse
drop policy if exists po_sel on posts;
create policy po_sel on posts for select to authenticated using(
 (status='aprobada' and is_ok() and not exists(select 1 from profiles a where a.id=posts.user_id and a.blocked))
 or user_id=auth.uid() or is_admin());

-- 4) Todos siguen a los admins al crear la cuenta (sin llenar de avisos al admin)
create or replace function public.t_follow() returns trigger language plpgsql security definer set search_path=public as $$
begin if coalesce(current_setting('deck.autofollow',true),'')='1' then return new; end if;
 perform notify(new.following_id,'Nuevo seguidor',(select username from profiles where id=new.follower_id)||' empezó a seguirte','profile:'||new.follower_id); return new; end $$;
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
declare adm boolean:=lower(new.email)='zamoragg6654@gmail.com'; uname text; code text;
begin
 uname:=coalesce(nullif(trim(new.raw_user_meta_data->>'username'),''),split_part(new.email,'@',1));
 if exists(select 1 from profiles where lower(username)=lower(uname)) then uname:=uname||floor(random()*9000+1000)::int; end if;
 loop code:='DECK-'||upper(substr(md5(random()::text||clock_timestamp()::text),1,6)); exit when not exists(select 1 from profiles where deck_code=code); end loop;
 insert into profiles(id,username,deck_code,role,approved) values(new.id,left(uname,24),code,case when adm then 'admin' else 'user' end,adm);
 insert into notifications(user_id,title,body) values(new.id,'¡Bienvenido a DECK POINT!','Tu código DECK es '||code);
 perform set_config('deck.autofollow','1',true);
 insert into follows(follower_id,following_id) select new.id,id from profiles where role='admin' and id<>new.id on conflict do nothing;
 perform set_config('deck.autofollow','',true);
 return new; end $$;
create or replace function public.admin_set_role(p_user uuid,p_role text) returns void language plpgsql security definer set search_path=public as $$
begin if not is_admin() then raise exception 'No autorizado'; end if;
 if p_role not in('user','admin') then raise exception 'Rol no válido'; end if;
 if p_user=auth.uid() and p_role<>'admin' then raise exception 'No puedes quitarte el rol a ti mismo'; end if;
 update profiles set role=p_role,approved=(approved or p_role='admin'),blocked=(blocked and p_role<>'admin') where id=p_user;
 if p_role='admin' then
  perform set_config('deck.autofollow','1',true);
  insert into follows(follower_id,following_id) select id,p_user from profiles where id<>p_user on conflict do nothing;
  perform set_config('deck.autofollow','',true);
 end if;
 perform notify(p_user,case when p_role='admin' then 'Ahora eres administrador' else 'Ya no eres administrador' end,'Un administrador cambió tu rol.'); end $$;
-- Quienes ya tenían cuenta siguen a los admins actuales
do $$ begin
 perform set_config('deck.autofollow','1',true);
 insert into follows(follower_id,following_id) select p.id,a.id from profiles p cross join profiles a where a.role='admin' and p.id<>a.id on conflict do nothing;
 perform set_config('deck.autofollow','',true);
end $$;
