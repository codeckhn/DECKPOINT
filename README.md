# DECK POINT
Plataforma de recompensas · HTML + CSS + JS + Supabase + GitHub Pages.

## 1. Abrir en Visual Studio Code
Descomprime el ZIP → VS Code → Archivo › Abrir carpeta › `DECK-POINT`. Para probar en local usa la extensión *Live Server*.

## 2. Configurar Supabase
1. En el SQL Editor ejecuta en orden: `01_schema.sql`, `02_functions.sql`, `03_rls.sql`, `04_seed.sql`, y por último `06_upgrade.sql` y `07_admin_tools.sql` y `08_permisos.sql` (perfil, capturas, tienda grande, insignias automáticas).
2. En `js/config.js` pega tu **publishable key** (Settings › API) y tu `SITE_URL`.
3. Authentication › URL Configuration: *Site URL* = tu enlace de GitHub Pages; añade el mismo en *Redirect URLs* (y `http://127.0.0.1:5500` para pruebas).
4. Authentication › Providers › Email: activa *Confirm email*.
5. Authentication › Email Templates: pega `supabase/email-confirmacion.html` (Confirm signup) y `email-recuperacion.html` (Reset password).

## 3. Cuenta administradora
Regístrate en la web con `zamoragg6654@gmail.com` y la contraseña que elijas, confirma el correo y entrarás ya como admin (el trigger lo detecta). Si te registraste antes, ejecuta `05_admin.sql`.
> La contraseña NUNCA va en el código. Como la compartiste en un chat, cámbiala por una nueva y más larga.

## 4. Tus imágenes
Coloca `logo.png` y `favicon.png` en `images/`, y premios, rangos, insignias, etc. en sus subcarpetas. Sin logo se usa uno provisional (`assets/logo-provisional.svg`). Tus redes se editan en `js/config.js`; las preguntas del bot en `js/faq.js` (37 incluidas).

## 5. GitHub y GitHub Pages
1. Crea un repositorio `DECK-POINT` en GitHub y sube la carpeta (`git init`, `git add .`, `git commit -m "DECK POINT"`, `git remote add origin ...`, `git push -u origin main`).
2. Settings › Pages › Deploy from branch › `main` / root.
3. Tu enlace será `https://TU_USUARIO.github.io/DECK-POINT/`. Actualiza con `git push` tras cada cambio.

## Seguridad
Frontend solo con clave publishable. Puntos, canjes, inventario y recompensas pasan por funciones SQL `security definer` con control de duplicados, y todo está protegido con RLS.
