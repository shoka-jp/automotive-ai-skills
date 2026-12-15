---
title: 'Primeros pasos con Automotive AI Skills: elige una habilidad, da el contexto del vehículo y verifica antes de actuar'
description: Cinco pasos desde que encuentras el repositorio hasta una sesión útil con un asistente de IA. Cómo elegir la habilidad, qué datos del vehículo dar, cómo usar los prompts de ejemplo y qué comprobar antes de actuar.
lang: es
locale: es_ES
---
# Primeros pasos

[English](./getting-started.md) | [日本語](./getting-started.ja.md) | **Español**

Esta guía te lleva desde «he encontrado este repositorio» hasta una sesión útil sobre tu vehículo con un asistente de IA, en unos cinco minutos.

> Esta página es una traducción de la [versión en inglés](./getting-started.md). Si hay alguna diferencia entre ambas, prevalece la versión en inglés. El texto en español no ha sido revisado por un hablante nativo; si algo no se entiende o está mal, [abre un issue](https://github.com/shoka-jp/automotive-ai-skills/issues) (puedes escribir en español). Varias páginas enlazadas solo existen en inglés.

## Qué son estas habilidades (y qué no son)

Cada habilidad de [`skills/`](../skills/) es un **marco de prompts**: una forma documentada de trabajar con un asistente de IA en una tarea concreta de automoción. No hay nada que instalar ni que ejecutar. Su valor está en:

- saber **qué contexto dar** (la diferencia entre una respuesta genérica y una útil),
- seguir un **flujo de trabajo** que refleja cómo diagnostican y trabajan de verdad los buenos técnicos, y
- entender las **limitaciones**, para saber cuándo fiarte del resultado y cuándo verificarlo.

**No** sustituyen a los manuales de taller del fabricante, al criterio profesional ni a la inspección física.

## Paso 1 — Elige tu habilidad

Usa la [guía de selección](../skills/README.md#which-skill-do-i-need) (en inglés). Los puntos de entrada más habituales:

- Testigo encendido o código del escáner → [OBD-II Diagnostic Assistant](../skills/obd2-diagnostic-assistant/README.es.md)
- Ruido, fuga, olor, vibración → [Vehicle Troubleshooting](../skills/vehicle-troubleshooting/README.es.md)
- «¿Qué mantenimiento necesita mi coche?» → [Vehicle Maintenance Planner](../skills/vehicle-maintenance-planner/README.es.md)

La carpeta de cada habilidad incluye una guía en español, `README.es.md`.

## Paso 2 — Reúne el contexto de tu vehículo

Casi todas las habilidades necesitan estos datos básicos. Tenlos a mano antes de empezar:

```text
Vehículo: [año] [marca] [modelo] [versión]
Motor: [cilindrada, cilindros, turbo/atmosférico, tipo de combustible]
Transmisión: [automática/manual/CVT]
Kilometraje: [actual]
Trabajos recientes: [lo que se haya sustituido o revisado hace poco]
```

Cuanto más preciso sea, mejores serán las respuestas. «Mi Civic» y «mi Civic 1.8 CVT de 2015 con 130 000 millas» reciben consejos de calidad muy distinta.

## Paso 3 — Empieza con un prompt de ejemplo

El README de cada habilidad tiene una sección de **prompts de ejemplo**. Copia uno, cambia los datos por los tuyos y pégalo en tu asistente de IA (Claude, ChatGPT o cualquier modelo capaz). Puedes escribir en español.

Para una configuración más permanente, pega el README completo de la habilidad en:

- las instrucciones de un **Proyecto de Claude**,
- el prompt de sistema de un **GPT personalizado**, o
- el prompt de sistema de tu framework de agentes.

Así el asistente tiene presentes el flujo de trabajo y las limitaciones de la habilidad durante toda la conversación.

## Paso 4 — Trabaja la conversación, no la pregunta

Las habilidades están pensadas para iterar:

1. Describe la situación con todo el contexto.
2. Responde a las preguntas de seguimiento del asistente: sirven para distinguir entre causas.
3. Haz las comprobaciones sugeridas **en el vehículo real**.
4. Cuenta lo que has encontrado, incluidas las mediciones.
5. Repite hasta confirmar el diagnóstico o completar el plan.

El error de uso más frecuente es tratar al asistente como un buscador («solución P0420») en vez de como un compañero de diagnóstico.

## Paso 5 — Verifica antes de actuar

Antes de aplicar cualquier consejo que afecte a la seguridad:

- **Contrasta las especificaciones** (pares de apriete, capacidades, holguras) con el manual de taller del fabricante.
- **Confirma el diagnóstico con una prueba física** antes de comprar piezas.
- **Deja en manos de un profesional** los frenos, la dirección, el SRS/airbags, los sistemas de combustible y todo lo que sea de alto voltaje: las habilidades te avisarán cuando hayas llegado a ese límite.

Lee el [aviso de seguridad](./safety-disclaimer.es.md) completo.

## Prueba una herramienta de lectura de datos sin coche

La [demostración de obd2-mcp](./try-obd2-mcp.es.md), el proyecto complementario, muestra códigos de avería, datos congelados (freeze frame) y datos en vivo simulados. Es una integración opcional; los marcos de prompts de arriba funcionan sin ella.

## Siguientes pasos

- Recorre las [conversaciones de ejemplo](../examples/) comentadas (en inglés) para ver sesiones completas.
- Lee las [preguntas frecuentes](./faq.es.md).
- ¿Quieres mejorar o añadir una habilidad? Consulta la [guía de redacción de habilidades](./skill-authoring-guide.md) y [CONTRIBUTING.md](../CONTRIBUTING.md) (ambas en inglés).

## Empieza sin elegir una habilidad

El [Vehicle Brief Builder](../tools/vehicle-brief.html) (en inglés) selecciona un flujo de trabajo según tu objetivo y adjunta referencias de modelo revisadas cuando el alcance coincide. Copia el prompt generado en la IA que prefieras, o guárdalo o imprímelo para hablar con el taller. No hace falta cuenta ni clave de API. [Lee sus límites de calidad](./quality.es.md).

¿Prefieres la línea de comandos? La [CLI de vehicle brief](./vehicle-brief-cli.es.md) genera el mismo prompt o una lista de comprobación a partir de una copia de este repositorio. Necesita Node.js 22 o posterior y no hace llamadas de red; la salida está solo en inglés o japonés. No realiza una inspección ni comprueba si a un vehículo concreto le corresponde una llamada a revisión.
