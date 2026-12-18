-- DECK POINT · 08 · Permisos base para usuarios con sesión. Ejecutar al final; se puede repetir.
grant usage on schema public to authenticated;
grant select,insert,update,delete on all tables in schema public to authenticated;
grant usage,select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
-- Las funciones internas no deben poder llamarse desde la web:
do $$ begin
 begin revoke execute on function public.notify(uuid,text,text) from public,anon,authenticated; exception when undefined_function then null; end;
 begin revoke execute on function public.notify(uuid,text,text,text) from public,anon,authenticated; exception when undefined_function then null; end;
 begin revoke execute on function public._move(uuid,int,text,text,uuid) from public,anon,authenticated; exception when undefined_function then null; end;
 begin revoke execute on function public.check_badges(uuid) from public,anon,authenticated; exception when undefined_function then null; end;
end $$;
-- Sin sesión no se puede leer nada:
revoke all on all tables in schema public from anon;
