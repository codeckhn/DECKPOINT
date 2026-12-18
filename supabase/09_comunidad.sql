-- DECK POINT · 09 · Comunidad (publicaciones con aprobación, likes, comentarios, seguidores),
-- rangos asignables por el admin, enlaces de redes y corrección de puntos en canjes.
-- Ejecutar DESPUÉS de 01..08. Se puede repetir sin problema.

-- ===== Perfil: enlaces de redes y rango asignado por admin =====
alter table profiles add column if not exists social_instagram text, add column if not exists social_facebook text,
 add column if not exists rank_override int references ranks(id) on delete set null;

-- ===== CORRECCIÓN: los puntos de canjes/misiones no se guardaban porque el trigger de protección
-- también bloqueaba a las funciones seguras. Ahora estas funciones se marcan como "de confianza". =====
create or replace function public.protect_profile() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if auth.uid() is not null and not is_admin() and coalesce(current_setting('deck.trusted',true),'')<>'1' then
  new.role:=old.role;new.approved:=old.approved;new.blocked:=old.blocked;new.points:=old.points;new.points_total:=old.points_total;
  new.deck_code:=old.deck_code;new.id:=old.id;new.rank_override:=old.rank_override;
 end if; return new; end $$;
create or replace function public._move(u uuid,amt int,why text,r text,by uuid) returns void language plpgsql security definer set search_path=public as $$
begin
 insert into point_movements(user_id,amount,reason,ref,created_by) values(u,amt,why,r,by);
 perform set_config('deck.trusted','1',true);
 update profiles set points=points+amt,points_total=points_total+greatest(amt,0) where id=u;
 perform set_config('deck.trusted','',true);
 perform check_badges(u);
end $$;
revoke all on function public._move(uuid,int,text,text,uuid) from public,anon,authenticated;

-- ===== Tablas de la comunidad =====
create table if not exists public.posts(id uuid primary key default gen_random_uuid(),user_id uuid not null references profiles(id) on delete cascade,
 body text check(char_length(body)<=1000),image_url text,status text not null default 'pendiente' check(status in('pendiente','aprobada','rechazada')),
 created_at timestamptz default now(),check(body is not null or image_url is not null));
create table if not exists public.post_likes(post_id uuid references posts(id) on delete cascade,user_id uuid references profiles(id) on delete cascade,created_at timestamptz default now(),primary key(post_id,user_id));
create table if not exists public.post_comments(id uuid primary key default gen_random_uuid(),post_id uuid not null references posts(id) on delete cascade,user_id uuid not null references profiles(id) on delete cascade,
 body text not null check(char_length(body) between 1 and 300),created_at timestamptz default now());
create table if not exists public.follows(follower_id uuid references profiles(id) on delete cascade,following_id uuid references profiles(id) on delete cascade,created_at timestamptz default now(),
 primary key(follower_id,following_id),check(follower_id<>following_id));
create index if not exists i_posts on posts(status,created_at desc);
create index if not exists i_posts_user on posts(user_id,created_at desc);
create index if not exists i_pc_post on post_comments(post_id,created_at);
create index if not exists i_fol_ing on follows(following_id);

alter table posts enable row level security; alter table post_likes enable row level security;
alter table post_comments enable row level security; alter table follows enable row level security;
grant select,insert,update,delete on public.posts,public.post_likes,public.post_comments,public.follows to authenticated;
revoke all on public.posts,public.post_likes,public.post_comments,public.follows from anon;

drop policy if exists po_sel on posts; drop policy if exists po_ins on posts; drop policy if exists po_del on posts;
create policy po_sel on posts for select to authenticated using((status='aprobada' and is_ok()) or user_id=auth.uid() or is_admin());
create policy po_ins on posts for insert to authenticated with check(user_id=auth.uid() and is_ok() and status='pendiente');
create policy po_del on posts for delete to authenticated using(user_id=auth.uid() or is_admin());
drop policy if exists pl_sel on post_likes; drop policy if exists pl_ins on post_likes; drop policy if exists pl_del on post_likes;
create policy pl_sel on post_likes for select to authenticated using(is_ok() or is_admin());
create policy pl_ins on post_likes for insert to authenticated with check(user_id=auth.uid() and is_ok() and exists(select 1 from posts p where p.id=post_id and p.status='aprobada'));
create policy pl_del on post_likes for delete to authenticated using(user_id=auth.uid());
drop policy if exists pc_sel on post_comments; drop policy if exists pc_ins on post_comments; drop policy if exists pc_del on post_comments;
create policy pc_sel on post_comments for select to authenticated using(is_ok() or is_admin());
create policy pc_ins on post_comments for insert to authenticated with check(user_id=auth.uid() and is_ok() and exists(select 1 from posts p where p.id=post_id and p.status='aprobada'));
create policy pc_del on post_comments for delete to authenticated using(user_id=auth.uid() or is_admin());
drop policy if exists fo_sel on follows; drop policy if exists fo_ins on follows; drop policy if exists fo_del on follows;
create policy fo_sel on follows for select to authenticated using(is_ok() or is_admin());
create policy fo_ins on follows for insert to authenticated with check(follower_id=auth.uid() and is_ok());
create policy fo_del on follows for delete to authenticated using(follower_id=auth.uid());
-- Los jugadores aprobados pueden ver las insignias de los demás
drop policy if exists ub_sel on user_badges; drop policy if exists ub_sel2 on user_badges;
create policy ub_sel2 on user_badges for select to authenticated using(user_id=auth.uid() or is_ok() or is_admin());

-- Imágenes de publicaciones (solo aprobados, en su carpeta)
drop policy if exists im_posts on storage.objects;
create policy im_posts on storage.objects for insert to authenticated with check(bucket_id='imagenes' and (storage.foldername(name))[1]='posts' and (storage.foldername(name))[2]=auth.uid()::text and public.is_ok());

-- ===== Funciones de admin =====
create or replace function public.admin_review_post(p_id uuid,p_approve boolean) returns void language plpgsql security definer set search_path=public as $$
declare x posts;
begin if not is_admin() then raise exception 'No autorizado'; end if;
 select * into x from posts where id=p_id for update;
 if x.status<>'pendiente' then raise exception 'Ya revisada'; end if;
 update posts set status=case when p_approve then 'aprobada' else 'rechazada' end where id=p_id;
 perform notify(x.user_id,case when p_approve then 'Publicación aprobada' else 'Publicación rechazada' end,
  case when p_approve then 'Tu publicación ya es visible en la comunidad.' else 'Tu publicación no cumplió las normas.' end); end $$;
create or replace function public.admin_set_user_rank(p_user uuid,p_rank int) returns void language plpgsql security definer set search_path=public as $$
begin if not is_admin() then raise exception 'No autorizado'; end if;
 update profiles set rank_override=p_rank where id=p_user;
 perform notify(p_user,'Tu rango cambió',case when p_rank is null then 'Tu rango ahora depende de tus puntos.' else 'Un administrador te asignó el rango '||(select name from ranks where id=p_rank) end); end $$;
create or replace function public.admin_user_email(p_user uuid) returns text language plpgsql security definer set search_path=public as $$
begin if not is_admin() then raise exception 'No autorizado'; end if; return (select email from auth.users where id=p_user); end $$;
grant execute on function public.admin_review_post(uuid,boolean),public.admin_set_user_rank(uuid,int),public.admin_user_email(uuid) to authenticated;

-- ===== Avisos automáticos =====
create or replace function public.t_comment() returns trigger language plpgsql security definer set search_path=public as $$
declare o uuid;
begin select user_id into o from posts where id=new.post_id;
 if o is not null and o<>new.user_id then perform notify(o,'Nuevo comentario',(select username from profiles where id=new.user_id)||' comentó tu publicación'); end if; return new; end $$;
drop trigger if exists tr_comment on post_comments; create trigger tr_comment after insert on post_comments for each row execute function t_comment();
create or replace function public.t_follow() returns trigger language plpgsql security definer set search_path=public as $$
begin perform notify(new.following_id,'Nuevo seguidor',(select username from profiles where id=new.follower_id)||' empezó a seguirte'); return new; end $$;
drop trigger if exists tr_follow on follows; create trigger tr_follow after insert on follows for each row execute function t_follow();

-- ===== Ranking público con rango (automático o asignado) =====
create or replace view public.public_ranking with(security_invoker=false) as
 select p.username,p.avatar_url,p.points_total,p.country,p.id,rk.name as rank_name,rk.image_url as rank_image
 from profiles p
 left join lateral (select r.name,r.image_url from ranks r
   where r.id=coalesce(p.rank_override,(select r2.id from ranks r2 where r2.min_points<=p.points_total order by r2.min_points desc limit 1))) rk on true
 where p.approved and not p.blocked order by p.points_total desc;
grant select on public.public_ranking to authenticated;
