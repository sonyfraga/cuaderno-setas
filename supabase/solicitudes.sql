-- Cuaderno de Setas · "Quieren entrar" (aceptar a quien se registra), "Me han dicho que sale / que no sale" y varias fotos por hallazgo.
-- OJO: si vuelves a ejecutar este archivo, ejecuta DESPUÉS también subgrupos.sql (es el último y manda sobre este).
-- Pegar entero en Supabase > SQL Editor > Run. Se puede ejecutar más de una vez.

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
-- «Me han dicho que ahí NO sale»: no caduca y baja la probabilidad de esa seta en esa zona
alter table public.rumores add column if not exists no_sale boolean not null default false;
drop view if exists public.rumores_grupo;
create view public.rumores_grupo as
select r.id, r.user_id, coalesce(m.nombre, split_part(m.email,'@',1)) as autor, r.especie, r.lat, r.lon, r.zona, r.nota, r.fecha, r.no_sale
from public.rumores r left join public.miembros m on m.user_id = r.user_id
where r.compartir and (r.fecha > now() - interval '15 days' or r.no_sale) and public.es_miembro();
grant select on public.rumores_grupo to authenticated;
-- Permisos para que la app pueda guardar y leer «Me han dicho» y las solicitudes
grant select, insert, update, delete on public.rumores to authenticated;
grant select, delete on public.solicitudes to authenticated;

-- Varias fotos por hallazgo: el grupo también puede ver las fotos extra de lo compartido
create or replace function public.foto_compartida(p_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.es_miembro() and (
    exists (select 1 from public.registros where (foto = p_name or coalesce(extra->'fotos','[]'::jsonb) ? p_name) and compartir)
    or exists (select 1 from public.pernoctas where (foto = p_name or p_name = any(fotos)) and compartir))
$$;

-- Que la app vea los cambios al momento
notify pgrst, 'reload schema';
