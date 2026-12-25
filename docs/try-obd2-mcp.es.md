---
title: Prueba un servidor MCP de OBD-II sin coche
description: Ejecuta la demostración de obd2-mcp sin Git, o compílala desde el código fuente, y lee datos simulados de P0420, datos congelados (freeze frame) y sensores en vivo. Comandos reproducibles, salida observada y solución de problemas.
lang: es
locale: es_ES
---
# Prueba un servidor MCP de OBD-II sin coche

**¿Prefieres empezar sin instalar nada?** [Lee un coche de prácticas en el navegador](../tools/obd2-reader.html) (en inglés) y vuelve aquí cuando quieras ejecutar tú mismo las herramientas MCP.

[English](./try-obd2-mcp.md) | [日本語](./try-obd2-mcp.ja.md) | **Español**

> Esta página es una traducción de la [versión en inglés](./try-obd2-mcp.md). Si hay alguna diferencia entre ambas, prevalece la versión en inglés. El texto en español no ha sido revisado por un hablante nativo; si algo no se entiende o está mal, [abre un issue](https://github.com/shoka-jp/automotive-ai-skills/issues) (puedes escribir en español). La salida del programa está en inglés (o en japonés con `--lang ja`) y aquí no se traduce.

**Ejecuta un cliente MCP real contra un vehículo simulado.** El servidor complementario [obd2-mcp](https://github.com/shoka-jp/obd2-mcp) incluye una demostración que imprime las respuestas de las herramientas. Necesitas Node.js y npm (Git solo para compilar desde el código fuente); no hace falta coche, adaptador ELM327 ni suscripción a ninguna IA.

Automotive AI Skills aporta marcos de prompts. obd2-mcp aporta herramientas que leen datos. Esta demostración ejercita las herramientas; no genera un diagnóstico de IA.

## Ejecutar la demostración

Usa Node.js 22 o 24. Ejecuta directamente el paquete publicado, sin Git ni compilación:

```bash
npm exec --yes --package=https://github.com/shoka-jp/obd2-mcp/releases/download/v0.10.0/obd2-mcp-0.10.0.tgz -- obd2-mcp --demo
```

Añade `--summary` para obtener un resumen breve (en inglés), o `--summary --lang ja` para verlo en japonés. Añade `--scenario cleared` para ver un coche cuyos códigos se borraron hace poco, como al revisar un coche de segunda mano. Para compilar desde el código fuente:

```bash
git clone https://github.com/shoka-jp/obd2-mcp.git
cd obd2-mcp
npm ci
npm run build
node examples/mock-demo.mjs
```

El script selecciona explícitamente el modo simulado, lee cuatro herramientas y cierra la conexión. No borra códigos de avería. Si ya tienes una copia del repositorio, actualízala antes de ejecutar los comandos.

## ¿Qué salida debería ver?

Los campos siguientes se capturaron el **2026-10-29**, con Node.js 24.22.1 en Linux. Son salida real del programa obtenida con **datos simulados**, no mediciones de un vehículo real. El script imprime las respuestas completas; esta tabla recoge los campos relevantes.

| Herramienta MCP | Respuesta seleccionada |
| --- | --- |
| `connection_status` | `connected: true`, `simulated: true`, adaptador ELM327 simulado |
| `read_dtcs` | Código almacenado `P0420`, sin códigos pendientes, testigo de avería encendido |
| `read_freeze_frame` | `98 km/h`, `2210 rpm`, refrigerante `88 °C` |
| `read_live_data` | `0 km/h`, `740 rpm`, refrigerante `89 °C` |

Los datos congelados (freeze frame) registran las condiciones en el momento en que se almacenó una avería. Los datos en vivo describen el estado actual. La diferencia es una evidencia útil para investigar; ni un código ni estas lecturas demuestran por sí solos qué pieza ha fallado.

## Evidencia y límites

- El [código de la demostración](https://github.com/shoka-jp/obd2-mcp/blob/1dfdca13edf17c38b14a45a65fe44e173a55b7fc/examples/mock-demo.mjs) y los [resultados registrados](https://github.com/shoka-jp/obd2-mcp/blob/1dfdca13edf17c38b14a45a65fe44e173a55b7fc/docs/demo-results.md) (en inglés) identifican la implementación usada para esta guía.
- La [ejecución de CI correcta con Node.js 22 y 24](https://github.com/shoka-jp/obd2-mcp/actions/runs/40875682970) cubre las pruebas con el vehículo simulado y la instalación del paquete npm generado.
- Esa ejecución no demuestra la compatibilidad con adaptadores reales, la exactitud del diagnóstico en un coche real ni el comportamiento dentro de la interfaz de una aplicación de IA concreta.
- Las [conversaciones de ejemplo](../examples/) (en inglés) son escenarios didácticos aparte, no resultados producidos por este programa.

## Si la demostración falla

1. Ejecuta `node --version` y `npm --version` y confirma que usas Node.js 22 o 24. Si compilas desde el código fuente, confirma también que estás en la carpeta `obd2-mcp` clonada.
2. Si compilas desde el código fuente y falta `dist/index.js`, completa antes `npm ci` y `npm run build`.
3. Si falla la instalación o la compilación, guarda el primer error, tu sistema operativo y tu versión de Node.js. [Informa de un problema reproducible](https://github.com/shoka-jp/obd2-mcp/issues/new?template=bug_report.md) (el formulario está en inglés; puedes escribir en español), quitando credenciales e identificadores del vehículo.

Si la demostración funciona en una terminal pero el servidor no arranca en Claude Desktop, o no aparecen las herramientas, sigue la [sección sobre Claude Desktop](https://github.com/shoka-jp/obd2-mcp/blob/main/docs/troubleshooting.es.md#si-el-servidor-no-arranca-en-claude-desktop-o-no-aparecen-las-herramientas) de la guía breve de problemas de conexión de obd2-mcp. Explica el reinicio completo, dónde están los registros de MCP y cómo comprobar la versión de Node.js. Esos pasos proceden de la documentación de MCP y este proyecto no los ha probado en Claude Desktop.

## Usar los datos con un asistente

Instala la extensión para Claude Desktop desde la [última versión publicada](https://github.com/shoka-jp/obd2-mcp/releases/latest), escribe `/plugin install obd2-mcp --marketplace shoka-jp/obd2-mcp` en Claude Code (2.1.275 o posterior, con Git), o lee la [introducción breve al vehículo simulado](https://github.com/shoka-jp/obd2-mcp/blob/main/docs/try-mock.es.md) de obd2-mcp para configurar un cliente MCP. Cuando tengas un cliente conectado en modo simulado, combínalo con el [OBD-II Diagnostic Assistant](../skills/obd2-diagnostic-assistant/README.es.md):

> Lee los códigos, los datos congelados y los datos en vivo del vehículo simulado. Separa las observaciones de las hipótesis y enumera lo que aún hay que verificar. No borres los códigos.

Para practicar una nota para el taller, usa el prompt `workshop_handover` de obd2-mcp (v0.9.0 o posterior), o pídelo con tus propias palabras:

> Recoge un informe de diagnóstico del vehículo simulado y dale formato de nota que pueda entregar a un mecánico. Mantén visibles los valores desconocidos o que fallaron. No añadas un diagnóstico y no borres los códigos.

La nota se genera con datos simulados, así que sirve para practicar el formato; no es una nota sobre un coche real. Este proyecto no ha probado esta petición en un cliente de IA, y el informe con formato de obd2-mcp está en inglés o japonés. La guía en español de obd2-mcp explica qué pide el prompt en [«Practicar una nota para el taller»](https://github.com/shoka-jp/obd2-mcp/blob/main/docs/try-mock.es.md#practicar-una-nota-para-el-taller).

Para un trabajo real, respeta los [límites de seguridad y verificación](./safety-disclaimer.es.md). Para leer los datos de un coche real, enchufa el adaptador, pon el contacto (encendido en ON) y pide a Claude que se conecte; antes de comprar uno, comprueba [qué tipo de adaptador funciona con un ordenador o computadora](https://github.com/shoka-jp/obd2-mcp/blob/main/docs/adapters.es.md).

Las guías breves en español de obd2-mcp (vehículo simulado, adaptadores, problemas de conexión y revisión de un coche de segunda mano) están reunidas en su [índice en español](https://github.com/shoka-jp/obd2-mcp/blob/main/docs/README.es.md). El resto de su documentación está en inglés y japonés.

## Ayuda a mejorar los proyectos

[Sigue a Sho en GitHub](https://github.com/shoka-jp) para ver las novedades, [aporta una corrección](../CONTRIBUTING.md) (guía en inglés) o [patrocina el trabajo de código abierto](https://github.com/sponsors/shoka-jp).
