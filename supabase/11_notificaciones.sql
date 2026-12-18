-- DECK POINT · 11 · Avisos con enlace: likes, comentarios, seguidores, mensajes, anuncios y retos nuevos.
-- Ejecutar DESPUÉS de 10. Se puede repetir sin problema.
alter table notifications add column if not exists link text;
drop function if exists public.notify(uuid,text,text);
create or replace function public.notify(u uuid,t text,b text,l text default null) returns void language sql security definer set search_path=public as
$$ insert into notifications(user_id,title,body,link) values(u,t,b,l) $$;
revoke all on function public.notify(uuid,text,text,text) from public,anon,authenticated;

create or replace function public.t_like() returns trigger language plpgsql security definer set search_path=public as $$
declare o uuid; n text;
begin select user_id into o from posts where id=new.post_id;
 if o is not null and o<>new.user_id then
  n:=(select username from profiles where id=new.user_id);
  if not exists(select 1 from notifications where user_id=o and title='Nuevo like' and body=n||' le dio like a tu publicación' and created_at>now()-interval '1 hour') then
   perform notify(o,'Nuevo like',n||' le dio like a tu publicación','post:'||new.post_id); end if;
 end if; return new; end $$;
drop trigger if exists tr_like on post_likes; create trigger tr_like after insert on post_likes for each row execute function t_like();

create or replace function public.t_comment() returns trigger language plpgsql security definer set search_path=public as $$
declare o uuid;
begin select user_id into o from posts where id=new.post_id;
 if o is not null and o<>new.user_id then perform notify(o,'Nuevo comentario',(select username from profiles where id=new.user_id)||' comentó tu publicación','post:'||new.post_id); end if; return new; end $$;
create or replace function public.t_follow() returns trigger language plpgsql security definer set search_path=public as $$
begin perform notify(new.following_id,'Nuevo seguidor',(select username from profiles where id=new.follower_id)||' empezó a seguirte','profile:'||new.follower_id); return new; end $$;
create or replace function public.t_pm() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if new.sender_id=new.user_id then
  insert into notifications(user_id,title,body,link) select id,'Mensaje nuevo',(select username from profiles where id=new.user_id)||' te escribió por el chat privado','pm:'||new.user_id from profiles where role='admin' and not blocked and id<>new.sender_id;
 else perform notify(new.user_id,'Mensaje del administrador','Tienes un mensaje nuevo en el chat con el admin.','pm:me'); end if;
 return new; end $$;

create or replace function public.t_announce() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into notifications(user_id,title,body,link) select id,'Nuevo anuncio',left(new.title,120),'news' from profiles where approved and not blocked; return new; end $$;
drop trigger if exists tr_announce on announcements; create trigger tr_announce after insert on announcements for each row execute function t_announce();
create or replace function public.t_mission() returns trigger language plpgsql security definer set search_path=public as $$
begin if new.active then insert into notifications(user_id,title,body,link) select id,'Nuevo reto',left(new.title,120)||' · +'||new.reward||' pts','missions' from profiles where approved and not blocked; end if; return new; end $$;
drop trigger if exists tr_mission on missions; create trigger tr_mission after insert on missions for each row execute function t_mission();

create or replace function public.admin_review_post(p_id uuid,p_approve boolean) returns void language plpgsql security definer set search_path=public as $$
declare x posts;
begin if not is_admin() then raise exception 'No autorizado'; end if;
 select * into x from posts where id=p_id for update;
 if x.status<>'pendiente' then raise exception 'Ya revisada'; end if;
 update posts set status=case when p_approve then 'aprobada' else 'rechazada' end where id=p_id;
 perform notify(x.user_id,case when p_approve then 'Publicación aprobada' else 'Publicación rechazada' end,
  case when p_approve then 'Tu publicación ya es visible en la comunidad.' else 'Tu publicación no cumplió las normas.' end,
  case when p_approve then 'post:'||p_id else null end); end $$;
