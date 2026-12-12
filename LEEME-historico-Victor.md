# Histórico inicial de pluviómetros (Meteoclimatic)

Grabado cada 30 min por el pluviómetro de Victor. Sirve para que el cuaderno tenga lluvia medida
desde antes de que arranque su propio grabador. **Mismo formato** que el que pide el prompt.

- **Días:** 2026-09-25 → 2026-12-03 (hora de Madrid).
- **Estaciones:** 1428 · **días-estación:** 91436.

## Ficheros
- `estaciones.json` → `{ id: { nombre, lat, lon, region, auditada } }`
- `lluvia/AAAA-MM.json` → `{ "AAAA-MM-DD": { id: mm } }` — lluvia total de ese día en esa estación.

## Cómo leerlo
- **Un 0 es un 0 medido.** Si una estación no aparece un día, ese día es **desconocido** (`null`), no seco.
- La lluvia del día es el **máximo** del acumulado diario. Meteoclimatic lo pone a cero a **medianoche
  de Madrid** (medido: 22h UTC en verano, 23h en invierno), pero algunas estaciones se actualizan tarde y
  a las 00:30 todavía traen el total de AYER. Ya corregido aquí (6440 días-estación): si antes de
  las 03:00 el acumulado cae a menos de la mitad, lo anterior a la caída es de ayer y se tira.
  **El grabador propio tiene que hacer lo mismo** o contará dos veces la lluvia de los días de tormenta.
- Ya filtrado: fuera >200 mm/día (avería) y días con ≥1 mm y humedad máxima <55 % (pluviómetro roto:
  no llueve con el aire seco). Descartados: 51 por avería, 70 por aire seco.
- Fuera los días en que el grabador no cubrió la tarde: 2026-12-04 (hasta 7.5h).
- `auditada`: **true** = Meteoclimatic publica su gráfico mensual (pasa su auditoría de calidad) ·
  **false** = no la pasa · **null** = no comprobado. Comprobadas: 43 sí, 139 no.
  Ojo: con `false` el dato puede ser real (tormenta local) o un aparato descalibrado, y no hay forma de
  saberlo. Caso real: Cosuenda (no auditada) marcó 22,4 mm con sus cuatro vecinas entre 2,8 y 8,8.

## Fusionar con el grabador propio
Para un mismo día y estación, si los dos tienen dato, quedarse con el **máximo** (los dos leen el
mismo acumulado; el mayor es el que llegó más tarde).
