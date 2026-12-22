---
title: Fuentes de verificación para taller y venta
description: Fuentes primarias para comprobar llamadas a revisión, presupuestos de reparación y publicidad de vehículos usados en Estados Unidos y Japón, con los límites de cada una.
lang: es
locale: es_ES
---
# Fuentes de verificación para taller y venta

[English / 日本語](./vehicle-service-sources.md) | **Español** | [README](../README.es.md)

Usa estas fuentes primarias cuando un flujo de trabajo necesite información vigente sobre llamadas a revisión, presupuestos o publicidad. Vuelve a abrir la fuente del mercado correspondiente en el momento de usarla; esta página es un punto de partida, no una afirmación de que cubra todos los vehículos o vendedores. Enlaces comprobados: 2026-10-29.

Las fuentes de esta lista son de Estados Unidos y Japón, y sus páginas están en inglés o japonés. Para otros países, consulta al fabricante y la fuente oficial de tu país.

| Fuente | Uso | Límite |
|---|---|---|
| [Consulta de llamadas a revisión de la NHTSA](https://www.nhtsa.gov/recalls) | Estados Unidos: búsquedas por vehículo concreto y de campañas en general | La consulta por VIN no muestra todas las campañas pasadas o anunciadas recientemente, las reparaciones ya realizadas ni los vehículos de otros mercados. Lee las notas de cobertura vigentes. |
| [Consultas de llamadas a revisión de los fabricantes en Japón](./recall-lookups.es.md) | Japón: lo que sigue pendiente en un vehículo concreto, por número de chasis; también teléfonos | Que no aparezca nada no prueba que no haya ninguna llamada a revisión; la página explica cómo leer la respuesta. |
| [Preguntas frecuentes del MLIT sobre la aplicabilidad al vehículo](https://www.mlit.go.jp/jidosha/carinf/rcl/faq_sub/answer007.html) | Japón: por qué un rango de números de chasis publicado necesita la confirmación del fabricante | Un vehículo dentro del rango publicado puede quedar fuera de la campaña; confírmalo con el fabricante. |
| [Buscador de llamadas a revisión del MLIT](https://renrakuda.mlit.go.jp/renrakuda/recall-search.html) | Japón: buscar los avisos de campañas por vehículo, tipo o fecha, o abrir la [lista de un código de tipo](https://renrakuda.mlit.go.jp/renrakuda/ris-search-result-car.html?selCarTp=1&model_name=-ZVW30) (ejemplo: ZVW30) | Contiene los avisos desde abril de 1993 hasta la fecha indicada en la página de búsqueda; los más recientes están en la [lista por años](https://www.mlit.go.jp/jidosha/recall.html) del ministerio. La página indica «0 件» (0 resultados) hasta que se cargan sus filas. Un aviso no demuestra que la reparación se haya completado en un vehículo concreto. |
| [Mantenimiento y reparaciones, BAR de California](https://www.bar.ca.gov/auto-repairs) | Orientación al consumidor de California sobre presupuestos, autorización y registros de reparación | Orientación específica de California: comprueba la jurisdicción y el contrato reales; no generalices sus requisitos legales a otros estados o países. |
| [Guía de la AFTC sobre publicidad de vehículos usados](https://www.aftc.or.jp/contents/am/kiyaku/chuuko/hitsuyou_1.html) | Japón: información que debe mostrarse sobre el vehículo, su estado, la garantía y el precio | Confirma si se aplica al vendedor o a la plataforma y las definiciones vigentes, incluida la de 修復歴. |
| [Guía de la AFTC sobre el precio total](https://www.aftc.or.jp/contents/am/shiharai/index.html) | Japón: el precio total y su desglose | Verifica las condiciones de la operación y qué costes corresponden a cada componente; no inventes tasas ni tipos impositivos. |

## Registro de evidencias

Para cada afirmación importante, anota la URL o el documento de origen, la fecha de comprobación, el mercado, la evidencia de que corresponde al vehículo (ocultando datos cuando proceda), el resultado real y lo que sigue sin conocerse. Si no se puede acceder a la fuente, la comprobación queda sin verificar; no es un resultado negativo. Los VIN completos, los números de chasis, las direcciones de los propietarios y los datos de pago no deben aparecer en informes públicos, salvo que una obligación concreta de información justifique el campo correspondiente.

## Habilidades relacionadas

- [Service Intake Assistant](../skills/service-intake-assistant/README.es.md) — recepción en el taller
- [Repair Estimate Reviewer](../skills/repair-estimate-reviewer/README.es.md) — presupuestos de reparación
- [Used Car Listing Assistant](../skills/used-car-listing-assistant/README.es.md) — anuncios de vehículos usados
- [Vehicle Recall Checker](../skills/vehicle-recall-checker/README.es.md) — llamadas a revisión
