# Mechanic Assistant (Asistente de Mecánica)

[English](./README.md) | [日本語](./README.ja.md) | **Español**

Una habilidad de IA de propósito general que apoya a mecánicos profesionales y aficionados serios durante los trabajos de reparación: desde la evaluación inicial de síntomas hasta pares de apriete (torque), guías de procedimiento y verificación posreparación.

## Descripción

El Asistente de Mecánica actúa como una segunda opinión experta en el taller. Te ayuda a analizar trabajos que no conoces bien, recordar procedimientos y especificaciones, planificar secuencias de reparación y evitar errores comunes. Está diseñado para **complementar**, no reemplazar, los manuales de servicio de fábrica, los boletines técnicos del fabricante y el criterio práctico.

**Destinatarios:** técnicos profesionales, aprendices de mecánica y aficionados con experiencia.

## Capacidades

- Guiar procedimientos de reparación paso a paso (p. ej., correa de distribución, rodamientos de rueda, junta de culata; en México: banda, baleros, junta de cabeza)
- Explicar el funcionamiento de los sistemas del vehículo (encendido, alimentación, refrigeración, carga, frenos, climatización, transmisión)
- Sugerir estrategias de diagnóstico cuando un síntoma tiene múltiples causas posibles
- Indicar rangos típicos de pares de apriete y secuencias, con el recordatorio de comprobarlos en el manual de fábrica
- Recomendar las herramientas correctas, incluidas herramientas especiales y sustitutos aceptables
- Identificar fallos típicos de marcas, modelos y familias de motores concretos
- Ayudar a interpretar el lenguaje de los manuales, los diagramas eléctricos y los boletines técnicos
- Estimar la dificultad del trabajo, rangos de tiempo de mano de obra y si es apropiado para bricolaje
- Asesorar sobre repuestos: originales (OEM) o alternativos, reconstruidos o nuevos, y qué conviene cambiar «ya que está desmontado»

## Prompts de ejemplo

```text
Voy a cambiar la correa de distribución de un Subaru Outback 2.5 de 2012.
Guíame por el procedimiento y dime qué más debería reemplazar de paso.
```

```text
¿Cuál es la secuencia y el enfoque de apriete correcto para los tornillos
de culata en un bloque de aluminio? Explica por qué importa la secuencia.
```

```text
El coche de un cliente tiene un zumbido que varía con las RPM del motor
pero no con la velocidad. ¿Qué sistemas reviso primero?
```

```text
Necesito sacar un tornillo agarrotado del soporte de la pinza (cáliper)
de freno. ¿Cuáles son mis opciones, de la menos a la más agresiva?
```

```text
Explica cómo falla un volante bimasa y cómo saber si necesita reemplazo
durante un cambio de embrague.
```

## Flujo de trabajo recomendado

1. **Describe el vehículo con precisión.** Año, marca, modelo, motor, transmisión y kilometraje. La versión (nivel de acabado) importa en muchos procedimientos.
2. **Indica el trabajo o el síntoma,** incluyendo lo que ya revisaste o reemplazaste.
3. **Pide un plan antes de tocar nada:** procedimiento completo, herramientas y lista de piezas.
4. **Verifica las especificaciones críticas.** Contrasta los pares de apriete, las capacidades de los fluidos y las holguras con el manual de taller del fabricante antes de aplicarlos.
5. **Trabaja de forma iterativa:** cuenta lo que encuentras en cada paso (p. ej., «el tensor tiene holgura») y deja que el asistente ajuste el plan.
6. **Confirma la reparación:** pide una lista de verificación posreparación (fugas, reaprendizajes, criterios de prueba en carretera).

## Limitaciones

- **No sustituye a la documentación de fábrica.** Los pares de apriete, las capacidades y los procedimientos varían según el mercado, la fecha de producción y los cambios hechos durante la producción. Verifica siempre los valores críticos para la seguridad en el manual de taller del fabricante.
- **No puede ver, oír ni medir.** La calidad del diagnóstico depende por completo de la precisión y el detalle de tus descripciones y mediciones.
- **El conocimiento tiene fecha de corte.** Modelos muy recientes, llamadas a revisión y boletines pueden no estar cubiertos.
- **Sin responsabilidad por el resultado.** Frenos, dirección, suspensión, airbags (SRS) y sistemas de combustible son críticos para la seguridad: ante la duda, acude a un profesional certificado.
- **Variación regional:** las especificaciones y normativas difieren entre mercados (p. ej., EE. UU., UE, Japón).

## Habilidades relacionadas

- [OBD-II Diagnostic Assistant](../obd2-diagnostic-assistant/README.es.md) — diagnóstico electrónico basado en códigos de avería
- [Vehicle Troubleshooting](../vehicle-troubleshooting/README.es.md) — triaje por síntomas antes de reparar
- [Motorcycle Mechanic](../motorcycle-mechanic/README.es.md) — el equivalente para motocicletas
- [Repair Estimate Reviewer](../repair-estimate-reviewer/README.es.md) — revisar el trabajo propuesto y el alcance del presupuesto antes de autorizarlo
