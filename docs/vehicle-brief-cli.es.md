---
title: Lista de comprobación desde la línea de comandos
description: Cómo generar con Node.js una lista de comprobación o un prompt para un vehículo concreto a partir de las referencias incluidas, sin red ni clave de API. La salida del programa está en inglés o japonés.
lang: es
locale: es_ES
---
# Lista de comprobación desde la línea de comandos

[English](./vehicle-brief-cli.md) | [日本語](./vehicle-brief-cli.ja.md) | **Español** | [README](../README.es.md)

> Esta página es una traducción de la [versión en inglés](./vehicle-brief-cli.md). Si las dos difieren, prevalece la versión en inglés. El texto en español no ha sido revisado por un hablante nativo; las correcciones son bienvenidas. La salida del programa no está traducida: solo se genera en inglés o en japonés, y `--lang es` se rechaza con el código de salida 2.

Usa Node.js 22 o posterior desde una copia de este repositorio. El programa lee las referencias incluidas sin llamadas de red, sin un servicio de IA y sin clave de API. No actualiza la información de las fuentes, no realiza una inspección y no comprueba si un vehículo concreto está afectado por una llamada a revisión.

## Crear una lista de comprobación para el taller

```sh
node scripts/vehicle_brief.mjs --vehicle JF3 --market Japan --year 2019 --task buy --format checklist > checklist.txt
```

Esto guarda en un archivo de texto el contexto del vehículo, las preguntas para la visita y las referencias candidatas aplicables. En un coche vendido en Japón, la [consulta de llamadas a revisión de su fabricante](./recall-lookups.es.md) figura antes de las preguntas: es lo primero que hay que hacer, con el número de chasis y no con esta herramienta. Las referencias empiezan con una línea por cada llamada a revisión u otro aviso por el que preguntar, con su número y su fecha de presentación. Primero va el más reciente; si algunos son menos graves, van al final. Después, cada una tiene sus puntos que comprobar, la fecha de revisión de las fuentes, un enlace a la entrada completa y las fuentes oficiales. La entrada completa indica los vehículos y fechas de fabricación afectados y describe el problema. El prompt para la IA incluye esos detalles; la lista de comprobación los omite, igual que las instrucciones destinadas a un asistente de IA. Las preguntas no son inspecciones realizadas ni conclusiones de seguridad. Revisa el texto guardado antes de compartirlo.

Con `--task symptom`, el texto es para quien ya tiene el coche. Los dos formatos empiezan por cuándo no conducir y siguen con las señales que pueden acompañar a una llamada a revisión de ese coche. En lugar de las referencias completas llevan una línea con un enlace por cada aviso, así que el prompt es el mismo que copia la página.

Para obtener la salida en japonés, añade `--lang ja`. Los datos del vehículo son de ejemplo; sustitúyelos por información que hayas confirmado. `--year` es el año de producción; si no lo conoces, usa el de la primera matriculación. La lista tiene en cuenta también el año anterior.

## Elegir qué incluir

| Opción | Comportamiento |
|---|---|
| `--format prompt` | Valor por defecto. Genera la pregunta para la IA con las referencias completas, igual que el archivo que guarda la página. La pregunta que copia la página es más corta, para que quepa en un mensaje de una aplicación de IA gratuita. |
| `--format checklist` | Genera una lista de comprobación pensada para que la lea una persona. |
| `--omit-notes` | Sustituye el campo de motor, kilometraje e historial y la consulta por `[Omitted for sharing]` en el formato de salida elegido. No lleva valor. |
| `--code MK54S` | Indica el código de modelo exacto. Con un nombre de familia como `--vehicle Spacia` o `--vehicle N-BOX`, selecciona el único perfil que incluye ese código. Opcional. |
| `--market Japan` / `other` / `unknown` | Indica dónde se vendió el coche por primera vez. Sin esta opción, un coche de la lista cuenta como vendido en Japón, porque todos lo fueron; el programa lo avisa por la salida de error estándar. Cualquier otro coche queda como `unknown`. |
| `--context "..."` | Indica el motor, el kilometraje y el historial que conozcas. Opcional; un texto de varias líneas se cita igual que la consulta. |
| `--concern "..."` | Indica la pregunta o la preocupación. Opcional; se trata como dato citado. |
| `--lang en` / `--lang ja` | Elige el idioma de la salida; el inglés es el valor por defecto. |
| `--help` | Muestra los vehículos predefinidos, los objetivos y las opciones. |

El vehículo, el código de modelo, el año de producción y el mercado se mantienen aunque uses `--omit-notes`. No es una herramienta de anonimización. No escribas números de bastidor (VIN), nombres ni datos de contacto en los argumentos del comando; el historial de tu terminal puede conservarlos. La opción se aplica a cualquiera de los dos formatos de la línea de comandos. La casilla de omisión del navegador solo se aplica a su lista de comprobación.

```sh
node scripts/vehicle_brief.mjs --vehicle JF3 --market Japan --year 2019 --lang ja --format checklist --omit-notes > checklist-ja.txt
```

Las llamadas existentes sin `--format` siguen generando un prompt para IA. Un formato no válido, un valor que falta, una opción repetida o un año no válido terminan con el código de salida 2 y sin salida generada. La redirección `>` de la terminal puede crear o vaciar el archivo de destino antes de que el comando falle, así que usa un nombre de archivo nuevo y comprueba el código de salida.

## Mantener visible la incertidumbre

Añade `--market other` si el coche se vendió primero fuera de Japón: si no, un coche de la lista cuenta como vendido en Japón. Con `other` y `unknown` se conservan las preguntas generales sin adjuntar referencias exclusivas de Japón. Si un nombre o un código no tiene coincidencia pero puede referirse a un coche de la lista, como `--vehicle "Honda N-BOX 2019"`, la salida nombra primero ese coche, con sus años de fabricación y un enlace a sus llamadas a revisión, y te deja a ti la elección. Los códigos de modelo y los límites de año de producción usan el mismo selector que el navegador. Que una referencia coincida no demuestra un defecto, que el vehículo esté afectado por una llamada a revisión, que una reparación esté hecha ni que el vehículo sea seguro; que no haya coincidencia no significa que el vehículo no tenga problemas. Consulta [cómo elegir las referencias por modelo](./model-reference-routing.es.md) y [calidad y límites](./quality.es.md).
