# Posiciones de los grupos y prensa

La web muestra, en cada texto votado, qué votó cada grupo, por qué lo hizo según sus propias palabras y qué publicó la prensa. Los datos están en `site/data/leyes/posiciones.json`.

- El voto se calcula siempre a partir de `site/data/congreso.json`. No se escribe a mano ni se copia de la prensa.
- Las citas y los artículos los elige una persona, y un script los comprueba antes de publicarlos.

## Añadir una ley nueva

1. Actualiza `site/data/congreso.json` y ejecuta:

   ```
   python3 scripts/posiciones_pendientes.py
   ```

   Recalcula los votos y crea una ficha vacía por cada ley nueva en `raw/posiciones/pendiente.json`. Para trabajar en una ley antigua, añade su clave al comando. Con `--todas` se crean fichas de todas las que siguen sin citas ni artículos.

2. Busca las fuentes y lee la página original. Este comando muestra los párrafos con comillas:

   ```
   python3 scripts/posiciones_fetch.py URL
   ```

3. Rellena la ficha. El voto ya viene puesto y se vuelve a calcular al publicar.

   ```json
   {"grupo": "PNV", "voto": "S",
    "resumen": "Votó a favor porque los precios seguían altos.",
    "citas": [{"texto": "los precios siguen siendo muy altos",
               "autor": "Idoia Sagastizabal", "cargo": "Diputada del PNV", "url": "https://..."}]}
   ```

   En `prensa` basta con `{"url": "https://..."}`: el titular y la fecha se leen de la página. Lo mismo ocurre con la fecha de las citas. Si el medio no está en la lista `MEDIOS` de `posiciones_comprobar.py`, indica su nombre en `fuente` (citas) o `medio` (prensa).

4. Comprueba y publica:

   ```
   python3 scripts/posiciones_fusionar.py
   python3 scripts/posiciones_fusionar.py --publicar
   ```

   Solo se publican las fichas sin errores. Las demás se quedan en pendientes con el motivo.

5. De vez en cuando, vuelve a abrir lo publicado, porque las páginas cambian:

   ```
   python3 scripts/posiciones_fusionar.py --muestra 15
   python3 scripts/posiciones_fusionar.py --publicadas --parte 1/4
   ```

`raw/` no se guarda en git: las fichas pendientes existen solo en tu ordenador.

## Reglas para las citas

- El texto es literal y aparece entre comillas en la página enlazada. No se corrige, no se resume y no se unen dos frases. El mínimo son tres palabras.
- Habla de esa ley o de esa votación, no del tema en general.
- La dice un miembro del partido o su cuenta oficial, y se pone el nombre de quien habla.
- En el Grupo Mixto y en Sumar, el `cargo` indica el partido de la persona. Una cita de Podemos no representa al BNG ni a UPN. Si quien habla votó distinto a la mayoría de su grupo, el script lo detecta y la web lo indica. Si cambió de grupo, su cita va en el grupo al que pertenece en `congreso.json`.
- El `resumen` es una frase sencilla con el motivo que dio el grupo. Sin cita no hay resumen. No se deducen motivos por la ideología.
- Si hay que traducir, usa `"traducida": true` y pon el texto literal en `"original"`.
- Si el medio escribe mal un apellido, pon esa grafía en `"autor_en_fuente"` y el nombre correcto en `"autor"`.
- Se busca con el mismo interés la razón de todos los grupos, y las citas tienen una longitud parecida.
- Si no se encuentra una cita, se deja vacío. La web lo dice.

El script comprueba el texto, las comillas y que el nombre esté cerca. Que la cita trate de esa ley y no esté sacada de contexto lo tiene que revisar una persona.

## Reglas para la prensa

- Solo titular, medio, fecha y enlace. No se copia el artículo.
- De dos a cuatro artículos por ley, de medios con líneas editoriales distintas, abiertos y leídos.
- Se descartan los titulares que contradicen el voto real.
- No se usan medios que prohíben el acceso automático, ni se intenta saltar muros de pago o protecciones. El Portal del Congreso también bloquea las descargas. `posiciones_fetch.py` respeta `robots.txt`.

## Qué se votaba

`votacion.objeto` se deduce del trámite y decide cómo se presenta el voto:

| Trámite | `objeto` | Qué significa «sí» |
| --- | --- | --- |
| Dictamen de comisión | `ley` | A favor de la ley |
| Convalidación | `decreto` | A favor de mantener el decreto |
| Toma en consideración | `debate` | A favor de empezar a debatirla, no de aprobarla |
| Enmienda a la totalidad | `enmienda` | A favor de la enmienda, es decir, **contra** el texto presentado |
| Cualquier otro | `otro` | Se muestra «Votaron sí» o «Votaron no», sin interpretar |

`voto` es el mayoritario del grupo (`S`, `N`, `A`) y queda en `null` si hubo empate o nadie votó. `recuento` guarda cuántos diputados votaron cada cosa.

## Cambio de legislatura

Los scripts no tienen escritos los grupos: los leen de `congreso.json`. Al cambiar ese archivo, las leyes que ya no estén en él se conservan como estaban. Si cambia la votación clave de una ley, sus citas vuelven a pendientes para revisarlas.
