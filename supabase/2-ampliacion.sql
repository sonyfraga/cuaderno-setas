-- Cuaderno de Setas · ampliación 2 (estado de las setas, gente en la zona y sitios para dormir con la furgo)
-- Pegar entero en Supabase > SQL Editor > Run. Se puede ejecutar más de una vez.

-- ---------- Más datos en cada registro ----------
alter table public.registros add column if not exists sanidad text[];
alter table public.registros add column if not exists gente text[];
alter table public.registros add column if not exists extra jsonb;

create or replace view public.registros_grupo as
select r.id, r.user_id, coalesce(m.nombre, split_part(m.email,'@',1)) as autor,
       r.fecha, r.especie, r.cantidad, r.unidad, r.terreno, r.arboles, r.altitud,
       r.orientacion, r.suelo, r.estado, r.notas, r.zona, r.sitio,
       case when r.sitio = 'exacto' then r.lat else round(r.lat::numeric, 1)::float8 end as lat,
       case when r.sitio = 'exacto' then r.lon else round(r.lon::numeric, 1)::float8 end as lon,
       r.tiempo, r.luna, r.foto, r.creado, r.sanidad, r.gente, r.extra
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

create or replace view public.pernoctas_grupo as
select p.*, coalesce(m.nombre, split_part(m.email,'@',1)) as autor
from public.pernoctas p left join public.miembros m on m.user_id = p.user_id
where p.compartir and public.es_miembro();
grant select on public.pernoctas_grupo to authenticated;

-- Las fotos de pernoctas compartidas también las puede ver el grupo
create or replace function public.foto_compartida(p_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.es_miembro() and (
    exists (select 1 from public.registros where foto = p_name and compartir)
    or exists (select 1 from public.pernoctas where foto = p_name and compartir))
$$;
