# Cuaderno de Setas

Diario de setas para un grupo privado: foto, punto en el mapa (capas del IGN y del Mapa Forestal de España), tiempo y lluvia de los días anteriores apuntados solos (Open-Meteo), y cada uno decide qué comparte.

- App estática (PWA) publicada con GitHub Pages.
- Datos en Supabase: `supabase/schema.sql` crea las tablas, las reglas de acceso y el almacén de fotos.
- `.github/workflows/mantener-activa.yml` consulta la base de datos cada 3 días para que Supabase no la pause.
