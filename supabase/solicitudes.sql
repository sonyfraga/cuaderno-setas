-- Cuaderno de Setas · "Quieren entrar": quien se registra sin estar invitado aparece en Grupo para aceptarle.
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
