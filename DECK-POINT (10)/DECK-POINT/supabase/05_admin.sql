-- DECK POINT · 05 · Administrador. 
-- 1) Regístrate en la web con zamoragg6654@gmail.com y confirma el correo.
-- 2) Si te registraste ANTES de ejecutar 02_functions.sql, ejecuta esto para promoverte:
update public.profiles set role='admin',approved=true
 where id=(select id from auth.users where lower(email)='zamoragg6654@gmail.com');
