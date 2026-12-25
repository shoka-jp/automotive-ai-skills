# Used Car Listing Assistant (Asistente de Anuncios de Coches Usados)

[English](./README.md) | [日本語](./README.ja.md) | **Español**

Prepara el anuncio de un vehículo usado a partir de datos documentados, con el estado declarado de forma visible y un desglose de precio claro.

## Descripción

Esta habilidad ayuda a los vendedores una vez reunida la información del vehículo. Elabora un registro de evidencias antes de redactar el título, la descripción y las preguntas frecuentes para compradores; mantén a la vista del vendedor las afirmaciones sin respaldo y los documentos que faltan. Complementa la inspección que hace el comprador y no sustituye una tasación, una inspección del estado ni la revisión de las normas locales de publicidad.

**Destinatarios:** vendedores profesionales independientes, personal de ventas y propietarios particulares que preparan un anuncio veraz de un vehículo.

## Capacidades

- Organizar las especificaciones, el equipamiento, los registros de servicio, los defectos conocidos, el historial de inspecciones y las condiciones de garantía.
- Separar las declaraciones del vendedor, los datos respaldados por documentos, las observaciones y las afirmaciones sin resolver.
- Redactar anuncios legibles y respuestas a compradores sin inventar la condición de «sin accidentes», el número de propietarios ni el historial de servicio.
- Preparar una lista de fotografías que muestre tanto las características como los daños conocidos.
- Comprobar los cálculos del precio, los cargos obligatorios, los elementos opcionales y las condiciones asociadas al total indicado.
- Elaborar una lista de comprobación previa a la publicación con las afirmaciones sin resolver y la revisión humana necesaria.
- Distinguir una fotografía del cuentakilómetros de un historial de kilometraje verificado, y un subtotal de importes conocidos de un total a pagar confirmado.
- Revisar todas las secciones afectadas del anuncio cuando nuevos registros o defectos comunicados cambien las evidencias, conservando la fuente y la fecha.
- Para quien vende su coche a un concesionario: repasar [qué preguntar antes de decir que sí](../../docs/before-you-sign.md#selling-to-a-dealer) (en inglés y japonés), también por teléfono o por internet, y qué conviene tener por escrito.

## Prompts de ejemplo

```text
Toyota Prius 2019 1.8 híbrido, 82 000 km, Japón. Tengo facturas de
servicio, dos llaves y un arañazo en el parachoques fotografiado, pero
ninguna evaluación del historial de reparaciones estructurales. Redacta
un anuncio sin afirmar «sin accidentes».
```

```text
Mazda MX-5 2017 2.0 gasolina manual, 65 000 km, Reino Unido. Los registros
de servicio solo cubren el periodo en que ha sido mío. Escribe una
descripción honesta y una lista de fotografías; no conviertas estos
registros parciales en «historial de servicio completo».
```

```text
Nissan Leaf 2020 40 kWh, 52 000 km, Japón. El cuadro de instrumentos
muestra una autonomía estimada, pero no tengo ninguna prueba del estado
de la batería. Redacta unas preguntas frecuentes para compradores que
separen esa indicación de la capacidad medida de la batería y de una
autonomía garantizada.
```

```text
Honda N-BOX de 2018, 660 cc, gasolina, 60 000 km, Japón. El precio del vehículo
es de ¥900 000 y los cargos obligatorios indicados suman ¥80 000,
impuestos aplicables incluidos. Una garantía opcional cuesta ¥30 000.
Haz una tabla de precios, señala las condiciones de matriculación y
entrega que faltan y verifica las directrices de publicidad vigentes.
```

## Flujo de trabajo recomendado

Para comprobaciones específicas de un modelo, sigue la [guía de selección de referencias](../../docs/model-reference-routing.es.md) usando la variante, el año de producción y el mercado de origen. La [página de la lista de comprobación](../../tools/vehicle-brief.html) puede preparar el prompt. Una coincidencia en las referencias no establece una avería, la inclusión en una campaña ni que esta se haya completado.

**Instalación independiente:** si faltan la guía de selección o los archivos de datos del repositorio y puedes abrir páginas web, lee la página del coche en la lista de [llamadas a revisión por coche](https://shoka-jp.github.io/automotive-ai-skills/cars/) (en inglés y japonés) y las referencias completas que enlaza. La [guía de selección en línea](https://shoka-jp.github.io/automotive-ai-skills/docs/model-reference-routing.es.html) explica cómo compararlas. Para un coche vendido en Japón que no esté en la lista, las [consultas de llamadas a revisión de los fabricantes](https://shoka-jp.github.io/automotive-ai-skills/docs/recall-lookups.es.html) llevan a la página oficial donde el usuario introduce el número de chasis. La [página de la lista de comprobación](https://shoka-jp.github.io/automotive-ai-skills/tools/vehicle-brief.html) solo funciona en un navegador, así que indícasela al usuario. Pide la variante exacta, el año de producción y el mercado de origen; revisa la referencia completa y las fuentes oficiales vigentes. Si no se puede acceder a los recursos o ningún perfil coincide, indica que no hay evidencia específica del modelo y continúa solo con orientación general; si el coche se vendió en Japón, da al usuario los enlaces a las llamadas a revisión por coche y a las consultas de los fabricantes para que los abra. Una coincidencia no es un diagnóstico, ni la inclusión en una llamada a revisión, ni una prueba de que se haya completado.

1. **Reúne los datos y el mercado.** Anota el año o la primera matriculación (registro), la marca, el modelo, el tren motriz, la versión (nivel de acabado), el kilometraje y sus unidades, la ubicación, el tipo de vendedor, el equipamiento, los registros, los defectos y las condiciones del precio. Aplica los requisitos de publicación vigentes de la plataforma correspondiente.
2. **Elabora un registro de evidencias.** Devuelve: afirmación; fuente y fecha; confirmada, declarada por el vendedor o desconocida; y redacción permitida. Trata «no se aportó evidencia» como desconocido. No deduzcas el historial de accidentes solo a partir de una fotografía de buen aspecto o de una calificación de subasta.
3. **Resuelve las lagunas importantes.** Pide las declaraciones de estado, el historial de kilometraje, los resultados de inspección, las condiciones de garantía y los componentes del precio que falten antes de dar el borrador por listo para publicar. Mantén una lista bien visible de «pendiente de confirmación» fuera del borrador dirigido al cliente; no ocultes en ella los defectos conocidos.
4. **Comprueba el total.** Muestra el precio del vehículo y los cargos obligatorios indicados por separado de los elementos realmente opcionales. Aplica el tratamiento fiscal indicado sin contar nada dos veces. Si se desconoce un cargo obligatorio, el total final a pagar queda sin confirmar. Para Japón, verifica las directrices vigentes de la AFTC y si son aplicables; no des por hecho que las normas de un mercado valen en otro.
5. **Redacta el anuncio.** Devuelve un título objetivo, una descripción breve, una tabla de especificaciones y estado, los defectos conocidos declarados de forma visible, el desglose del precio, la lista de fotografías y las preguntas frecuentes para compradores. Evita los superlativos sin respaldo, la urgencia y las promesas de certificación o de garantía.
6. **Revisa antes de publicar.** Coteja cada afirmación con su fuente y con los requisitos locales y de la plataforma vigentes. Elimina del material público los datos privados del propietario y los identificadores de documentos innecesarios. Conserva las declaraciones públicas obligatorias. Publicar sigue siendo una acción aparte que requiere la instrucción del vendedor.
7. **Si el coche se vende a un concesionario.** Antes de que el usuario diga que sí, también por teléfono o por internet, ofrécele la lista [Selling to a dealer](https://shoka-jp.github.io/automotive-ai-skills/docs/before-you-sign.html#selling-to-a-dealer) (en inglés y japonés): cuándo empieza el contrato, importe de los gastos de cancelación, si el precio aún puede bajar y cuándo, cuándo se paga, quién hace el cambio de titular y cuándo llega el justificante. Pregunta qué dice el documento o el mensaje sobre la cancelación y no juzgues lo que dice la ley. Si ya hay un problema, dile que guarde los documentos y los mensajes y que, en Japón, llame a la línea de atención al consumidor 188 antes de pagar nada.

### Revisar las afirmaciones cuando cambian las evidencias

Usa un registro de afirmaciones con **afirmación → fuente y fecha → estado de la evidencia → redacción respaldada → comprobación pendiente**. Una afirmación respaldada por una fuente se limita al alcance de esa fuente: una fotografía del cuadro de instrumentos es una lectura mostrada, dos facturas son dos trabajos registrados y lo que dijo un propietario anterior sobre una llamada a revisión es una declaración. Nada de ello establece un kilometraje verificado de toda la vida del vehículo, un historial de servicio completo ni que una campaña oficial se haya completado. Evita «en comprobación» si no se ha iniciado realmente ninguna comprobación; di «aún sin verificar».

Ante un defecto nuevo o una corrección:

1. Añade la nueva declaración o el nuevo documento con su fecha; conserva las afirmaciones anteriores que entren en conflicto como sustituidas o sin resolver, en lugar de elegir la más favorable.
2. Actualiza el título, la descripción, la tabla de estado, las preguntas frecuentes para compradores y cualquier copia existente a la que afecte la afirmación modificada. Mantén los defectos conocidos en el borrador dirigido al comprador, dejando visible si están declarados o inspeccionados.
3. Recalcula el precio solo a partir de los cargos obligatorios indicados y revisados. Mantén separados los elementos opcionales. Si falta un cargo obligatorio, etiqueta el cálculo como subtotal de componentes conocidos en la hoja de trabajo interna, no como un total público definitivo.
4. Devuelve el borrador revisado junto con una lista para el vendedor que nombre las evidencias que faltan y lo que impide publicar. Cuando una plataforma exija un valor definido de historial o de estado que se desconoce, obtén la evidencia o deja la publicación pendiente; nunca lo rellenes con «ninguno».

Por ejemplo, cambia «historial completo; todas las llamadas a revisión hechas» por las facturas exactas disponibles y «estado individual de llamadas a revisión aún sin verificar». Un problema intermitente del aire acondicionado comunicado recientemente también debe aparecer en el texto de estado y en las preguntas frecuentes, no solo en la lista interna. Consulta el [ejemplo desarrollado de revisión de un anuncio](../../examples/used-car-listing-evidence.md) (en inglés) para ver el registro, la corrección del precio, el borrador y los traspasos.

## Limitaciones

- La IA no puede inspeccionar el vehículo, autenticar registros, determinar la titularidad legal ni certificar el historial. La inspección cualificada y los documentos originales tienen prioridad.
- El «historial de reparaciones» japonés (修復歴), las reparaciones estéticas ordinarias y el historial de accidentes no son intercambiables. No los deduzcas ni los traduzcas como afirmaciones más fuertes; consulta las [fuentes de verificación](../../docs/vehicle-service-sources.es.md) y a un evaluador adecuado.
- No ocultes averías conocidas, no falsees el kilometraje, no inventes testimonios ni borres daños de las fotografías de venta. Un estado desconocido no debe presentarse como «ninguno».
- Los precios, las normas de declaración y las obligaciones de garantía varían según el vendedor, la jurisdicción y la fecha. Este flujo de trabajo no es una certificación legal ni un servicio de tasación.
- Cualquier problema de frenos, dirección, SRS, combustible o alto voltaje requiere una evaluación profesional; un anuncio atractivo no establece que el vehículo sea apto para circular.

## Habilidades relacionadas

- [Used Car Inspector](../used-car-inspector/README.es.md) — organiza las comprobaciones independientes del estado
- [Vehicle Recall Checker](../vehicle-recall-checker/README.es.md) — verifica el estado de las campañas sin afirmar «todo en orden» sin respaldo
- [Repair Estimate Reviewer](../repair-estimate-reviewer/README.es.md) — revisa los trabajos de reacondicionamiento propuestos
