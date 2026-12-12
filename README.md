# Mapa Electoral

Atlas cívico de España: un mapa que va de comunidades autónomas a provincias y, en Cataluña, hasta cada comarca y los 947 municipios, y una sección del Congreso que muestra cómo votó cada diputado en cada ley y decreto de la XV legislatura, agrupados por principios.

## Qué hay

- **Mapa** (`site/index.html`): resultados electorales (municipales, Parlament, Congreso, europeas), gobierno municipal, historial de alcaldes, presupuestos e indicadores de Idescat.
- **Congreso**: hemiciclo con el voto de cada diputado, resultado por grupo y todo lo que incluía cada texto según el BOE, para ver cuándo una medida popular venía empaquetada con otras.

## Datos (todos oficiales y abiertos)

| Fuente | Qué | Script |
|---|---|---|
| Dades obertes de Catalunya (Socrata) | votos y participación por municipio y comarca, plenos, alcaldes, presupuestos | `scripts/fetch_socrata.py` |
| Idescat EMEX | indicadores por municipio, comarca y Cataluña | `scripts/fetch_emex.py` |
| Congreso de los Diputados | diputados, votaciones nominales, iniciativas | descargado a mano (el portal bloquea descargas automatizadas); copia en `raw/congreso/` |
| BOE datos abiertos | texto y estructura de leyes y reales decretos-ley | `scripts/fetch_boe_sumarios.py`, `scripts/parse_boe.py` |
| IGN vía es-atlas y geometries_cat_bcn_2024, Natural Earth vía world-atlas | geometrías | ver `scripts/` |

Construcción: `scripts/build_data.py` (Cataluña) y `scripts/build_congreso.py` + `scripts/build_congreso_site.py` (Congreso). La web es estática: sirve `site/` con cualquier servidor (`python3 -m http.server -d site`).
