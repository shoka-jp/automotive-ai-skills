---
title: Vigilancia semanal de llamadas a revisión
description: Cómo el repositorio lee automáticamente los avisos nuevos de llamadas a revisión del ministerio japonés (MLIT) y vuelve a comprobar las fuentes revisadas, y qué se comprueba antes de cambiar los datos.
lang: es
locale: es_ES
---
# Vigilancia semanal de llamadas a revisión

[English](./recall-watch.md) | [日本語](./recall-watch.ja.md) | **Español** | [README](../README.es.md)

> Esta página es una traducción de la [versión en inglés](./recall-watch.md). Si las dos difieren, prevalece la versión en inglés. El texto en español no ha sido revisado por un hablante nativo; las correcciones son bienvenidas. Los issues que abre la automatización, la salida de los comandos y los avisos originales del MLIT no están traducidos: están en inglés o en japonés.

> Esta vigilancia es una automatización de mantenimiento de este repositorio. No comprueba tu vehículo. Para saber si tu coche tiene una llamada a revisión pendiente, consulta al fabricante o la fuente oficial de tu país.

Cada lunes (09:17 JST), el [flujo de trabajo Recall watch](https://github.com/shoka-jp/automotive-ai-skills/actions/workflows/recall-watch.yml) hace la parte mecánica de mantener al día las referencias por modelo. Nunca edita las entradas, los perfiles ni los datos de la lista de comprobación. Abre issues de GitHub con la etiqueta `recall-watch` para que los revise un mantenedor.

## Qué hace

1. **Busca avisos nuevos del MLIT.** Lee la lista anual de avisos de llamadas a revisión y de medidas de mejora del MLIT y abre la página de cada aviso nuevo de los últimos 14 días.
2. **Lee la tabla de cada aviso.** De la lista en PDF adjunta a cada aviso extrae:
   - el número de aviso, la fecha de presentación, la pieza, los defectos comunicados, los accidentes y cómo se detectó el problema;
   - cada fila de vehículos de la lista: tipo, nombre, rango de números de chasis, periodo de producción, número de unidades y nota.

   Algunos PDF contienen más de una lista de vehículos, por ejemplo los vehículos ya reparados por un aviso anterior. Para cada lista suma las unidades de las filas y compara el resultado con el total que indica esa lista. Si no coinciden, se marca como un error de lectura. Algunas listas no indican el periodo de producción, por ejemplo la de los coches que recibieron la pieza en una reparación posterior; en ese caso los años se consideran desconocidos.

   La lista mensual de llamadas a revisión de pocas unidades tiene otro formato, así que solo se lee su texto.
3. **Compara con los perfiles revisados.** Cada código de la lista se compara con los perfiles de `data/vehicle-profiles.yaml`, incluido si el periodo de producción se solapa con los años del perfil. Si un perfil tiene varios intervalos de años para un código, basta con que se solape uno de ellos. El fabricante de la fila o, si no se puede leer, quien presenta el aviso debe coincidir con la marca del perfil, porque algunos códigos los usa más de un fabricante (Honda Fit GK3 y Subaru Impreza GK3). Los códigos revisados se buscan también en el texto de todo el PDF, así que un código se encuentra aunque su fila se haya leído mal. Cada número de aviso se compara con los `campaign_ids` de `data/known-issues/index.yaml`. Las medidas de mejora (改善対策) tienen numeración propia, así que sus números llevan 改- delante, como en el índice (改-711).
4. **Vuelve a comprobar las fuentes revisadas.** Lee todas las URL de origen de las entradas cuyas fuentes se han revisado y extrae sus datos: fechas, número de vehículos, número de defectos, números de aviso y códigos de tipo. Estos datos se comparan con `data/known-issues/source-facts.json`, de modo que un rediseño de la página no genera una alerta, pero sí un cambio en una fecha de producción o en una cifra. De las páginas de índice, como la página principal de llamadas a revisión de un fabricante, solo se comprueba que estén disponibles. También se enumeran las entradas verificadas por última vez hace más de un año.
5. **Abre las consultas de llamadas a revisión de los fabricantes.** La lista de comprobación envía al lector primero allí, así que una dirección de `_data/recall_lookups.yml` que ya no funciona se comunica como una fuente cambiada: la página no se encuentra o ya no habla de llamadas a revisión. Solo se abre la página; nunca se busca un coche. Un sitio que rechaza programas o que no funciona de momento solo aparece en el resumen de la ejecución. Una consulta marcada como fuera de servicio aparece en el issue si nadie la ha mirado en 30 días, porque un programa no puede ver que vuelve a funcionar.

## Issues que abre

| Situación | Resultado |
|---|---|
| Un aviso nuevo incluye un código de un perfil revisado, su periodo se solapa con los años del perfil y el número de aviso no está en el índice | Un issue por aviso, con las filas extraídas y una lista de comprobación para la revisión (hasta 10 por ejecución; los demás aparecen en el resumen semanal) |
| Un aviso de corrección menciona un número de aviso que ya está en el índice | Un issue por aviso |
| Un aviso nuevo incluye un código de un perfil revisado, pero solo para coches fabricados en otros años o en años desconocidos, y el número de aviso no está en el índice | El apartado «To decide» (por decidir), al principio del comentario del resumen semanal, con el perfil, el código, los años del aviso y los años del perfil. Un mantenedor decide si se amplía el perfil y marca la casilla |
| No se puede leer el PDF de un aviso nuevo | El apartado «Not read» (sin leer) del resumen semanal, con el motivo. Un mantenedor abre el PDF, busca nuestros coches y marca la casilla. Hasta entonces, las siguientes ejecuciones semanales vuelven a leer el aviso mientras no tenga más de 14 días |
| Las filas de un aviso nuevo no suman el total indicado, o se trata de la lista mensual de llamadas a revisión de pocas unidades, y su texto no contiene ningún código revisado | El apartado «Partly read» (leído en parte) del resumen semanal, a título informativo |
| Cualquier otro aviso nuevo | El mismo comentario del resumen semanal, de mayor a menor, para ayudar a elegir qué modelos añadir. Los avisos cuyo número ya está en el índice van al final, como ya cubiertos |
| Una fuente revisada ha cambiado o no se puede consultar, todavía no tiene datos guardados, una entrada está desactualizada, o la dirección de una consulta de llamadas a revisión no existe | Un comentario en el issue «Reviewed sources changed», con los datos añadidos o eliminados |

Los años de un perfil salen de las llamadas a revisión que ya tiene. Una llamada a revisión de coches más nuevos con el mismo código de modelo queda, en un primer momento, fuera de esos años, así que conviene leer el apartado «To decide» de cada resumen. Un aviso cuya casilla sigue vacía vuelve a aparecer allí, en una sola línea, en los resúmenes siguientes (diez líneas como máximo), hasta que se marca la casilla, el número de aviso está en el índice o un perfil cubre los años. Solo cuentan las casillas de los comentarios del flujo de trabajo o de personas con permiso de escritura. El informe que aparece en el resumen de la ejecución del flujo de trabajo tiene los mismos apartados, sin las líneas repetidas.

Los avisos ya comunicados se reconocen por un marcador oculto en el issue o en el comentario, así que las ejecuciones repetidas no los duplican. Si el resumen semanal no cabe en un solo comentario (por ejemplo, al mirar muchos meses atrás), se omiten avisos desde el final de la lista. Los avisos omitidos no llevan marcador, así que, si se vuelve a ejecutar el flujo de trabajo con la misma fecha `since`, aparecen los siguientes; el resumen de la ejecución incluye todos los avisos. En los pull requests que modifican la vigilancia, el flujo de trabajo ejecuta las mismas comprobaciones como simulación y no abre nada.

## Qué se comprueba antes de cambiar los datos

Las filas extraídas son pistas, no una fuente. Todo cambio en los datos se hace con un pull request, y quien lo prepara:

- abre el aviso del fabricante y compara códigos, fechas de producción, cifras y condiciones. Hay que prestar atención al alcance limitado a un equipamiento, a los rangos parciales de chasis, a los vehículos de otros fabricantes en el mismo aviso y a las correcciones posteriores;
- decide si cambia una entrada existente, si se amplían los años de un perfil o si hacen falta una entrada y un perfil nuevos, y añade pruebas de los límites;
- redacta la entrada bilingüe (inglés y japonés) a partir del texto oficial, regenera los datos de la lista de comprobación y ejecuta las pruebas.

Parte de este trabajo se hace con ayuda de IA, así que el pull request indica qué se comparó, cómo, y qué no se comprobó. En [calidad y límites](./quality.es.md) se explica qué significa esto al usar una referencia.

## Ejecutarla por tu cuenta

```bash
pip install -r scripts/requirements-recall-watch.txt
python scripts/recall_watch.py scan --since 2026-11-01   # writes recall-watch-out/scan.md and scan.json
python scripts/recall_watch.py sources                    # compares sources with the stored facts
python scripts/recall_watch.py publish --repo OWNER/REPO --dry-run
```

Después de volver a verificar una fuente que ha cambiado, actualiza los datos guardados con `python scripts/recall_watch.py sources --write` y actualiza `last_verified` en el índice. Ejecuta el mismo comando cuando añadas una entrada con fuentes revisadas, para que sus fuentes se comparen a partir de ese momento. Una fuente que no se puede leer durante `--write` conserva sus datos guardados. Si no puedes ejecutar el comando, el resumen de la ejecución del flujo de trabajo muestra los mismos datos de las fuentes nuevas y cambiadas en «Facts to store»; después de verificar las fuentes, cópialos en `data/known-issues/source-facts.json` con un pull request. Si la dirección de una consulta de llamadas a revisión no existe, lee de nuevo las páginas del fabricante, corrige `_data/recall_lookups.yml` con la nueva fecha en `checked` y ejecuta `python scripts/build_recall_lookups.py` y `python scripts/build_brief_data.py`. Si una consulta está fuera de servicio, indica la fecha en `suspended`; la lista de comprobación aconseja entonces llamar o preguntar en un concesionario. Para mirar más atrás, ejecuta el flujo de trabajo manualmente con una fecha `since` anterior y un `limit` más alto. Cada aviso tarda unos segundos porque las peticiones se espacian.

Las pruebas se ejecutan sin conexión con tablas reales del MLIT guardadas en `tests/fixtures/recall-watch/`: `python -m unittest discover -s tests -p "test_recall_watch.py"`.
