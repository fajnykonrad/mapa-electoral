# Resultados por municipio para toda España (en curso)

- `es-municipalities.topo.json`: contornos de los 8.213 municipios, de es-atlas 0.6.0 (licencia MIT, ver `es-atlas-LICENSE.txt`). Los ids son códigos INE de 5 dígitos, sin dígito de control.

## Pendiente

Los ficheros de resultados `el_<ID>.json` (M20231, M20191, G20231, G20192, E20241) aún no existen. Se generan con `build_results.py` a partir de los zip del Ministerio del Interior (infoelectoral), que bloquea las descargas automáticas y estaba saturado el 12-12-2026.

El conversor `build_results.py` está en el PC de Konrad, en `G:\Projects\MapaEleccions\spain-results\`, y todavía no está en este repositorio.

Zips que hay que descargar con el navegador a `spain-results\raw`, desde https://infoelectoral.interior.gob.es/estaticos/docxl/apliextr/ :
04202305_MUNI.zip, 04201905_MUNI.zip, 02202307_MUNI.zip, 02202307_TOTA.zip, 02201911_MUNI.zip, 02201911_TOTA.zip, 07202406_MUNI.zip, 07202406_TOTA.zip

Formato de salida: el que espera el mapa, `{"id","name","date","parties":{sigla:[nombre,color]},"r":{"m"+INE6|"p"+prov|"ca"+ccaa|"es":[[censo,votantes,validos,blancos,nulos],[[sigla,votos,escaños],...]]}}`.
