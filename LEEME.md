# Datos de pluviómetros (rama automática)

Esta rama la rehace sola la tarea «Pluviómetros» (`.github/workflows/pluviometros.yml`) cada 30 minutos.
No tocar a mano.

- `estaciones.json` · `lluvia/AAAA-MM.json`: lluvia diaria medida por estaciones de Meteoclimatic
  (histórico inicial del 25-sep al 3-dic-2026 grabado por Victor, ver `LEEME-historico-Victor.md`).
- `estado.json`: lecturas del día en curso (para corregir la madrugada).
- `pluvio.json`: últimos 45 días, ya revisados, que lee la app.
- `diag.json`: resumen de la última pasada.
