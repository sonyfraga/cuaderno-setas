-- Cuaderno de Setas · vídeos en los hallazgos.
-- Deja que el grupo vea los vídeos de los hallazgos COMPARTIDOS (los privados solo los ve quien los subió).
-- Se puede ejecutar las veces que haga falta.
create or replace function public.foto_compartida(p_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.es_miembro() and (
    exists (select 1 from public.registros where (foto = p_name
              or coalesce(extra->'fotos','[]'::jsonb) ? p_name
              or coalesce(extra->'videos','[]'::jsonb) ? p_name) and compartir)
    or exists (select 1 from public.pernoctas where (foto = p_name or p_name = any(fotos)) and compartir))
$$;
grant execute on function public.foto_compartida(text) to authenticated;

notify pgrst, 'reload schema';
