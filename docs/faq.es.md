---
title: 'Preguntas frecuentes de Automotive AI Skills: uso, idiomas y límites'
description: Respuestas sobre cómo usar las habilidades, leer datos OBD-II, los idiomas disponibles, el uso gratuito, los límites de exactitud y cómo proponer correcciones.
lang: es
locale: es_ES
---
# Preguntas frecuentes

[English](./faq.md) | [日本語](./faq.ja.md) | **Español**

> Esta página es una traducción de la [versión en inglés](./faq.md). El texto en español no ha sido revisado por un hablante nativo; si algo no se entiende o está mal, [abre un issue](https://github.com/shoka-jp/automotive-ai-skills/issues) (puedes escribir en español). Varias páginas enlazadas solo existen en inglés.

## General

### ¿Qué es exactamente una «habilidad» en este repositorio?

Un marco de prompts documentado: una descripción de lo que un asistente de IA puede hacer en un ámbito concreto de la automoción, el flujo de trabajo que hay que seguir, ejemplos de prompts y los límites que hay que respetar. No hay código: la habilidad *es* la documentación.

### ¿Con qué asistentes de IA funcionan?

Con cualquier modelo de lenguaje grande y capaz: Claude, ChatGPT, Gemini o buenos modelos locales. Las habilidades describen *cómo trabajar con* un asistente, así que no dependen de una plataforma. Los modelos más capaces siguen mejor los flujos de trabajo e inventan menos especificaciones, pero ningún modelo queda exento de las reglas de verificación.

### ¿Tengo que pegar todo el README de la habilidad en la IA?

No, pero ayuda en sesiones largas. Hay dos formas que funcionan bien:

- **Ligera:** copia un prompt de ejemplo, adáptalo y sigue tú mismo el flujo de trabajo.
- **Persistente:** pega el README completo de la habilidad en las instrucciones de un proyecto de Claude o en el prompt de sistema de un Custom GPT, para que el asistente tenga presentes el flujo de trabajo y los límites.

### ¿Se puede usar gratis con fines comerciales?

Sí. La licencia es MIT. Se agradece la atribución, pero la licencia solo exige conservar el aviso de copyright. Consulta [LICENSE](https://github.com/shoka-jp/automotive-ai-skills/blob/main/LICENSE).

### ¿Puede este repositorio leer mi coche directamente?

Las habilidades son marcos de prompts y no pueden conectarse a un vehículo por sí solas. Una [página del navegador](../tools/obd2-reader.html) (en inglés) lee los códigos de avería (códigos de falla): un coche de práctica al momento, y el tuyo con un adaptador y Chrome en Android o en un ordenador (computadora), algo que nadie ha probado aún con un adaptador real. Para que una IA lea el coche, el proyecto complementario [obd2-mcp](https://github.com/shoka-jp/obd2-mcp) aporta herramientas MCP. Empieza por la [demostración sin hardware](./try-obd2-mcp.es.md) para ver respuestas simuladas antes de plantearte conectar un vehículo.

### ¿En qué se diferencia de otras colecciones de habilidades para automoción?

Este repositorio está escrito para quienes tienen, mantienen, compran, venden o reparan vehículos. La mayoría de los demás proyectos públicos que se presentan como habilidades para automoción se dirige a otro lector: equipos de ingeniería de fabricantes y proveedores, o desarrolladores que necesitan datos de vehículos a través de una API. La [página de comparación](./alternatives.es.md) enumera los que pudimos leer de primera mano y dice cuál elegir para cada tarea. Se basa solo en la descripción que cada proyecto hace de sí mismo; ninguno se instaló ni se ejecutó.

### ¿Las conversaciones de ejemplo son resultados de pruebas reales?

Las [conversaciones de ejemplo](../examples/) (en inglés) son escenarios didácticos. Sus diálogos, costes de reparación y resultados no deben tomarse como resultados verificados de clientes. La [guía de la demostración MCP](./try-obd2-mcp.es.md) identifica por separado la salida del programa obtenida con datos simulados y enlaza el script y la ejecución de las pruebas.

## Confianza y exactitud

### ¿Que un perfil de vehículo coincida demuestra que una llamada a revisión le corresponde o que ya se hizo?

No. Una coincidencia selecciona una referencia candidata, no un resultado para un vehículo concreto. La variante exacta y el mercado de origen importan; comprueba si le corresponde en la consulta oficial adecuada y confirma que se realizó con los registros del vehículo. Consulta [calidad y límites](./quality.es.md) y [selección de referencias](./model-reference-routing.es.md).

### ¿Que ningún perfil coincida significa que no hay llamadas a revisión ni averías?

No. Significa que el selector no tiene ningún perfil revisado que coincida; no establece que un vehículo esté libre de averías ni que no tenga llamadas a revisión. Comprueba la variante exacta y el mercado de origen, y después usa la consulta oficial correspondiente y los registros de mantenimiento. Consulta [calidad y límites](./quality.es.md) y [selección de referencias](./model-reference-routing.es.md).

### ¿Puedo fiarme de los pares de apriete y las capacidades que me da la IA?

**No: trátalos solo como estimaciones de partida.** Los modelos de lenguaje recuerdan valores verosímiles, y eso es justo lo que hace peligrosos los valores equivocados. Todas las habilidades te indican que verifiques las especificaciones con la documentación del fabricante, y esa indicación es la parte de la que depende todo lo demás. Consulta el [aviso de seguridad](./safety-disclaimer.es.md).

### La IA diagnosticó mal mi coche. ¿Es un fallo de la habilidad?

Es posible, pero revisa primero las causas habituales: contexto incompleto (kilometraje, trabajos recientes, condiciones exactas en que aparece el síntoma), saltarse las preguntas de seguimiento o actuar antes de hacer las pruebas que distinguen entre causas. El diagnóstico a partir de una descripción es probabilístico: los flujos de trabajo existen para aumentar la tasa de aciertos, no para garantizarla. Si la propia orientación de una habilidad fue engañosa, [abre un issue](https://github.com/shoka-jp/automotive-ai-skills/issues); las correcciones de exactitud son la contribución más valiosa.

### ¿Por qué las habilidades rechazan algunos temas?

Por diseño, este proyecto excluye el contenido que permite anular los controles de emisiones, los sistemas de seguridad, los cuentakilómetros o los inmovilizadores. Hacerlo es ilegal en la mayoría de las jurisdicciones y es peligroso. Las contribuciones que lo incluyan se rechazan; consulta [CONTRIBUTING.md](../CONTRIBUTING.md) (en inglés).

## Uso

### ¿Con qué habilidad empiezo?

Consulta la [guía de selección](../skills/README.md#which-skill-do-i-need) (en inglés). Regla práctica: **código → OBD-II**, **síntoma → Troubleshooting**, **reparación ya decidida → Mechanic Assistant**, **planificación → Maintenance Planner**.

### ¿Puedo usar varias habilidades en una misma conversación?

Sí: están pensadas para relevarse. Una cadena habitual: Vehicle Troubleshooting acota la causa → OBD-II Diagnostic Assistant la confirma con datos → Mechanic Assistant guía la reparación → Vehicle Maintenance Planner programa el seguimiento. Basta con decirle al asistente cuándo cambias de modo.

### ¿Funcionan para mi mercado (JDM, UE, etc.)?

Los flujos de trabajo son universales; los detalles varían. OBD-II se aplica a los vehículos de EE. UU. desde 1996 y, en la UE, a los de gasolina desde 2001 y a los diésel desde 2004; las especificaciones, la normativa y los modelos disponibles cambian según el mercado. Indica tu mercado en el contexto del vehículo y el asistente se ajustará.

### ¿Pueden estas habilidades consultar el historial o las llamadas a revisión de mi vehículo?

No. Las habilidades trabajan con la información que tú aportas. Obtén por tu cuenta los informes de historial, los datos de las bases de llamadas a revisión (por ejemplo, la NHTSA o la autoridad de tu país) y los boletines técnicos de servicio (TSB); después el asistente puede ayudarte a interpretarlos.

### ¿Puedo crear una lista de comprobación sin el navegador ni un servicio de IA?

Sí. [Un solo comando](./vehicle-brief-cli.es.md) (`scripts/vehicle_brief.mjs`) genera la misma lista de comprobación, o el mismo prompt para la IA, a partir de una copia de este repositorio. Necesita Node.js 22 o posterior y no hace llamadas de red; no interviene ningún servicio de IA ni clave de API. La salida está solo en inglés o japonés. No realiza una inspección ni comprueba si a un vehículo concreto le corresponde una llamada a revisión, y que una referencia coincida no demuestra un defecto, una reparación terminada ni la seguridad. Revisa el texto guardado antes de compartirlo.

## Contribuir

### Soy mecánico, no escritor. ¿Puedo contribuir igualmente?

Sí, y tu aportación es la más valiosa. Abre un issue que describa con palabras sencillas la inexactitud o el conocimiento que falta; un mantenedor u otro colaborador puede encargarse de la redacción.

### ¿Cómo propongo una habilidad nueva?

Abre primero un issue con el alcance y el público de la habilidad, y después sigue la [guía de redacción de habilidades](./skill-authoring-guide.md) (en inglés). Consulta la [hoja de ruta](../README.md#roadmap) (en inglés) para ver las habilidades ya previstas.

### ¿Por qué primero el inglés?

El inglés es el idioma común para contribuir. Las 20 habilidades tienen además README en japonés y en español. Consulta el [índice de habilidades](../skills/README.md) (en inglés) para ver la cobertura. Las correcciones de traducción son bienvenidas, y las preguntas y los informes también pueden escribirse en español.
