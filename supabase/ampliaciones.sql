-- Cuaderno de Setas · TODAS las ampliaciones juntas (estado de las setas, gente, furgo y salida segura)
-- OJO: si vuelves a ejecutar este archivo, ejecuta DESPUÉS también subgrupos.sql (es el último y manda sobre este).
-- Pegar entero en Supabase > SQL Editor > Run. Se puede ejecutar más de una vez.

-- ---------- Más datos en cada registro ----------
alter table public.registros add column if not exists sanidad text[];
alter table public.registros add column if not exists gente text[];
alter table public.registros add column if not exists extra jsonb;
alter table public.registros add column if not exists titulo text;

drop view if exists public.registros_grupo;
create view public.registros_grupo as
select r.id, r.user_id, coalesce(m.nombre, split_part(m.email,'@',1)) as autor,
       r.fecha, r.especie, r.cantidad, r.unidad, r.terreno, r.arboles, r.altitud,
       r.orientacion, r.suelo, r.estado, r.notas, r.zona, r.sitio,
       case when r.sitio = 'exacto' then r.lat else round(r.lat::numeric, 1)::float8 end as lat,
       case when r.sitio = 'exacto' then r.lon else round(r.lon::numeric, 1)::float8 end as lon,
       r.tiempo, r.luna, r.foto, r.creado, r.sanidad, r.gente, r.extra, r.titulo
from public.registros r
left join public.miembros m on m.user_id = r.user_id
where r.compartir and public.es_miembro();
grant select on public.registros_grupo to authenticated, anon;

-- ---------- Sitios para dormir con la furgo ----------
create table if not exists public.pernoctas (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  nombre      text not null,
  tipo        text,
  fecha       timestamptz not null default now(),
  lat         double precision,
  lon         double precision,
  valoracion  smallint,
  detalles    text[],
  notas       text,
  foto        text,
  compartir   boolean not null default false,
  creado      timestamptz not null default now()
);
alter table public.pernoctas enable row level security;
drop policy if exists "pernoctas: las mías" on public.pernoctas;
create policy "pernoctas: las mías" on public.pernoctas for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.es_miembro());
grant select, insert, update, delete on public.pernoctas to authenticated;
alter table public.pernoctas add column if not exists tipo text;

-- Furgo ampliada: varias fotos y datos de acceso, servicios, avisos y visitas
alter table public.pernoctas add column if not exists extra jsonb;
alter table public.pernoctas add column if not exists fotos text[];

drop view if exists public.pernoctas_grupo;
create view public.pernoctas_grupo as
select p.*, coalesce(m.nombre, split_part(m.email,'@',1)) as autor
from public.pernoctas p left join public.miembros m on m.user_id = p.user_id
where p.compartir and public.es_miembro();
grant select on public.pernoctas_grupo to authenticated;

-- Las fotos de pernoctas compartidas también las puede ver el grupo
create or replace function public.foto_compartida(p_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.es_miembro() and (
    exists (select 1 from public.registros where (foto = p_name or coalesce(extra->'fotos','[]'::jsonb) ? p_name) and compartir)
    or exists (select 1 from public.pernoctas where (foto = p_name or p_name = any(fotos)) and compartir))
$$;

-- ---------- Salida segura: posición compartida con el grupo ----------
create table if not exists public.posiciones (
  user_id     uuid primary key default auth.uid() references auth.users on delete cascade,
  lat         double precision not null,
  lon         double precision not null,
  precision   integer,
  vuelta      timestamptz,
  activo      boolean not null default true,
  actualizado timestamptz not null default now()
);
alter table public.posiciones enable row level security;
drop policy if exists "posiciones: la mía" on public.posiciones;
create policy "posiciones: la mía" on public.posiciones for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.es_miembro());
grant select, insert, update, delete on public.posiciones to authenticated;
alter table public.posiciones add column if not exists bateria integer;
alter table public.posiciones add column if not exists rastro jsonb;

-- El grupo solo ve las posiciones activas de las últimas 12 horas
create or replace view public.posiciones_grupo with (security_invoker = false) as
select p.user_id, p.lat, p.lon, p.precision, p.vuelta, p.actualizado,
       coalesce(m.nombre, split_part(m.email,'@',1)) as autor,
       p.bateria, p.rastro
from public.posiciones p left join public.miembros m on m.user_id = p.user_id
where p.activo and p.actualizado > now() - interval '12 hours' and public.es_miembro();
grant select on public.posiciones_grupo to authenticated;

-- ---------- Quieren entrar (también está suelto en solicitudes.sql) ----------

create table if not exists public.solicitudes (
  email   text primary key,
  user_id uuid references auth.users on delete cascade,
  nombre  text,
  creado  timestamptz not null default now()
);
alter table public.solicitudes enable row level security;
drop policy if exists "solicitudes: admin ve" on public.solicitudes;
create policy "solicitudes: admin ve" on public.solicitudes for select to authenticated using (public.es_admin());
drop policy if exists "solicitudes: admin borra" on public.solicitudes;
create policy "solicitudes: admin borra" on public.solicitudes for delete to authenticated using (public.es_admin());

-- Al entrar: si no estás en el grupo, se apunta tu petición para que la administradora la vea
create or replace function public.entrar(p_nombre text default null) returns public.miembros
language plpgsql security definer set search_path = public as $$
declare r public.miembros;
begin
  if auth.uid() is null then return null; end if;
  if not exists (select 1 from public.miembros) then
    insert into public.miembros(email, user_id, nombre, es_admin)
    values (public.mi_email(), auth.uid(), nullif(trim(p_nombre),''), true);
  else
    update public.miembros
       set user_id = auth.uid(),
           nombre  = coalesce(nullif(trim(p_nombre),''), nombre)
     where email = public.mi_email();
  end if;
  select * into r from public.miembros where email = public.mi_email();
  if r.email is null then
    insert into public.solicitudes(email, user_id, nombre)
    values (public.mi_email(), auth.uid(),
            coalesce(nullif(trim(p_nombre),''), (select raw_user_meta_data->>'nombre' from auth.users where id = auth.uid())))
    on conflict (email) do update set user_id = excluded.user_id, nombre = coalesce(excluded.nombre, solicitudes.nombre);
  else
    delete from public.solicitudes where email = r.email;
  end if;
  return r;
end $$;
grant execute on function public.entrar(text) to authenticated;

-- Aceptar a alguien que quiere entrar (solo la administradora)
create or replace function public.aceptar(p_email text) returns void
language plpgsql security definer set search_path = public as $$
declare s public.solicitudes;
begin
  if not public.es_admin() then raise exception 'Solo la administradora puede aceptar'; end if;
  select * into s from public.solicitudes where email = lower(p_email);
  if s.email is null then return; end if;
  insert into public.miembros(email, user_id, nombre) values (s.email, s.user_id, s.nombre)
  on conflict (email) do update set user_id = excluded.user_id, nombre = coalesce(miembros.nombre, excluded.nombre);
  delete from public.solicitudes where email = s.email;
end $$;
grant execute on function public.aceptar(text) to authenticated;

-- ---------- "Me han dicho que sale" (avisos de otros, no son hallazgos) ----------
create table if not exists public.rumores (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users on delete cascade,
  especie   text not null,
  lat       double precision not null,
  lon       double precision not null,
  zona      text,
  nota      text,
  fecha     timestamptz not null default now(),
  compartir boolean not null default true
);
alter table public.rumores enable row level security;
drop policy if exists "rumores: los míos" on public.rumores;
create policy "rumores: los míos" on public.rumores for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.es_miembro());
drop view if exists public.rumores_grupo;
create view public.rumores_grupo as
select r.id, r.user_id, coalesce(m.nombre, split_part(m.email,'@',1)) as autor, r.especie, r.lat, r.lon, r.zona, r.nota, r.fecha
from public.rumores r left join public.miembros m on m.user_id = r.user_id
where r.compartir and r.fecha > now() - interval '15 days' and public.es_miembro();
grant select on public.rumores_grupo to authenticated;
