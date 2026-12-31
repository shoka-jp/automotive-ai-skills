<img src="./assets/automotive-ai-skills-logo.svg" alt="Automotive AI Skills logo" width="96" align="right">

# 🚗 Automotive AI Skills (Habilidades de IA para Automoción)

20 habilidades en español para consultar a ChatGPT, Claude u otra IA sobre tu coche: averías, mantenimiento, presupuestos de reparación o la compra de un coche usado. **Gratis y sin registro.**

**¿El coche se te ha averiado en Japón?** [A quién llamar (en inglés)](./docs/car-stopped.md)

<div class="cta-row">
<a class="btn btn-primary" href="#habilidades-20">Elegir una habilidad&nbsp;→</a>
<a class="btn btn-ghost" href="https://shoka-jp.github.io/automotive-ai-skills/tools/vehicle-brief.html">Crear una lista de comprobación (en inglés)&nbsp;→</a>
</div>

La lista de comprobación sirve para cualquier coche: eliges el vehículo y obtienes qué preguntar y un texto para pegar en la IA.

[English](./README.md) | [日本語](./README.ja.md) | **Español**

**¿Buscas las llamadas a revisión (recall) de un coche del mercado japonés?** [Llamadas a revisión por coche (en inglés)](https://shoka-jp.github.io/automotive-ai-skills/cars/): una página para cada coche revisado, con los avisos, los años de fabricación que cubren y lo primero que hay que comprobar antes de comprar. ¿El coche ya está fuera de Japón? [Consulta sus llamadas a revisión desde el extranjero](./docs/car-from-japan-abroad.es.md).

## Descripción general

Una colección de código abierto de **habilidades de IA para el diagnóstico, el mantenimiento, la reparación, la personalización y el uso de vehículos**, tanto para principiantes como para mecánicos experimentados.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/shoka-jp/automotive-ai-skills/blob/main/LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](./CONTRIBUTING.md)
[![Contributor Covenant](https://img.shields.io/badge/Contributor%20Covenant-2.1-4baaaa.svg)](./CODE_OF_CONDUCT.md)
[![CI](https://github.com/shoka-jp/automotive-ai-skills/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/shoka-jp/automotive-ai-skills/actions/workflows/ci.yml)

Los modelos de lenguaje son realmente útiles en el taller, pero solo cuando se les consulta con estructura, con contexto y sin olvidar sus límites. Este repositorio empaqueta esa estructura como **habilidades**: marcos de prompts, flujos de trabajo y salvaguardas que convierten un asistente de IA de propósito general en un ayudante automotriz especializado.

Cada habilidad define:

- **Qué puede hacer** (capacidades, con limitaciones honestas)
- **Cómo usarla** (flujo de trabajo recomendado y contexto que hay que dar)
- **Prompts de ejemplo listos para usar**, que puedes copiar y adaptar

Las habilidades son **independientes de la plataforma**: funcionan con Claude, ChatGPT, modelos locales o cualquier asistente de IA capaz. No requieren instalación ni código. Si estás comparando con otras colecciones de habilidades para automoción, consulta [en qué se diferencia esta](./docs/alternatives.es.md).

## Habilidades (20)

Las 20 habilidades están **disponibles en español**: sigue los enlaces de la columna derecha.

| Habilidad | Qué hace | ES |
|---|---|---|
| 🔧 [Mechanic Assistant](./skills/mechanic-assistant/) | Procedimientos de reparación, pares de apriete, herramientas | [✔](./skills/mechanic-assistant/README.es.md) |
| 🔌 [OBD-II Diagnostic Assistant](./skills/obd2-diagnostic-assistant/) | Interpretación de códigos de avería, datos congelados (freeze frame) y datos en vivo | [✔](./skills/obd2-diagnostic-assistant/README.es.md) |
| 📅 [Vehicle Maintenance Planner](./skills/vehicle-maintenance-planner/) | Planes de mantenimiento preventivo personalizados | [✔](./skills/vehicle-maintenance-planner/README.es.md) |
| 🔍 [Used Car Inspector](./skills/used-car-inspector/) | Listas de inspección precompra y apoyo en la negociación | [✔](./skills/used-car-inspector/README.es.md) |
| 🩺 [Vehicle Troubleshooting](./skills/vehicle-troubleshooting/) | Diagnóstico por síntomas: ruidos, fugas, vibraciones | [✔](./skills/vehicle-troubleshooting/README.es.md) |
| 🏁 [Vehicle Customization Advisor](./skills/vehicle-customization-advisor/) | Planificación de modificaciones, cálculos de compatibilidad | [✔](./skills/vehicle-customization-advisor/README.es.md) |
| ⚡ [EV Assistant](./skills/ev-assistant/) | Carga, salud de la batería, autonomía, mantenimiento de VE | [✔](./skills/ev-assistant/README.es.md) |
| 🏍️ [Motorcycle Mechanic](./skills/motorcycle-mechanic/) | Mantenimiento de motocicletas, carburadores, válvulas | [✔](./skills/motorcycle-mechanic/README.es.md) |
| 🛢️ [Diesel Specialist](./skills/diesel-specialist/) | Common rail, DPF/EGR/SCR (AdBlue), calentadores (bujías de precalentamiento) | [✔](./skills/diesel-specialist/README.es.md) |
| 🕰️ [Classic Car Restorer](./skills/classic-car-restorer/) | Encendido por platinos, carburadores, óxido, piezas descatalogadas | [✔](./skills/classic-car-restorer/README.es.md) |
| 🚛 [Fleet Manager](./skills/fleet-manager/) | Gestión de flotas: calendarios, costes, tiempo de inactividad | [✔](./skills/fleet-manager/README.es.md) |
| 🛞 [Tire & Wheel Advisor](./skills/tire-wheel-advisor/) | Pinchazos, cálculo de medidas, estrategia estacional, desgaste, TPMS | [✔](./skills/tire-wheel-advisor/README.es.md) |
| 🚚 [Commercial Vehicle & Truck Assistant](./skills/commercial-vehicle-assistant/) | Frenos neumáticos (de aire), inspección previa al viaje, sujeción de carga | [✔](./skills/commercial-vehicle-assistant/README.es.md) |
| 🎨 [Body & Paint Assistant](./skills/body-paint-assistant/) | Evaluación de golpes y arañazos, pintura, límites del bricolaje | [✔](./skills/body-paint-assistant/README.es.md) |
| 🪝 [Towing & Trailer Advisor](./skills/towing-trailer-advisor/) | Enganches, carga sobre la bola, cableado y frenos de remolque, prevención del serpenteo | [✔](./skills/towing-trailer-advisor/README.es.md) |
| 🔊 [Car Audio & Electronics Assistant](./skills/car-audio-electronics/) | Radios, amplificadores, dash cams, cableado de 12 V bien hecho, límites del bus CAN | [✔](./skills/car-audio-electronics/README.es.md) |
| 📝 [Service Intake Assistant](./skills/service-intake-assistant/) | Recepción de síntomas, registro de evidencias y comunicación con el taller | [✔](./skills/service-intake-assistant/README.es.md) |
| 🧾 [Repair Estimate Reviewer](./skills/repair-estimate-reviewer/) | Comparación del alcance, las evidencias y los cálculos de presupuestos de reparación | [✔](./skills/repair-estimate-reviewer/README.es.md) |
| 🏷️ [Used Car Listing Assistant](./skills/used-car-listing-assistant/) | Anuncios de vehículos usados con datos documentados, estado y desglose de precio | [✔](./skills/used-car-listing-assistant/README.es.md) |
| 📣 [Vehicle Recall Checker](./skills/vehicle-recall-checker/) | Consultas oficiales de llamadas a revisión, aplicabilidad al vehículo y comprobantes de la reparación | [✔](./skills/vehicle-recall-checker/README.es.md) |

## Uso

1. **Elige la habilidad** que corresponda a tu situación.
2. **Lee su flujo de trabajo recomendado:** cada habilidad indica qué contexto reunir (datos del vehículo, síntomas, mediciones).
3. **Copia un prompt de ejemplo** y adáptalo con los datos de tu vehículo. Puedes escribir en español: las habilidades definen la *estructura* de la conversación, no el idioma.
4. **Trabaja de forma iterativa.** Cuenta lo que encuentras; los flujos están diseñados como conversaciones, no como preguntas únicas.
5. **Respeta la sección de limitaciones.** Verifica las especificaciones críticas para la seguridad en la documentación de fábrica y deja los trabajos de alto riesgo a profesionales.

Para un asistente dedicado, pega el README de una habilidad en las instrucciones de un Proyecto de Claude o un GPT personalizado; consulta [`integrations/`](./integrations/) (en inglés). La guía [Primeros pasos](./docs/getting-started.es.md) explica estos pasos con más detalle, incluida la plantilla de datos del vehículo.

**Claude Code:** dentro de Claude Code (2.1.275 o posterior, con Git instalado), escribe `/plugin install automotive-ai-skills --marketplace shoka-jp/automotive-ai-skills`. En una versión anterior, escribe `/plugin marketplace add shoka-jp/automotive-ai-skills` y después `/plugin install automotive-ai-skills@automotive-ai-skills`. Se instalan las 20 habilidades y se activan solas cuando haces una pregunta sobre un vehículo. Las habilidades no envían nada por sí mismas: son textos y datos de coches, y su script de búsqueda funciona sin conexión. Lo que escribes llega a Claude, como en cualquier conversación.

**Aplicación de Claude (claude.ai y Claude Desktop):** en la web o en la aplicación de escritorio, abre **Plugins** en la barra lateral (en el nuevo diseño, dentro de **Explore**) o entra en [claude.ai/plugins](https://claude.ai/plugins), elige **Add → Add marketplace**, escribe `shoka-jp/automotive-ai-skills` (o la dirección completa, `https://github.com/shoka-jp/automotive-ai-skills`) y añade el plugin **automotive-ai-skills**: así tienes las 20 habilidades de una vez, también en las conversaciones del móvil. Los pasos siguen lo que Anthropic había publicado hasta diciembre de 2026 sobre [la nueva página Plugins](https://claude.com/changelog/plugins-page-on-enterprise-plans) (en inglés); todavía no los hemos probado en la aplicación. Si algo se ve distinto, [cuéntanoslo](https://github.com/shoka-jp/automotive-ai-skills/issues/new/choose). En los planes Team y Enterprise, normalmente solo un propietario de la organización puede añadir un marketplace. Las Skills necesitan la ejecución de código activada (**Settings → Capabilities**).

**Solo las habilidades que quieras:** cada [versión publicada](https://github.com/shoka-jp/automotive-ai-skills/releases/latest) desde la v1.6.0 incluye un ZIP por habilidad (por ejemplo `obd2-diagnostic-assistant.zip`): descárgalo y súbelo con **Plugins → Add → Upload plugin** (o **Customize → Skills**, si tu barra lateral todavía dice Customize). Para empezar: `vehicle-troubleshooting` (algo falla), `repair-estimate-reviewer` (tienes un presupuesto) y `vehicle-recall-checker` (llamadas a revisión). También puedes generar todos los ZIP con `python scripts/package_skills.py`.

**Codex, Cursor, GitHub Copilot, Gemini CLI y otros agentes:** las habilidades siguen el formato abierto [Agent Skills](https://agentskills.io). Instálalas para los agentes de tu equipo con `npx skills add shoka-jp/automotive-ai-skills` (requiere Node.js 22.20 o posterior; `-g` para tu usuario, `--skill obd2-diagnostic-assistant` para una sola). Esa CLI es un proyecto aparte y recoge datos de uso anónimos; para desactivarlo, define `DISABLE_TELEMETRY=1` o `DO_NOT_TRACK=1`. En Gemini CLI también: `gemini skills install https://github.com/shoka-jp/automotive-ai-skills.git --path skills`.

**¿Prefieres la terminal?** Con Node.js 22 o posterior y este repositorio puedes generar, sin conexión, una lista de comprobación para un vehículo concreto a partir de las referencias incluidas:

```sh
node scripts/vehicle_brief.mjs --vehicle JF3 --market Japan --year 2019 --format checklist --omit-notes > checklist.txt
```

`--omit-notes` sustituye el historial y la consulta por marcas de omisión explícitas; los datos del vehículo se mantienen. Sin `--format`, la salida sigue siendo un prompt para IA. La salida del programa solo se genera en inglés o japonés, y no es una inspección ni una comprobación de si un vehículo está afectado por una llamada a revisión. [Opciones y ejemplos de la CLI](./docs/vehicle-brief-cli.es.md). Es la versión de terminal de la [lista de comprobación](https://shoka-jp.github.io/automotive-ai-skills/tools/vehicle-brief.html) del navegador, disponible en inglés y japonés.

## Leer los datos de tu coche: obd2-mcp 🔌

Estas habilidades son la capa de *conocimiento*. El proyecto hermano [**obd2-mcp**](https://github.com/shoka-jp/obd2-mcp) es la capa de *herramientas*: un servidor MCP que permite a la IA leer códigos de avería, datos en vivo y datos congelados de tu coche mediante un adaptador ELM327 económico. Incluye un vehículo simulado, así que puedes probarlo sin hardware.

**Claude Desktop:** descarga el archivo `.mcpb` de la [última versión de obd2-mcp](https://github.com/shoka-jp/obd2-mcp/releases/latest) y ábrelo. **Claude Code:** escribe `/plugin install obd2-mcp --marketplace shoka-jp/obd2-mcp` (Claude Code 2.1.275 o posterior, con Git y Node.js 22 o 24). **Otros clientes MCP:** [elige cómo empezar](https://github.com/shoka-jp/obd2-mcp#choose-how-to-start): registra el paquete publicado con `npx` (sin Git) o compílalo desde el código fuente. Su prompt guiado `check_engine_light` combina bien con el [Asistente de diagnóstico OBD-II](./skills/obd2-diagnostic-assistant/README.es.md), y `used_car_check` con el [Inspector de coches usados](./skills/used-car-inspector/README.es.md).

**Con un coche real:** conecta el adaptador, pon el contacto (encendido en ON) y pide a Claude que se conecte; no hace falta saber el nombre del puerto. Consulta antes [qué tipo comprar](https://github.com/shoka-jp/obd2-mcp/blob/main/docs/adapters.es.md) (guía breve en español): los que solo tienen Bluetooth LE, a menudo vendidos para iPhone, no funcionan ni con la extensión de Claude Desktop ni con el plugin de Claude Code.

Las guías breves en español de obd2-mcp (vehículo simulado, adaptadores, problemas de conexión y revisión de un coche de segunda mano) están reunidas en su [índice en español](https://github.com/shoka-jp/obd2-mcp/blob/main/docs/README.es.md); el resto de la documentación de obd2-mcp está en inglés y japonés.

## Aviso de seguridad

Estas habilidades ofrecen información general, **no asesoramiento profesional**. Los trabajos en un vehículo afectan a sistemas críticos para la seguridad. Verifica siempre los pares de apriete (torque), las capacidades y las holguras en el manual de fábrica y, en caso de duda, deja los trabajos de frenos, dirección, airbags (SRS), sistema de combustible y alto voltaje a profesionales cualificados. Consulta el [aviso completo](./docs/safety-disclaimer.es.md).

## Estado de la traducción

Las 20 habilidades están traducidas al español (ver la tabla), además de en **inglés y japonés**. Las páginas de documentación que tienen versión en español están reunidas en el [índice en español](./docs/README.es.md). El texto en español no ha sido revisado por un hablante nativo. Las correcciones y mejoras de las traducciones son bienvenidas: consulta [CONTRIBUTING.md](./CONTRIBUTING.md) y la [lista de términos](./docs/spanish-terms.md) (en inglés) y abre un issue para coordinar.

## Apoya el proyecto

**¿Quieres colaborar?** [Busca una tarea para empezar](https://github.com/shoka-jp/automotive-ai-skills/contribute) o [comparte una pregunta o sugerencia](https://github.com/shoka-jp/automotive-ai-skills/issues/new?template=first-experience.yml). La publicación será un issue público en GitHub. Para preguntas y conversaciones, usa [Discussions](https://github.com/shoka-jp/automotive-ai-skills/discussions). Puedes escribir en español, inglés o japonés.

Si estas habilidades te ayudan con tu coche o tu taller:

- [Sigue a shoka-jp](https://github.com/shoka-jp) para ver otros proyectos de IA para automoción.
- Marca este repositorio con una estrella para guardarlo, o comparte una habilidad con quien la necesite.
- Ayuda a mejorar los ejemplos, corregir errores o traducir habilidades con la [guía de contribución](./CONTRIBUTING.md) (en inglés).
- [Patrocina al mantenedor](https://github.com/sponsors/shoka-jp) para apoyar este trabajo de código abierto.

## Licencia

[MIT](https://github.com/shoka-jp/automotive-ai-skills/blob/main/LICENSE) © 2026 Sho Kamakura

> **Nota:** Esta traducción se basa en el README en inglés, que prevalece en caso de discrepancia.
