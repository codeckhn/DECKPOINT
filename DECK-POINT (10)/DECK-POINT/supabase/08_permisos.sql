grant usage on schema public to authenticated;
grant select,insert,update,delete on all tables in schema public to authenticated;
grant usage,select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
revoke execute on function public.notify(uuid,text,text) from public,anon,authenticated;
revoke execute on function public._move(uuid,int,text,text,uuid) from public,anon,authenticated;
revoke execute on function public.check_badges(uuid) from public,anon,authenticated;
revoke all on all tables in schema public from anon;