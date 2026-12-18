-- DECK POINT · 10 · Chat privado con el admin, ranking por puntos disponibles y reiniciable,
-- retirar acumulados, eliminar cuentas, retos diarios y más redes. Ejecutar DESPUÉS de 09. Se puede repetir.
alter table profiles add column if not exists social_whatsapp text, add column if not exists social_discord text;

-- ===== Chat privado usuario <-> administrador =====
create table if not exists public.private_messages(id uuid primary key default gen_random_uuid(),
 user_id uuid not null references profiles(id) on delete cascade,      -- dueño de la conversación (el jugador)
 sender_id uuid not null references profiles(id) on delete cascade,    -- quien escribe (jugador o admin)
 body text not null check(char_length(body) between 1 and 1000),created_at timestamptz default now());
create index if not exists i_pm on private_messages(user_id,created_at);
alter table private_messages enable row level security;
grant select,insert,update,delete on public.private_messages to authenticated;
revoke all on public.private_messages from anon;
drop policy if exists pm_sel on private_messages; drop policy if exists pm_ins on private_messages; drop policy if exists pm_del on private_messages;
create policy pm_sel on private_messages for select to authenticated using(user_id=auth.uid() or is_admin());
create policy pm_ins on private_messages for insert to authenticated with check(sender_id=auth.uid() and ((user_id=auth.uid() and is_ok()) or is_admin()));
create policy pm_del on private_messages for delete to authenticated using(is_admin());
do $$ begin alter publication supabase_realtime add table public.private_messages; exception when duplicate_object then null; end $$;
create or replace function public.t_pm() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if new.sender_id=new.user_id then
  insert into notifications(user_id,title,body) select id,'Mensaje nuevo',(select username from profiles where id=new.user_id)||' te escribió por el chat privado' from profiles where role='admin' and not blocked and id<>new.sender_id;
 else perform notify(new.user_id,'Mensaje del administrador','Tienes un mensaje nuevo en el chat con el admin.'); end if;
 return new; end $$;
drop trigger if exists tr_pm on private_messages; create trigger tr_pm after insert on private_messages for each row execute function t_pm();

-- ===== Ranking: ordena por puntos DISPONIBLES (los que tiene el jugador ahora) =====
create or replace view public.public_ranking with(security_invoker=false) as
 select p.username,p.avatar_url,p.points_total,p.country,p.id,rk.name as rank_name,rk.image_url as rank_image,p.points
 from profiles p
 left join lateral (select r.name,r.image_url from ranks r
   where r.id=coalesce(p.rank_override,(select r2.id from ranks r2 where r2.min_points<=p.points_total order by r2.min_points desc limit 1))) rk on true
 where p.approved and not p.blocked order by p.points desc,p.points_total desc;
grant select on public.public_ranking to authenticated;

-- ===== Admin: reiniciar ranking, retirar acumulados, eliminar cuenta =====
create or replace function public.admin_reset_ranking(p_reset_total boolean default false) returns int language plpgsql security definer set search_path=public as $$
declare n int;
begin if not is_admin() then raise exception 'No autorizado'; end if;
 insert into point_movements(user_id,amount,reason,ref,created_by)
  select id,-points,'Reinicio de ranking','reset-'||gen_random_uuid()||'-'||id,auth.uid() from profiles where points>0;
 update profiles set points=0,points_total=case when p_reset_total then 0 else points_total end,rank_override=case when p_reset_total then null else rank_override end;
 get diagnostics n=row_count;
 insert into notifications(user_id,title,body) select id,'Ranking reiniciado','El ranking comenzó de nuevo. ¡A sumar puntos!' from profiles where approved;
 return n; end $$;
create or replace function public.admin_adjust_total(p_user uuid,p_amount int,p_reason text) returns void language plpgsql security definer set search_path=public as $$
begin if not is_admin() then raise exception 'No autorizado'; end if;
 if p_amount=0 or coalesce(trim(p_reason),'')='' then raise exception 'Cantidad y motivo obligatorios'; end if;
 update profiles set points_total=greatest(0,points_total+p_amount) where id=p_user;
 insert into point_movements(user_id,amount,reason,ref,created_by) values(p_user,0,'Ajuste de acumulados ('||p_amount||'): '||p_reason,'tot-'||gen_random_uuid(),auth.uid());
 perform notify(p_user,'Puntos acumulados ajustados',p_amount||' acumulados · '||p_reason); end $$;
create or replace function public.admin_delete_user(p_user uuid) returns void language plpgsql security definer set search_path=public as $$
begin if not is_admin() then raise exception 'No autorizado'; end if;
 if p_user=auth.uid() then raise exception 'No puedes eliminar tu propia cuenta'; end if;
 if (select role from profiles where id=p_user)='admin' then raise exception 'Quítale el rol de admin antes de eliminarlo'; end if;
 delete from redemptions where user_id=p_user;
 update point_movements set created_by=null where created_by=p_user;
 delete from auth.users where id=p_user; end $$;
grant execute on function public.admin_reset_ranking(boolean),public.admin_adjust_total(uuid,int,text),public.admin_delete_user(uuid) to authenticated;

-- ===== Retos: un reto diario solo una vez por día =====
create or replace function public.submit_mission(p_mission uuid,p_answer text,p_link text,p_image text default null) returns uuid language plpgsql security definer set search_path=public as $$
declare m missions; sid uuid;
begin if not is_ok() then raise exception 'Cuenta no autorizada'; end if;
 select * into m from missions where id=p_mission and active and (starts_at is null or starts_at<=now()) and (ends_at is null or ends_at>=now());
 if not found then raise exception 'Misión no disponible'; end if;
 if m.requires_image and p_image is null then raise exception 'Debes subir una captura'; end if;
 if p_image is not null and p_image not like auth.uid()::text||'/%' then raise exception 'Imagen no válida'; end if;
 if m.kind<>'diaria' and exists(select 1 from submissions where mission_id=p_mission and user_id=auth.uid() and status<>'rechazada') then raise exception 'Ya participaste'; end if;
 if m.kind='diaria' and exists(select 1 from submissions where mission_id=p_mission and user_id=auth.uid() and status<>'rechazada' and created_at::date=current_date) then raise exception 'Ya participaste hoy'; end if;
 insert into submissions(mission_id,user_id,answer,link,image_url) values(p_mission,auth.uid(),left(p_answer,1000),left(p_link,500),p_image) returning id into sid; return sid; end $$;
grant execute on function public.submit_mission(uuid,text,text,text) to authenticated;
