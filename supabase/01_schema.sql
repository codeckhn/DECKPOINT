-- DECK POINT · 01 · Tablas. Ejecutar primero en Supabase > SQL Editor.
create extension if not exists pgcrypto;
create table if not exists public.profiles(
 id uuid primary key references auth.users(id) on delete cascade,
 username text unique not null check(char_length(username) between 3 and 24),
 deck_code text unique not null,
 avatar_url text,
 role text not null default 'user' check(role in('user','admin')),
 approved boolean not null default false,
 blocked boolean not null default false,
 points int not null default 0 check(points>=0),
 points_total int not null default 0,
 created_at timestamptz not null default now());
create table if not exists public.ranks(id serial primary key,name text not null,description text,image_url text,min_points int not null,sort_order int not null);
create table if not exists public.point_movements(id uuid primary key default gen_random_uuid(),user_id uuid not null references profiles(id) on delete cascade,amount int not null,reason text not null,ref text unique,created_by uuid references profiles(id),created_at timestamptz default now());
create table if not exists public.rewards(id uuid primary key default gen_random_uuid(),name text not null,description text,category text default 'General',price int not null check(price>=0),stock int not null default 0 check(stock>=0),image_url text,active boolean default true,created_at timestamptz default now());
create table if not exists public.redemptions(id uuid primary key default gen_random_uuid(),user_id uuid not null references profiles(id),reward_id uuid not null references rewards(id),cost int not null,status text not null default 'Pendiente' check(status in('Pendiente','Preparando','Listo','Entregado','Rechazado')),refunded boolean default false,created_at timestamptz default now(),updated_at timestamptz default now());
create table if not exists public.missions(id uuid primary key default gen_random_uuid(),title text not null,description text,instructions text,image_url text,reward int not null check(reward>=0),kind text default 'diaria',starts_at timestamptz,ends_at timestamptz,active boolean default true,created_at timestamptz default now());
create table if not exists public.submissions(id uuid primary key default gen_random_uuid(),mission_id uuid not null references missions(id) on delete cascade,user_id uuid not null references profiles(id) on delete cascade,answer text,link text,status text default 'pendiente' check(status in('pendiente','aprobada','rechazada')),paid boolean default false,created_at timestamptz default now());
create unique index if not exists one_pending_sub on submissions(mission_id,user_id) where status='pendiente';
create table if not exists public.badges(id serial primary key,name text not null,description text,image_url text,condition text);
create table if not exists public.user_badges(user_id uuid references profiles(id) on delete cascade,badge_id int references badges(id) on delete cascade,earned_at timestamptz default now(),primary key(user_id,badge_id));
create table if not exists public.notifications(id uuid primary key default gen_random_uuid(),user_id uuid not null references profiles(id) on delete cascade,title text not null,body text,read boolean default false,created_at timestamptz default now());
create table if not exists public.announcements(id uuid primary key default gen_random_uuid(),title text not null,body text,image_url text,created_at timestamptz default now());
create table if not exists public.chat_messages(id uuid primary key default gen_random_uuid(),user_id uuid not null references profiles(id) on delete cascade,body text not null check(char_length(body) between 1 and 500),created_at timestamptz default now());
create index if not exists i_mov_user on point_movements(user_id,created_at desc);
create index if not exists i_red_user on redemptions(user_id,created_at desc);
create index if not exists i_not_user on notifications(user_id,created_at desc);
create index if not exists i_chat on chat_messages(created_at desc);
create index if not exists i_rank on profiles(points_total desc);
