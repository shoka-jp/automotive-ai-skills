---
title: Documentación en español de Automotive AI Skills
description: Índice de las páginas en español de Automotive AI Skills — primeros pasos, preguntas frecuentes, aviso de seguridad, demostración sin coche, calidad y límites, y las guías de las 20 habilidades.
lang: es
locale: es_ES
---
# Documentación en español

[English](./README.md) | [日本語](./ja/README.md) | **Español**

> Esta página reúne lo que hay en español; no es una traducción completa del [índice en inglés](./README.md). Las páginas enlazadas son traducciones de las versiones en inglés y, si difieren, prevalece la versión en inglés. El texto en español no ha sido revisado por un hablante nativo; si algo no se entiende o está mal, [abre un issue](https://github.com/shoka-jp/automotive-ai-skills/issues) (puedes escribir en español).

## Guías

| Guía | Qué contiene |
|---|---|
| [Primeros pasos](./getting-started.es.md) | Cómo elegir la habilidad, qué datos del vehículo dar, cómo llevar la conversación y qué verificar antes de actuar |
| [Preguntas frecuentes](./faq.es.md) | Uso de las habilidades, límites de exactitud, idiomas y cómo contribuir |
| [Aviso de seguridad](./safety-disclaimer.es.md) | Qué verificar en el manual de taller y qué dejar a un profesional. Léelo antes de actuar |
| [Demostración MCP sin coche](./try-obd2-mcp.es.md) | Ejecutar obd2-mcp con datos simulados y ver qué devuelve; incluye un ejemplo para practicar una nota para el taller; la salida del programa está en inglés |
| [Calidad y límites](./quality.es.md) | Qué se comprueba automáticamente y qué no demuestran esas comprobaciones |
| [Cómo elegir las referencias por modelo](./model-reference-routing.es.md) | La consulta compartida del navegador y la línea de comandos; los perfiles revisados son de Japón y su contenido está en inglés y japonés |
| [Llamadas a revisión por coche (en inglés)](../cars/README.md) | Una página para cada coche revisado del mercado japonés: avisos, fechas, años de fabricación y lo primero que hay que comprobar; en inglés y japonés |
| [Lista de comprobación desde la línea de comandos](./vehicle-brief-cli.es.md) | Generar con Node.js una lista de comprobación o un prompt para un vehículo concreto; la salida del programa está en inglés o japonés |
| [Vigilancia semanal de llamadas a revisión](./recall-watch.es.md) | Automatización de mantenimiento de este repositorio: lee los avisos nuevos del ministerio japonés (MLIT) y abre issues para que los revise una persona. No comprueba tu vehículo; para eso consulta al fabricante o la fuente oficial de tu país |
| [Fuentes de verificación para taller y venta](./vehicle-service-sources.es.md) | Fuentes primarias de Estados Unidos y Japón para comprobar llamadas a revisión, presupuestos y publicidad de vehículos usados, con los límites de cada una; las páginas enlazadas están en inglés o japonés |
| [Consultas de llamadas a revisión de los fabricantes en Japón](./recall-lookups.es.md) | La página oficial de cada fabricante donde el número de chasis muestra lo que sigue pendiente en un coche, con teléfonos y cómo leer la respuesta; las páginas enlazadas están en japonés, dos también en inglés |
| [¿Tu coche viene de Japón? Consulta sus llamadas a revisión desde el extranjero](./car-from-japan-abroad.es.md) | Para compradores y propietarios fuera de Japón: el mensaje para el exportador, las palabras que hay que buscar y, primero, los airbags |
| [Otras colecciones de habilidades para automoción](./alternatives.es.md) | En qué se diferencia este repositorio de otras colecciones, según sus propias descripciones |

## Habilidades

Las 20 habilidades tienen una guía en español, `README.es.md`, en su carpeta. La tabla del [README en español](../README.es.md) las enlaza todas. Si no sabes por cuál empezar, el [paso 1 de Primeros pasos](./getting-started.es.md) indica los puntos de entrada más habituales.

## Leer los datos de tu coche

El servidor complementario obd2-mcp tiene su propio [índice en español](https://github.com/shoka-jp/obd2-mcp/blob/main/docs/README.es.md) con guías breves (vehículo simulado, adaptadores, problemas de conexión y revisión de un coche de segunda mano).

## Solo en inglés o japonés

El resto de la documentación no está traducido al español: la [guía de redacción de habilidades](./skill-authoring-guide.md), la [lista de términos para los textos en español](./spanish-terms.md), la página sobre [qué hacer si el coche se avería en Japón](./car-stopped.md) (a quién llamar, qué preguntar antes y la nieve), las [seis preguntas antes de aceptar un presupuesto en Japón](./before-you-say-yes.md), la [lista de lo que conviene tener por escrito antes de firmar la compra o la venta de un coche en Japón](./before-you-sign.md), las [conversaciones de ejemplo](../examples/README.md), las [integraciones](../integrations/README.md), la [base de problemas conocidos](../data/known-issues/README.md), la [lista de comprobación](../tools/vehicle-brief.html) y las [guías para Japón](./ja/README.md) (en japonés).

## Antes de actuar

Las habilidades ofrecen información general, no asesoramiento profesional. Verifica pares de apriete, capacidades y holguras en el manual de fábrica, y deja a un profesional los frenos, la dirección, los airbags (SRS), el sistema de combustible y los sistemas de alto voltaje de los vehículos eléctricos en caso de duda. Consulta el [aviso completo](./safety-disclaimer.es.md).
