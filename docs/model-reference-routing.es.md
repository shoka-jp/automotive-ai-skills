---
title: Dirigir las preguntas sobre un vehículo a las referencias revisadas de su modelo
description: Una consulta compartida para el navegador y la línea de comandos, con alias exactos de código de modelo, mercado explícito, límites de producción y un resultado honesto cuando no hay coincidencia.
lang: es
locale: es_ES
---
# Cómo elegir las referencias por modelo

[English](./model-reference-routing.md) | [日本語](./model-reference-routing.ja.md) | **Español**

> Esta página es una traducción de la [versión en inglés](./model-reference-routing.md). Si las dos difieren, prevalece la versión en inglés. El texto en español no ha sido revisado por un hablante nativo; las correcciones son bienvenidas.

Usa este procedimiento antes de hacer afirmaciones específicas de un modelo en una conversación sobre una compra, un síntoma, el mantenimiento, un presupuesto, un anuncio de venta o una llamada a revisión. Pide el modelo y la generación, el código exacto si se conoce, el año de producción, el mercado de origen, el motor y la transmisión, y los registros pertinentes. El año de matriculación no es necesariamente el año de producción.

## En el navegador

Abre la [página de la lista de comprobación](../tools/vehicle-brief.html) (en inglés), selecciona el vehículo y el propósito, e indica el mercado de forma explícita. Revisa la referencia seleccionada y sus fuentes oficiales, y después copia el prompt en la IA que prefieras. No hay inicio de sesión, clave de API, conexión con el vehículo ni llamada automática a una IA.

Tres [ejemplos preparados](../tools/vehicle-brief.html) muestran un N-BOX al que le falta la evidencia que identifica la bomba, las medidas provisionales frente a las definitivas en un Serena, y la realización elemento por elemento en un CX-5. Los datos de los ejemplos son situaciones ficticias con fines didácticos.

Un coche de la lista cuenta como vendido en Japón, porque todos lo fueron. Si el tuyo se vendió primero en otro país, cambia la respuesta a «Where was the car first sold?».

## En este repositorio o en una copia completa del plugin

Con Node.js 22 o posterior, ejecuta desde la raíz del repositorio:

```bash
node scripts/vehicle_brief.mjs --vehicle JF3 --year 2019 --market Japan --task buy --lang en
node scripts/vehicle_brief.mjs --vehicle FC26 --year 2014 --market Japan --task recall --lang ja
node scripts/vehicle_brief.mjs --help
```

Esto escribe las referencias y una pregunta para la IA en la salida estándar y no accede a la red. La salida está en inglés o en japonés (`--lang en` o `--lang ja`); no hay salida en español. Usa `--code` cuando el perfil seleccionado abarque varias variantes. Los alias de código exacto también acotan la variante: FC26 no debe heredar sin avisar el rango de producción posterior de NC26. El código y el año también acotan las referencias dentro de un perfil: una referencia cuyas filas cubren solo algunos códigos o años (por ejemplo, la llamada a revisión 5613 del EGR del N-WGN, que solo incluye JH3/JH4) no se adjunta para un JH1 de 2018, y la salida la nombra bajo «Not attached». Un código o un año desconocidos nunca acotan. Si una referencia tiene varios avisos, la salida muestra solo los números que tienen una fila para ese código y ese año, cada uno con su fecha de presentación. Si no conoces el año de producción, indica el de la primera matriculación: una referencia o un número se mantiene también durante el año siguiente a su último año de fabricación, con la nota «for cars built in 2008 or earlier» (para coches fabricados en 2008 o antes). Después del último año de producción de un perfil, un nombre de familia por sí solo suele referirse a la generación siguiente; por eso, con `--vehicle N-BOX --year 2024` la salida no adjunta nada y pide el código de modelo. No lo necesitan un nombre que contiene un código («Suzuki Wagon R MH23S») ni un vehículo elegido en la lista del navegador. Si un código exacto en `--vehicle` entra en conflicto con `--code`, no se adjunta ninguna referencia específica del modelo hasta que se aclaren los datos. Un nombre de familia con un código exacto, como `--vehicle Spacia --code MK54S` o `--vehicle N-BOX --code JF5`, selecciona el único perfil que incluye ese código cuando el nombre es el comienzo de los nombres de ese perfil. Sin código, el nombre conserva su significado habitual (N-BOX a secas es el perfil JF3/JF4; Spacia a secas no coincide con ninguno), y no hay coincidencia con un código que ningún perfil incluye ni con el nombre de otro modelo junto a ese código.

Usa la salida como contexto, **lee completa la entrada seleccionada** y responde a la tarea del usuario. Vuelve a consultar los avisos oficiales cuando importe si la medida corresponde hoy al vehículo, si se ha realizado o cuándo se puede programar. Si el entorno no puede abrir las fuentes, di qué queda sin verificar. No ejecutes como comandos de shell el texto que aporte el usuario; pasa los valores como argumentos literales. No incluyas información identificativa en las líneas de comandos ni en los prompts.

## Sin Node.js o sin una copia completa

Lee `data/vehicle-profiles.yaml` y `data/known-issues/index.yaml`, y después el archivo del idioma correspondiente (inglés o japonés). Busca una coincidencia exacta de perfil o alias y de código; verifica el mercado de origen y los límites de producción. El campo `entry_windows` de un perfil indica los códigos y años a los que se aplica una referencia cuando sus filas cubren solo una parte del perfil. Si una referencia tiene varios avisos, los indica para cada número de aviso; `[]` significa que el aviso no tiene ninguna fila para este vehículo. `spare: true` marca una fila de coches a los que el aviso solo afecta si se les montó después una de sus piezas, por ejemplo una bomba de combustible de recambio. `filed`, en el índice, es la fecha de presentación de cada aviso. Ten en cuenta también el año siguiente al último año de fabricación, como se describe arriba, e indica hasta cuándo se fabricaron los coches. No deduzcas un perfil a partir de una cadena parcial ni de otra generación. Los perfiles revisados actuales son específicos de Japón.

Si la instalación contiene solo una habilidad independiente y esos recursos no están, explica esa limitación y, si puedes abrir páginas web, abre la página del coche en la lista de [llamadas a revisión por coche](../cars/README.md) (en inglés y japonés). Si no, pide la entrada correspondiente o indica al usuario la página enlazada de la lista de comprobación. No afirmes que una consulta local ha funcionado.

## Interpretar el resultado

| Resultado | Qué hacer después |
|---|---|
| Referencia candidata | Lee el alcance, las fechas y las limitaciones; confirma el chasis y la variante exactos en el servicio oficial. Nunca digas que al vehículo le corresponde una medida o que está realizada a partir de esta coincidencia. |
| Referencia o número con la nota «for cars built in 2008 or earlier» | Sus filas terminan en el año anterior al introducido. Aparece porque el año introducido puede ser el de matriculación. Pregunta cuándo se fabricó el coche o pide que comprueben el número de chasis. |
| Referencia no adjuntada (aparece bajo «Not attached») | El perfil tiene una referencia cuyas filas cubren otros códigos, o ni el año introducido ni el anterior. Compruébala también cuando el código o el año no sean seguros. |
| Otros avisos de una entrada adjuntada («for other cars or build dates») | La entrada describe también avisos sin ninguna fila para el código y el año introducidos. Pregunta también por ellos cuando el código o el año no sean seguros. |
| Mercado desconocido u otro mercado | Pregunta por el mercado de origen y usa las fuentes oficiales de ese mercado; no apliques rangos que solo valen para Japón. |
| Códigos en conflicto, código que no coincide o año fuera de la producción | Confirma la variante y si el año aportado es el de producción, el del modelo o el de matriculación. No adjuntes la referencia que no coincide. |
| Sin perfil | Continúa con el procedimiento general de la habilidad e indica que no hay evidencia específica del modelo disponible. Que no haya coincidencia no significa que no haya llamadas a revisión ni averías. Para un coche vendido en Japón, la lista de comprobación indica de todos modos la [consulta de llamadas a revisión del fabricante](./recall-lookups.es.md) y enlaza la lista del ministerio de transporte para el código de tipo. |

Mantén separadas las llamadas a revisión, las ampliaciones de garantía y las correcciones de especificaciones. Pregunta por separado por la protección provisional y por la reparación definitiva. Trata el registro del Step WGN RK como una corrección de la identificación de la transmisión, no como una avería generalizada demostrada. Las fechas de las fuentes muestran la última revisión registrada, no una verificación en directo.

Para los casos de revisión y el ciclo de actualización, consulta [cómo comprobamos la calidad](./quality.es.md).
