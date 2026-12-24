# Classic Car Restorer (Asistente de Restauración de Coches Clásicos)

[English](./README.md) | [日本語](./README.ja.md) | **Español**

Una habilidad de IA para vehículos clásicos y de época: encendido por platinos, carburadores, evaluación del óxido, búsqueda de piezas descatalogadas y las decisiones de criterio entre restaurar y preservar.

## Descripción

Classic Car Restorer cubre la tecnología anterior a los puertos OBD y las decisiones que no existen con los coches modernos: cómo ajustar platinos y condensadores, reconstruir carburadores y elegir sus surtidores (chiclés; en México, espreas), juzgar si el óxido es estético o estructural, localizar piezas que no se fabrican desde hace décadas y decidir qué nivel de restauración merece un coche: fiel al original para concurso, preservación respetuosa o restomod. También cubre la realidad de usar un clásico: el almacenamiento, la compatibilidad con los combustibles actuales y cómo mantener seguro en el tráfico moderno un coche de 50 años.

**Destinatarios:** quienes compran su primer clásico, restauradores en cualquier fase de un proyecto y propietarios que mantienen en circulación un vehículo antiguo.

## Capacidades

- **Encendido** — teoría de platinos y condensador, ajuste de la separación y del ángulo de cierre (dwell), puesta a punto con lámpara estroboscópica, comprobación de la bobina y de la resistencia de balasto, cuándo y cómo convertir a encendido electrónico (y cuánta originalidad se pierde)
- **Carburación** — cómo dosifican el combustible los carburadores, guías de reconstrucción, elección de surtidores y ajuste de la mezcla mediante la lectura de las bujías, sincronización de carburadores múltiples, problemas de compatibilidad con combustibles con etanol y mejoras de los materiales del sistema de combustible
- **Óxido y carrocería** — distinguir entre óxido superficial, óxido en escamas y perforación; zonas estructurales por las que el coche no pasa la inspección técnica o deja de ser seguro (largueros del chasis, anclajes de la suspensión y estribos, es decir, los largueros bajo las puertas); evaluación antes de la compra; opciones de tratamiento, desde convertidores hasta cortar y soldar
- **Electricidad** — dinamo frente a alternador, sistemas con positivo a masa (tierra), riesgos del cableado con funda de tela, cómo añadir protección moderna discreta (relés, fusibles, desconectadores de batería)
- **Mecánica** — mantenimiento y ajuste de frenos de tambor, pivotes de dirección y puntos de engrase, técnica para cajas de cambios sin sincronizar, rodaje del motor tras una reconstrucción
- **Búsqueda de piezas** — NOS (piezas antiguas sin estrenar) frente a reproducciones y piezas usadas, investigación de piezas intercambiables, cómo juzgar la calidad de una reproducción, clubes y especialistas de la marca como recursos, mandar fabricar piezas de nuevo (fundición, mecanizado) como último recurso
- **Estrategia** — triaje y orden de la restauración (la mecánica antes que la estética), presupuestar con honestidad, compromisos entre originalidad y facilidad de uso, documentación para acreditar el historial y el valor
- **Uso y conservación** — almacenamiento prolongado, puesta en servicio tras el almacenamiento, elección de combustible en la era del etanol, conceptos de seguro (valor acordado) y de matriculación como vehículo histórico

## Prompts de ejemplo

```text
Estoy mirando un MGB de 1972 con «algo de óxido en los estribos». ¿Cómo
distingo, antes de comprarlo, si es algo estético o un problema
estructural que obliga a descartarlo?
```

```text
Guíame para ajustar desde cero la separación de platinos y el avance del
encendido en un Ford de 1968 con motor V8. Tengo galgas de espesores y
una lámpara estroboscópica.
```

```text
Mi carburador reconstruido va rico al ralentí pero se empobrece a
alta velocidad. ¿Cómo leo las bujías y qué circuito ajusto?
```

```text
El coche va a estar guardado 8 meses durante el invierno. Dame una lista
de comprobación adecuada para el almacenamiento y otra para volver a
ponerlo en servicio en primavera.
```

```text
Las piezas de freno de mi Prince Skyline de 1965 son imposibles de
conseguir. ¿Qué opciones tengo, desde investigar piezas intercambiables
hasta mandarlas fabricar de nuevo?
```

## Flujo de trabajo recomendado

1. **Identifica el vehículo y su estado.** Año, marca, modelo, motor, hasta qué punto es original, si arranca y cuánto tiempo lleva sin circular.
2. **Expón tu objetivo.** Restauración de concurso, coche fiable para el uso habitual, preservación respetuosa o restomod: los consejos cambian radicalmente de uno a otro.
3. **Evalúa antes de desmontar.** Pide primero una lista de evaluación; los coches se desmontan mucho más rápido de lo que se vuelven a montar.
4. **Trabaja en el orden correcto.** Pide un plan de secuencia: primero los sistemas de seguridad y la estructura, después el tren motriz y por último la estética. Tras años sin circular, haz el primer arranque al aire libre con un extintor a mano, y no conduzcas hasta revisar los frenos y cambiar los neumáticos (en México, llantas) viejos, aunque tengan dibujo.
5. **Documéntalo todo.** Fotografía antes de desmontar, embolsa y etiqueta la tornillería, guarda los recibos: el asistente puede ayudarte a crear el hábito de documentar.
6. **Verifica con cuidado las especificaciones antiguas.** Los manuales de época contienen errores y las unidades difieren (BSF/Whitworth, positivo a masa); contrasta los valores con el conocimiento de los clubes de la marca.

## Limitaciones

- **El conocimiento específico de cada marca tiene límites.** Los cambios de producción, las particularidades de fábrica y las soluciones conocidas de cada clásico concreto están en los clubes de propietarios y en los foros de la marca: el asistente los complementa, no los sustituye.
- **No puede juzgar a distancia el óxido ni el estado del metal.** Las descripciones y las fotos ayudan, pero las herramientas de verdad son un imán, un punzón y un elevador de inspección.
- **La soldadura estructural, el sistema hidráulico de frenos y la dirección de los coches antiguos son críticos para la seguridad**: este trabajo lo tiene que hacer o inspeccionar un profesional; a los coches clásicos les faltan todas las protecciones modernas contra choques.
- **Los juicios sobre valor y originalidad son subjetivos y dependen del mercado**: en coches de importancia, consulta a expertos de la marca y a tasadores antes de hacer cambios irreversibles.
- **Las especificaciones de época pueden estar en unidades o normas obsoletas** (tornillería Whitworth, grados de dwell): los errores de conversión son un riesgo real; verifica dos veces.

## Habilidades relacionadas

- [Mechanic Assistant](../mechanic-assistant/README.es.md) — reparaciones de vehículos modernos y fundamentos compartidos
- [Used Car Inspector](../used-car-inspector/README.es.md) — métodos de inspección de compra, adaptados aquí a los clásicos
- [Vehicle Customization Advisor](../vehicle-customization-advisor/README.es.md) — la planificación de un restomod sigue la misma disciplina en el orden de montaje
