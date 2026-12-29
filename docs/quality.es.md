---
title: Cómo mejora Automotive AI Skills con evidencias
description: Qué se comprueba en las listas de comprobación, qué queda sin medir y cómo las solicitudes de modelos y los hallazgos documentados mejoran la base de conocimiento.
lang: es
locale: es_ES
---
# Cómo comprobamos la calidad

[English](./quality.md) | [日本語](./quality.ja.md) | **Español**

> Esta página es una traducción de la [versión en inglés](./quality.md). Si las dos difieren, prevalece la versión en inglés. El texto en español no ha sido revisado por un hablante nativo; las correcciones son bienvenidas.

La [página de la lista de comprobación](../tools/vehicle-brief.html) (en inglés) reúne preguntas y referencias. No ejecuta un modelo de IA, no diagnostica un coche y no consulta ninguna base de datos oficial de llamadas a revisión. Nuestro objetivo es que la siguiente conversación sea más concreta y más fácil de verificar.

## Qué se comprueba automáticamente

- Los alias exactos del vehículo, las diferencias de código de modelo, los límites de años de producción y el mercado de origen. Una coincidencia es siempre una **referencia candidata**, nunca una prueba de que al vehículo le corresponda ni de que la intervención se haya realizado.
- La distinción entre llamada a revisión, medida de mejora (改善対策), campaña de servicio, extensión de garantía y corrección o cambio de especificación; las fuentes con fecha de más de 180 días reciben un aviso de nueva comprobación. Una fecha reciente tampoco sustituye a la consulta oficial actual.
- La salida del navegador y de la línea de comandos, los flujos de trabajo bilingües (inglés y japonés) y los enlaces predefinidos, que excluyen las notas personales, el historial, el año y el código de modelo.
- Una primera visita desde un teléfono: al elegir un coche de la lista aparecen sus llamadas a revisión sin más preguntas, un nombre escrito libremente lleva al coche de la lista, el botón de la página de un coche abre la lista de comprobación terminada, y cada mensaje se ve en la pantalla sin tapar ningún botón.
- Una línea por referencia, con su consejo siempre a la vista: la línea abre ahí mismo lo que hay que comprobar, con el dedo o con el teclado, y «Close» o el botón «atrás» del navegador vuelve a la línea. Un enlace desde otra página abre su ficha, y las listas copiadas, guardadas e impresas llevan el texto completo, esté abierto lo que esté.
- La longitud de la pregunta para la IA: para cada coche, código y año de la lista, la que se copia tiene como máximo 12&nbsp;000 caracteres en inglés y 8000 en japonés. Los números, las fechas de presentación, los enlaces, las reglas y el primer punto de cada referencia están siempre en ella; en «Explain a symptom», en lugar de los puntos figuran las señales.
- Preguntas específicas para cada uno de los seis objetivos, también para vehículos sin referencias de modelo. La lista de comprobación para copiar o imprimir no requiere ningún servicio de IA. Sus referencias empiezan con una línea por cada llamada a revisión u otro aviso por el que preguntar, con los números que pueden corresponder al código y al año introducidos y su fecha de presentación; después vienen los puntos que comprobar, la fecha de revisión de las fuentes, un enlace a la entrada completa y las fuentes oficiales. El prompt para la IA incluye además el alcance y el problema.
- El objetivo «Explain a symptom» (explicar un síntoma), pensado para quien ya tiene el coche. Sus textos empiezan por cuándo no conducir, con las palabras de la [tarjeta de síntomas](../tools/symptom-card.html) (en inglés y japonés). Después vienen las señales que pueden acompañar a una llamada a revisión de ese coche, según el código y el año introducidos: qué hacer ahora, de qué aviso se trata, que una señal no es una prueba y que la falta de señales no descarta nada. Llevan los datos y las palabras de la página del coche. Ninguna frase se dirige a un comprador, y cada aviso ocupa una línea con su enlace, en lugar de sus puntos y su texto.
- En todo coche vendido en Japón, la [consulta de llamadas a revisión de su fabricante](./recall-lookups.es.md) figura en primer lugar, con el significado de su respuesta. Cada perfil de vehículo debe tener una. Su dirección y sus textos salen de un único archivo de datos, cuyos valores se leyeron en las páginas de los fabricantes.
- Una página para cada coche revisado, en inglés y japonés, hecha con los mismos datos que la lista de comprobación. Las comprobaciones comparan con esa lista sus avisos, fechas, códigos, años de fabricación, enlaces oficiales y la consulta de llamadas a revisión del fabricante, siguen su botón hasta una lista de comprobación con las mismas referencias y verifican que las listas y las entradas llevan a ella.
- Los testigos y otras señales que aparecen en esas páginas, con lo que hay que hacer ahora. Cada testigo, palabra o paso, como «apagar el motor», debe estar en la entrada en los dos idiomas, y no puede faltar ningún testigo que la entrada nombre. La comprobación compara palabras, no significados.
- El funcionamiento en un navegador real en inglés y japonés: ejemplos, portapapeles y alternativa de copia manual, descargas separadas de la lista de comprobación y del prompt para la IA, cambios en los campos, exclusiones de fuentes, borrado, recarga de la página, un script que no llega, impresión, contraste y desbordamiento en pantallas de teléfono, también con la página al 200&nbsp;%.
- Un paquete de datos generado que debe coincidir con los archivos fuente revisados, además de las comprobaciones existentes del repositorio, de los metadatos del sitio y de los enlaces. La fecha de presentación de cada número de aviso debe figurar en los textos inglés y japonés de la entrada y no puede contradecir los datos guardados de sus fuentes. Cada llamada a revisión y cada medida de mejora revisada debe decir en ambos idiomas cómo distinguir una reparación hecha de una pendiente: en la consulta del fabricante, por la marca que el fabricante usó hasta marzo de 2026 y, en las llamadas a revisión más antiguas, por la pegatina con su número.
- Las [explicaciones de los códigos de avería](../tools/trouble-codes.html) (en inglés y japonés): cada código está en un solo grupo, ningún grupo contiene un código cuyo significado cambie según el fabricante, los dos idiomas tienen todas las partes, ningún texto da un precio ni dice que se puede seguir conduciendo sin riesgo, y lo que puede ir unido a un peligro dice primero que hay que parar y llamar. Lo que las comprobaciones no ven es si una explicación es correcta: las escribió una IA, las revisó otra y ningún mecánico lo ha hecho.
- Cada semana, una [vigilancia de llamadas a revisión](./recall-watch.es.md) lee los nuevos avisos del MLIT (el ministerio de transporte de Japón) y vuelve a leer las fuentes revisadas. Abre un issue cuando un aviso incluye un código de modelo revisado con años de producción que el perfil cubre, o cuando cambian las fechas o las cifras de una fuente. Un código revisado con otros años de producción aparece al principio de un resumen semanal para que alguien decida. No modifica los datos; cada indicio se compara con el aviso oficial antes de cambiar una entrada.

Puedes ejecutar las mismas comprobaciones en local con Python + PyYAML y Node.js 22 o posterior:

```bash
python scripts/build_brief_data.py --check
python scripts/validate_repo.py
npm test
```

Las comprobaciones de navegador usan una compilación real de Jekyll en [CI](https://github.com/shoka-jp/automotive-ai-skills/actions/workflows/ci.yml). Las capturas de pantalla se adjuntan a cada ejecución. La página de la lista de comprobación no tiene dependencias y no requiere Node.js ni Python en el navegador de quien la visita.

## Qué no demuestran estas comprobaciones

Superar las pruebas de software **no es precisión diagnóstica**, ni una puntuación de evaluación de IA, ni una validación de seguridad. La IA que se use después, su versión y las evidencias del vehículo del usuario varían. Los [casos de revisión de respuestas](../evals/answer-cases.yaml) (en inglés) especifican preguntas, distinciones obligatorias y afirmaciones inaceptables para revisar respuestas reales de una IA. Son escenarios redactados para la revisión, no reparaciones reales confirmadas; no se afirma ningún porcentaje de acierto de ningún modelo.

Qué habilidad abre una aplicación de IA se prueba a mano, porque hacen falta los propios modelos. En diciembre de 2026, dos modelos de Claude, Sonnet y Haiku, vieron solo los nombres y las descripciones de las 20 habilidades y eligieron una, o ninguna, para [60 mensajes cortos](../evals/skill-choice.yaml) en japonés, inglés y español, cuatro veces cada modelo. De 480 elecciones, 474 fueron adecuadas; con solo el título de cada habilidad, las 240. Así que aquí bastó el nombre, y **esta prueba no distingue una buena descripción de una mala**. Sí muestra cuándo una habilidad nueva quita mensajes a otra. No es un porcentaje de acierto: una IA escribió los mensajes y las soluciones, muchos difíciles a propósito, y cada modelo decidió sobre los 60 a la vez, fuera de una aplicación. No dice nada de las respuestas que siguen, de otras IA ni de una aplicación con muchas otras habilidades.

La biblioteca completa tiene 75 entradas. Las listas de comprobación usan inicialmente **66 entradas con fuentes revisadas a través de 36 perfiles de vehículos del mercado japonés**. Las entradas antiguas de la comunidad siguen disponibles en la [base de datos completa](../data/known-issues/) (en inglés y japonés), pero no se insertan automáticamente hasta que se revisen sus fuentes y su alcance. Los demás vehículos pueden usar los flujos de trabajo generales sin referencias específicas del modelo.

## Quién comprueba las referencias

Cada entrada con fuentes revisadas se compara, antes de publicarse, con los avisos oficiales que enlaza: códigos, fechas de producción, cifras y condiciones. Gran parte de este trabajo, también en las entradas recientes y en su comprobación, se hace con ayuda de IA por encargo del mantenedor, que es responsable de lo que se publica. «Con fuentes revisadas» no significa que un mecánico o el fabricante hayan confirmado la entrada.

Puede haber errores. Cada entrada enlaza sus fuentes e indica la fecha en que se comprobaron. Abre el aviso oficial antes de confiar en un código, una fecha o una cifra, y [avisa si algo no coincide](https://github.com/shoka-jp/automotive-ai-skills/issues/new?template=inaccuracy-report.yml) (el formulario está en inglés y japonés; puedes escribir en español).

## Cómo un hallazgo se convierte en una mejora

1. Envía una [solicitud de vehículo](https://github.com/shoka-jp/automotive-ai-skills/issues/new?template=vehicle-request.yml) o un [hallazgo documentado](https://github.com/shoka-jp/automotive-ai-skills/issues/new?template=verified-finding.yml) (los formularios están en inglés y japonés; puedes escribir en español). Elimina los datos identificativos y separa observación, diagnóstico, reparación y resultado.
2. Un mantenedor verifica las fuentes públicas, el mercado de origen, la variante exacta y las fechas. Un informe sigue sin verificar hasta que se revisa; un solo caso no establece una tasa de fallos.
3. Se actualizan las entradas en los dos idiomas (inglés y japonés) y el índice estructurado. Solo se añade un perfil en `data/vehicle-profiles.yaml` cuando las evidencias lo respaldan. Las tablas de entradas y las cifras de esta página, la única que las cita, no se escriben a mano: `python scripts/build_brief_data.py` las genera en todos los idiomas.
4. Se añade un caso de regresión para el error o el límite. Se regenera con `python scripts/build_brief_data.py` y se revisa la lista de comprobación resultante.
5. Se fusiona tras las comprobaciones y se documenta el cambio. Las fuentes desactualizadas se vuelven a comprobar antes de ampliar la cobertura.

Los datos permanecen en la página del usuario mientras se redacta. No se envían a este proyecto ni se guardan en el almacenamiento del navegador. De una lista terminada, solo el vehículo, el objetivo, el país, el código y el año siguen en la pestaña abierta, para que la lista vuelva a aparecer al recargar la página. Compartir un issue o pegar una pregunta en una IA es una acción aparte del usuario y puede poner su contenido a disposición de ese servicio.

## Qué construir a continuación

- Más perfiles de modelos con fuentes revisadas, priorizados según solicitudes concretas y evidencias disponibles.
- Más límites entre variantes y más casos de revisión de respuestas para los errores encontrados en el uso.
- Evaluaciones medidas de las respuestas de la IA, publicando juntos el modelo y su versión, los prompts, la rúbrica y los fallos antes de afirmar ninguna mejora.

Si esto te ayuda a preparar una visita para ver un coche o una conversación con el taller, [marca el proyecto con una estrella](https://github.com/shoka-jp/automotive-ai-skills) para volver a encontrarlo. La estrella guarda el proyecto; si quieres notificaciones, usa por separado los controles de Watch de GitHub. [GitHub explica las estrellas aquí](https://docs.github.com/en/get-started/exploring-projects-on-github/saving-repositories-with-stars) (en inglés).
