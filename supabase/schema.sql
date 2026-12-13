-- Cuaderno de Setas: base de datos (pegar entero en Supabase > SQL Editor > Run)
-- OJO: si vuelves a ejecutar este archivo, ejecuta DESPUÉS también subgrupos.sql (es el último y manda sobre este).
-- Se puede ejecutar más de una vez sin romper nada.

-- ---------- Miembros del grupo ----------
create table if not exists public.miembros (
  email      text primary key,
  user_id    uuid unique references auth.users on delete set null,
  nombre     text,
  es_admin   boolean not null default false,
  creado     timestamptz not null default now()
);
alter table public.miembros enable row level security;

create or replace function public.mi_email() returns text
language sql stable as $$ select lower(coalesce(auth.jwt()->>'email','')) $$;

create or replace function public.es_miembro() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.miembros where email = public.mi_email())
$$;

create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.miembros where email = public.mi_email() and es_admin)
$$;

drop policy if exists "miembros: ver" on public.miembros;
create policy "miembros: ver" on public.miembros for select to authenticated using (public.es_miembro());
drop policy if exists "miembros: invitar" on public.miembros;
create policy "miembros: invitar" on public.miembros for insert to authenticated
  with check (public.es_admin() and email = lower(email) and not es_admin);
drop policy if exists "miembros: quitar" on public.miembros;
create policy "miembros: quitar" on public.miembros for delete to authenticated
  using (public.es_admin() and email <> public.mi_email());

-- Al entrar: el primero en usar la app queda como administrador; los demás deben estar invitados.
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
  return r;
end $$;
grant execute on function public.entrar(text) to authenticated;

-- ---------- Registros de setas ----------
create table if not exists public.registros (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  fecha       timestamptz not null,
  especie     text not null,
  cantidad    numeric,
  unidad      text,
  terreno     text,
  arboles     text[],
  altitud     integer,
  orientacion text,
  suelo       text,
  estado      text,
  notas       text,
  zona        text,
  lat         double precision,
  lon         double precision,
  precision_m integer,
  tiempo      jsonb,
  luna        jsonb,
  foto        text,
  compartir   boolean not null default false,
  sitio       text not null default 'exacto' check (sitio in ('exacto','zona')),
  creado      timestamptz not null default now(),
  editado     timestamptz not null default now()
);
alter table public.registros enable row level security;

drop policy if exists "registros: los míos" on public.registros;
create policy "registros: los míos" on public.registros for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.es_miembro());

-- Lo que ve el grupo: solo lo compartido, y si se eligió "solo la zona" el punto se redondea (unos 5-10 km).
create or replace view public.registros_grupo as
select r.id, r.user_id, coalesce(m.nombre, split_part(m.email,'@',1)) as autor,
       r.fecha, r.especie, r.cantidad, r.unidad, r.terreno, r.arboles, r.altitud,
       r.orientacion, r.suelo, r.estado, r.notas, r.zona, r.sitio,
       case when r.sitio = 'exacto' then r.lat else round(r.lat::numeric, 1)::float8 end as lat,
       case when r.sitio = 'exacto' then r.lon else round(r.lon::numeric, 1)::float8 end as lon,
       r.tiempo, r.luna, r.foto, r.creado
from public.registros r
left join public.miembros m on m.user_id = r.user_id
where r.compartir and public.es_miembro();
-- (anon puede consultar la vista, pero sin sesión no devuelve nada)
grant select on public.registros_grupo to authenticated;

-- ---------- Fotos ----------
insert into storage.buckets (id, name, public) values ('fotos', 'fotos', false)
on conflict (id) do nothing;

create or replace function public.foto_compartida(p_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.es_miembro() and exists (select 1 from public.registros where foto = p_name and compartir)
$$;

drop policy if exists "fotos: subir las mías" on storage.objects;
create policy "fotos: subir las mías" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text and public.es_miembro());
drop policy if exists "fotos: cambiar las mías" on storage.objects;
create policy "fotos: cambiar las mías" on storage.objects for update to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "fotos: borrar las mías" on storage.objects;
create policy "fotos: borrar las mías" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "fotos: ver" on storage.objects;
create policy "fotos: ver" on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and ((storage.foldername(name))[1] = auth.uid()::text or public.foto_compartida(name)));

-- ---------- Permisos de acceso (por si el proyecto no los da por defecto) ----------
grant usage on schema public to authenticated;
grant select, insert, delete on public.miembros to authenticated;
grant select, insert, update, delete on public.registros to authenticated;
grant execute on function public.mi_email(), public.es_miembro(), public.es_admin(), public.foto_compartida(text) to authenticated;
-- Permite a la tarea automática consultar sin sesión (no ve nada: solo mantiene despierta la base de datos)
grant usage on schema public to anon;
grant select on public.registros_grupo to anon;
