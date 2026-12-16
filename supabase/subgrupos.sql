-- Cuaderno de Setas · SUBGRUPOS (y todo lo que faltaba por poner: compañeros y vídeos)
-- Pegar entero en Supabase > SQL Editor > Run. Se puede ejecutar las veces que haga falta.
--
-- Qué hace:
--  · La administradora crea subgrupos con nombre (p. ej. «Los del Pirineo») y mete a cada persona
--    en uno o en varios.
--  · Al compartir algo, cada uno elige: TODO el grupo (como hasta ahora) o solo uno o varios subgrupos.
--  · Lo que ya estaba compartido sigue viéndolo todo el grupo.

-- ---------- Tablas ----------
create table if not exists public.subgrupos (
  id      uuid primary key default gen_random_uuid(),
  nombre  text not null,
  creado  timestamptz not null default now()
);
create table if not exists public.subgrupo_miembros (
  subgrupo_id uuid not null references public.subgrupos on delete cascade,
  email       text not null references public.miembros(email) on delete cascade on update cascade,
  primary key (subgrupo_id, email)
);
-- Nadie las toca directamente: todo pasa por las funciones de abajo
alter table public.subgrupos enable row level security;
alter table public.subgrupo_miembros enable row level security;
revoke all on public.subgrupos, public.subgrupo_miembros from anon, authenticated;

-- ¿Puedo ver algo compartido con estos subgrupos? (vacío = todo el grupo; la administradora lo ve todo)
create or replace function public.puede_ver(p_grupos jsonb) returns boolean
language sql stable security definer set search_path = public as $$
  select public.es_miembro() and (
    public.es_admin() or p_grupos is null or jsonb_typeof(p_grupos) <> 'array' or jsonb_array_length(p_grupos) = 0
    or exists (select 1 from public.subgrupo_miembros sm
               where sm.email = public.mi_email() and p_grupos ? sm.subgrupo_id::text))
$$;
grant execute on function public.puede_ver(jsonb) to authenticated;

-- Mis subgrupos (la administradora ve todos) con quién hay en cada uno
create or replace function public.mis_subgrupos() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', s.id, 'nombre', s.nombre,
           'miembros', (select coalesce(jsonb_agg(jsonb_build_object('email', m.email,
                               'nombre', coalesce(m.nombre, split_part(m.email,'@',1))) order by m.nombre), '[]'::jsonb)
                        from public.subgrupo_miembros sm join public.miembros m on m.email = sm.email
                        where sm.subgrupo_id = s.id)) order by s.nombre), '[]'::jsonb)
  from public.subgrupos s
  where public.es_miembro() and (public.es_admin()
        or exists (select 1 from public.subgrupo_miembros x where x.subgrupo_id = s.id and x.email = public.mi_email()))
$$;
grant execute on function public.mis_subgrupos() to authenticated;

-- Crear o cambiar un subgrupo: nombre y quién está (solo la administradora)
create or replace function public.subgrupo_guardar(p_id uuid, p_nombre text, p_emails text[]) returns uuid
language plpgsql security definer set search_path = public as $$
declare v uuid := p_id;
begin
  if not public.es_admin() then raise exception 'Solo la administradora puede cambiar los subgrupos'; end if;
  if coalesce(trim(p_nombre),'') = '' then raise exception 'Ponle un nombre al subgrupo'; end if;
  if v is null or not exists (select 1 from public.subgrupos where id = v) then
    insert into public.subgrupos(id, nombre) values (coalesce(v, gen_random_uuid()), trim(p_nombre)) returning id into v;
  else
    update public.subgrupos set nombre = trim(p_nombre) where id = v;
  end if;
  delete from public.subgrupo_miembros where subgrupo_id = v;
  insert into public.subgrupo_miembros(subgrupo_id, email)
  select v, m.email from public.miembros m
  where m.es_admin or m.email = any(select lower(e) from unnest(coalesce(p_emails,'{}')) e)  -- la administradora está en todos
  on conflict do nothing;
  return v;
end $$;
grant execute on function public.subgrupo_guardar(uuid, text, text[]) to authenticated;

create or replace function public.subgrupo_borrar(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.es_admin() then raise exception 'Solo la administradora puede borrar subgrupos'; end if;
  delete from public.subgrupos where id = p_id;
end $$;
grant execute on function public.subgrupo_borrar(uuid) to authenticated;

-- Poner a una persona en los subgrupos elegidos (al aceptarla o invitarla)
create or replace function public.subgrupos_de(p_email text, p_ids uuid[]) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.es_admin() then raise exception 'Solo la administradora puede cambiar los subgrupos'; end if;
  delete from public.subgrupo_miembros where email = lower(p_email);
  insert into public.subgrupo_miembros(subgrupo_id, email)
  select s.id, m.email from public.subgrupos s, public.miembros m
  where s.id = any(coalesce(p_ids,'{}')) and m.email = lower(p_email)
  on conflict do nothing;
end $$;
grant execute on function public.subgrupos_de(text, uuid[]) to authenticated;

-- La administradora está en todos los subgrupos (también en los que ya existían)
insert into public.subgrupo_miembros(subgrupo_id, email)
select s.id, m.email from public.subgrupos s, public.miembros m where m.es_admin
on conflict do nothing;

-- ---------- Con quién se comparte cada cosa ----------
-- Hallazgos y sitios de furgo: se guarda en extra.grupos. «Me han dicho» y posiciones: columna grupos.
alter table public.rumores    add column if not exists grupos jsonb;
alter table public.posiciones add column if not exists grupos jsonb;
-- (lo que faltaba de compañeros: batería y camino recorrido)
alter table public.posiciones add column if not exists bateria integer;
alter table public.posiciones add column if not exists rastro jsonb;
-- (botón 📢 Alarma: el grupo ve que alguien la ha pulsado)
alter table public.posiciones add column if not exists alarma timestamptz;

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
where r.compartir and public.puede_ver(r.extra->'grupos');
grant select on public.registros_grupo to authenticated, anon;

drop view if exists public.pernoctas_grupo;
create view public.pernoctas_grupo as
select p.*, coalesce(m.nombre, split_part(m.email,'@',1)) as autor
from public.pernoctas p left join public.miembros m on m.user_id = p.user_id
where p.compartir and public.puede_ver(p.extra->'grupos');
grant select on public.pernoctas_grupo to authenticated;

drop view if exists public.rumores_grupo;
create view public.rumores_grupo as
select r.id, r.user_id, coalesce(m.nombre, split_part(m.email,'@',1)) as autor, r.especie, r.lat, r.lon, r.zona, r.nota, r.fecha, r.no_sale, r.grupos
from public.rumores r left join public.miembros m on m.user_id = r.user_id
where r.compartir and (r.fecha > now() - interval '15 days' or r.no_sale) and public.puede_ver(r.grupos);
grant select on public.rumores_grupo to authenticated;

drop view if exists public.posiciones_grupo;
create view public.posiciones_grupo as
select p.user_id, p.lat, p.lon, p.precision, p.vuelta, p.actualizado,
       coalesce(m.nombre, split_part(m.email,'@',1)) as autor,
       p.bateria, p.rastro, p.grupos, p.alarma
from public.posiciones p left join public.miembros m on m.user_id = p.user_id
where p.activo and p.actualizado > now() - interval '12 hours' and public.puede_ver(p.grupos);
grant select on public.posiciones_grupo to authenticated;

-- Fotos y vídeos: solo los ve quien puede ver el hallazgo o el sitio
create or replace function public.foto_compartida(p_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.es_miembro() and (
    exists (select 1 from public.registros where (foto = p_name
              or coalesce(extra->'fotos','[]'::jsonb) ? p_name
              or coalesce(extra->'videos','[]'::jsonb) ? p_name)
            and compartir and public.puede_ver(extra->'grupos'))
    or exists (select 1 from public.pernoctas where (foto = p_name or p_name = any(fotos))
            and compartir and public.puede_ver(extra->'grupos')))
$$;
grant execute on function public.foto_compartida(text) to authenticated;

-- Que la app vea los cambios al momento
notify pgrst, 'reload schema';
