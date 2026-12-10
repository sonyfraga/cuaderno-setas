-- Compañeros: batería y camino recorrido de cada uno (para verlos en el mapa)
-- Se puede ejecutar las veces que haga falta.
alter table public.posiciones add column if not exists bateria integer;
alter table public.posiciones add column if not exists rastro jsonb;

create or replace view public.posiciones_grupo with (security_invoker = false) as
select p.user_id, p.lat, p.lon, p.precision, p.vuelta, p.actualizado,
       coalesce(m.nombre, split_part(m.email,'@',1)) as autor,
       p.bateria, p.rastro
from public.posiciones p left join public.miembros m on m.user_id = p.user_id
where p.activo and p.actualizado > now() - interval '12 hours' and public.es_miembro();
grant select on public.posiciones_grupo to authenticated;
