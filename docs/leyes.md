# Explicaciones sencillas de las leyes

Cada texto votado en el Congreso (`site/data/congreso.json`) puede tener una explicación en `site/data/leyes/explicadas.json`, con la misma clave `k`. Si no la tiene, `LeyClara.html(k)` devuelve `''` y la página de la ley se ve sin ese bloque.

## Añadir leyes nuevas

Todo se ejecuta desde la raíz del proyecto, después de actualizar `congreso.json` y `raw/congreso/iniciativas.json`.

1. `python3 scripts/leyes_fetch_sumarios.py`: actualiza el índice del BOE desde el último día guardado hasta hoy.
2. `python3 scripts/leyes_nuevas.py pendientes`: busca los textos sin explicación, baja su texto del BOE y crea una plantilla vacía en `scripts/leyes_pendientes.json`. Se puede repetir: no borra lo que ya esté escrito.
3. Lee el texto en `raw/leyes/txt/` (la ruta está en `_info`) y rellena la plantilla. Al acabar, pon `"terminada": true`.
4. `python3 scripts/leyes_nuevas.py validar`: comprueba las terminadas y las publicadas.
5. `python3 scripts/leyes_nuevas.py fusionar`: publica solo las terminadas sin errores y las quita de pendientes.
6. `python3 scripts/leyes_nuevas.py estados`: compara `estado` con el resultado oficial de cada iniciativa y lista las dudosas. Es orientativo: empareja por título, así que hay que mirarlas a mano. No revisa los decretos-ley.

Los decretos-ley y las leyes ya numeradas se buscan solos en el índice. Una proposición que acaba en ley suele cambiar de título: en ese caso indica el BOE con `pendientes clave=BOE-A-AAAA-N`.

Repasa también las explicaciones ya publicadas cuando cambie su situación: una propuesta se aprueba, un decreto se deroga o acaba la legislatura.

## Campos

| Campo | Contenido |
| --- | --- |
| `titulo` | Título corto y cotidiano |
| `resumen` | Una o dos frases |
| `cambia` | De 2 a 5 cambios concretos |
| `afecta` | A quién afecta |
| `estado` | Qué significa hoy en la práctica |
| `glosario` | Pares `[término, definición]`; puede ir vacío |
| `ejemplo` | Opcional, y claramente hipotético |
| `fuentes` | Direcciones consultadas de verdad |
| `base` | `texto` si se ha leído el texto oficial; `titulo` si solo se conoce el título |

## Reglas de contenido

- Español que entienda alguien de 14 años: frases cortas y ningún término legal sin explicar.
- Neutralidad: ni elogios ni críticas, y sin adjetivos sobre los partidos.
- Se escribe desde la fuente, no de memoria. No se inventan cifras, fechas ni efectos.
- Con `base: "titulo"` solo se afirma lo que dice el título. Se puede añadir qué dice la ley actual, citando el BOE.
- La web del Congreso bloquea las descargas automáticas: no se intenta esquivar.

## Cómo escribir el estado

- **Toma en consideración aprobada:** no es una ley; solo se acepta empezar a debatirla.
- **Rechazada:** no salió adelante y no cambió ninguna ley.
- **Enmienda de devolución rechazada:** el proyecto sigue su camino. La «avocación» que se vota después es un trámite, no una devolución.
- **Decreto-ley validado:** está en vigor, aunque caduque el proyecto de ley que salió de él.
- **Decreto-ley no validado:** queda derogado. Empieza por «Ya no está en vigor».
- **Fin de la legislatura:** lo que seguía en trámite caduca. Las iniciativas populares pueden pasar al Congreso siguiente.
