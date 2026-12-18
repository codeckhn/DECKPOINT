-- DECK POINT · 02 · Funciones seguras y triggers.
create or replace function public.is_admin() returns boolean language sql security definer stable set search_path=public as
$$ select exists(select 1 from profiles where id=auth.uid() and role='admin' and not blocked) $$;
create or replace function public.is_ok() returns boolean language sql security definer stable set search_path=public as
$$ select exists(select 1 from profiles p join auth.users u on u.id=p.id where p.id=auth.uid() and p.approved and not p.blocked and u.email_confirmed_at is not null) $$;

-- Perfil automático al registrarse. El correo del administrador entra aprobado y con rol admin.
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
declare adm boolean:=lower(new.email)='zamoragg6654@gmail.com'; uname text; code text;
begin
 uname:=coalesce(nullif(trim(new.raw_user_meta_data->>'username'),''),split_part(new.email,'@',1));
 if exists(select 1 from profiles where lower(username)=lower(uname)) then uname:=uname||floor(random()*9000+1000)::int; end if;
 loop code:='DECK-'||upper(substr(md5(random()::text||clock_timestamp()::text),1,6)); exit when not exists(select 1 from profiles where deck_code=code); end loop;
 insert into profiles(id,username,deck_code,role,approved) values(new.id,left(uname,24),code,case when adm then 'admin' else 'user' end,adm);
 insert into notifications(user_id,title,body) values(new.id,'¡Bienvenido a DECK POINT!','Tu código DECK es '||code);
 return new; end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

-- Los usuarios no pueden tocar rol, aprobación, bloqueo ni puntos.
create or replace function public.protect_profile() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if auth.uid() is not null and not is_admin() then
  new.role:=old.role;new.approved:=old.approved;new.blocked:=old.blocked;new.points:=old.points;new.points_total:=old.points_total;new.deck_code:=old.deck_code;new.id:=old.id;
 end if; return new; end $$;
drop trigger if exists t_protect on profiles;
create trigger t_protect before update on profiles for each row execute function protect_profile();

create or replace function public.notify(u uuid,t text,b text) returns void language sql security definer set search_path=public as
$$ insert into notifications(user_id,title,body) values(u,t,b) $$;
revoke all on function public.notify(uuid,text,text) from public,anon,authenticated;

-- Insignias automáticas
create or replace function public.check_badges(u uuid) returns void language plpgsql security definer set search_path=public as $$
begin
 insert into user_badges select u,id from badges where name='Primer registro' on conflict do nothing;
 if exists(select 1 from submissions where user_id=u and status='aprobada') then insert into user_badges select u,id from badges where name='Primera misión' on conflict do nothing; end if;
 if exists(select 1 from redemptions where user_id=u) then insert into user_badges select u,id from badges where name='Primer canje' on conflict do nothing; end if;
 if (select points_total from profiles where id=u)>=1000 then insert into user_badges select u,id from badges where name='1000 puntos' on conflict do nothing; end if;
end $$;
revoke all on function public.check_badges(uuid) from public,anon,authenticated;

-- Movimiento de puntos único (ref evita duplicados)
create or replace function public._move(u uuid,amt int,why text,r text,by uuid) returns void language plpgsql security definer set search_path=public as $$
begin
 insert into point_movements(user_id,amount,reason,ref,created_by) values(u,amt,why,r,by);
 update profiles set points=points+amt,points_total=points_total+greatest(amt,0) where id=u;
 perform check_badges(u);
end $$;
revoke all on function public._move(uuid,int,text,text,uuid) from public,anon,authenticated;

create or replace function public.admin_approve_user(p_user uuid) returns void language plpgsql security definer set search_path=public as $$
begin if not is_admin() then raise exception 'No autorizado'; end if;
 update profiles set approved=true where id=p_user; perform notify(p_user,'Cuenta aprobada','Ya puedes usar DECK POINT.'); end $$;
create or replace function public.admin_set_blocked(p_user uuid,p_blocked boolean) returns void language plpgsql security definer set search_path=public as $$
begin if not is_admin() then raise exception 'No autorizado'; end if; update profiles set blocked=p_blocked where id=p_user and role<>'admin'; end $$;
create or replace function public.admin_adjust_points(p_user uuid,p_amount int,p_reason text) returns void language plpgsql security definer set search_path=public as $$
begin if not is_admin() then raise exception 'No autorizado'; end if;
 if p_amount=0 or coalesce(trim(p_reason),'')='' then raise exception 'Cantidad y motivo obligatorios'; end if;
 if p_amount<0 and (select points from profiles where id=p_user)+p_amount<0 then raise exception 'Saldo insuficiente'; end if;
 perform _move(p_user,p_amount,p_reason,'adm-'||gen_random_uuid(),auth.uid());
 perform notify(p_user,case when p_amount>0 then 'Recibiste puntos' else 'Se descontaron puntos' end,p_amount||' pts · '||p_reason); end $$;

create or replace function public.redeem_reward(p_reward uuid) returns uuid language plpgsql security definer set search_path=public as $$
declare r rewards; rid uuid;
begin if not is_ok() then raise exception 'Cuenta no autorizada'; end if;
 select * into r from rewards where id=p_reward and active for update;
 if not found then raise exception 'Premio no disponible'; end if;
 if r.stock<=0 then raise exception 'Agotado'; end if;
 if (select points from profiles where id=auth.uid() for update)<r.price then raise exception 'Puntos insuficientes'; end if;
 update rewards set stock=stock-1 where id=r.id;
 insert into redemptions(user_id,reward_id,cost) values(auth.uid(),r.id,r.price) returning id into rid;
 perform _move(auth.uid(),-r.price,'Canje: '||r.name,'red-'||rid,null);
 return rid; end $$;

create or replace function public.admin_set_redemption(p_id uuid,p_status text) returns void language plpgsql security definer set search_path=public as $$
declare x redemptions;
begin if not is_admin() then raise exception 'No autorizado'; end if;
 select * into x from redemptions where id=p_id for update;
 if x.status in('Entregado','Rechazado') then raise exception 'Canje ya cerrado'; end if;
 update redemptions set status=p_status,updated_at=now() where id=p_id;
 if p_status='Rechazado' and not x.refunded then
  update redemptions set refunded=true where id=p_id;
  update rewards set stock=stock+1 where id=x.reward_id;
  perform _move(x.user_id,x.cost,'Reembolso de canje','ref-'||p_id,auth.uid());
 end if;
 perform notify(x.user_id,'Canje '||p_status,'El estado de tu canje cambió a '||p_status); end $$;

create or replace function public.submit_mission(p_mission uuid,p_answer text,p_link text) returns uuid language plpgsql security definer set search_path=public as $$
declare m missions; sid uuid;
begin if not is_ok() then raise exception 'Cuenta no autorizada'; end if;
 select * into m from missions where id=p_mission and active and (starts_at is null or starts_at<=now()) and (ends_at is null or ends_at>=now());
 if not found then raise exception 'Misión no disponible'; end if;
 if m.kind<>'diaria' and exists(select 1 from submissions where mission_id=p_mission and user_id=auth.uid() and status<>'rechazada') then raise exception 'Ya participaste'; end if;
 insert into submissions(mission_id,user_id,answer,link) values(p_mission,auth.uid(),left(p_answer,1000),left(p_link,500)) returning id into sid; return sid; end $$;

create or replace function public.admin_review_submission(p_id uuid,p_approve boolean) returns void language plpgsql security definer set search_path=public as $$
declare s submissions; m missions;
begin if not is_admin() then raise exception 'No autorizado'; end if;
 select * into s from submissions where id=p_id for update;
 if s.status<>'pendiente' then raise exception 'Ya revisada'; end if;
 select * into m from missions where id=s.mission_id;
 if p_approve then
  update submissions set status='aprobada',paid=true where id=p_id;
  perform _move(s.user_id,m.reward,'Misión: '||m.title,'sub-'||p_id,auth.uid());
  perform notify(s.user_id,'Misión aprobada','+'||m.reward||' puntos por '||m.title);
 else update submissions set status='rechazada' where id=p_id;
  perform notify(s.user_id,'Misión rechazada','Tu participación en '||m.title||' no fue aprobada.'); end if; end $$;

create or replace function public.admin_stats() returns json language plpgsql security definer set search_path=public as $$
begin if not is_admin() then raise exception 'No autorizado'; end if;
 return json_build_object('usuarios',(select count(*) from profiles),'pendientes',(select count(*) from profiles where not approved),
 'puntos_entregados',(select coalesce(sum(amount),0) from point_movements where amount>0),'puntos_canjeados',(select coalesce(sum(cost),0) from redemptions where status<>'Rechazado'),
 'canjes_pendientes',(select count(*) from redemptions where status in('Pendiente','Preparando','Listo')),'misiones_completadas',(select count(*) from submissions where status='aprobada')); end $$;

create or replace view public.public_ranking with(security_invoker=false) as
 select username,avatar_url,points_total from profiles where approved and not blocked order by points_total desc;
grant select on public.public_ranking to authenticated;
grant execute on function public.redeem_reward,public.submit_mission,public.admin_approve_user,public.admin_set_blocked,public.admin_adjust_points,public.admin_set_redemption,public.admin_review_submission,public.admin_stats to authenticated;
