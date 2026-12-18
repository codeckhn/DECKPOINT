-- DECK POINT · 07 · Herramientas de admin: asignar o quitar rol de administrador.
create or replace function public.admin_set_role(p_user uuid,p_role text) returns void language plpgsql security definer set search_path=public as $$
begin if not is_admin() then raise exception 'No autorizado'; end if;
 if p_role not in('user','admin') then raise exception 'Rol no válido'; end if;
 if p_user=auth.uid() and p_role<>'admin' then raise exception 'No puedes quitarte el rol a ti mismo'; end if;
 update profiles set role=p_role,approved=(approved or p_role='admin'),blocked=(blocked and p_role<>'admin') where id=p_user;
 perform notify(p_user,case when p_role='admin' then 'Ahora eres administrador' else 'Ya no eres administrador' end,'Un administrador cambió tu rol.'); end $$;
grant execute on function public.admin_set_role(uuid,text) to authenticated;
