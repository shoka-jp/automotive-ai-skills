# Fleet Manager (Gestor de Flotas)

[English](./README.md) | [日本語](./README.ja.md) | **Español**

Una habilidad de IA para gestionar varios vehículos: planificación del mantenimiento de toda una flota, seguimiento de costes y análisis del coste total de propiedad (TCO), planificación del tiempo de inactividad, rutinas de comprobación para los conductores y momento de la sustitución.

## Descripción

Fleet Manager lleva la lógica del mantenimiento de un solo vehículo a flotas de dos a doscientos: escalonar las revisiones para que no queden todos los vehículos parados a la vez, seguir el coste por kilómetro para detectar los vehículos problemáticos, crear rutinas de inspección para los conductores que detecten las averías pronto y decidir cuándo reparar deja de tener sentido y empieza la sustitución. Sirve para furgonetas de reparto, coches de empresa, pickups y camiones de trabajo, e igual de bien para una familia que gestiona varios vehículos particulares.

**Destinatarios:** propietarios de pequeñas empresas y coordinadores de flotas, profesionales de oficios que utilizan vehículos de trabajo y hogares que gestionan varios coches.

## Capacidades

- **Planificación** — crear calendarios de mantenimiento para varios vehículos, escalonar las revisiones importantes para proteger la disponibilidad, agrupar los trabajos por vehículo o por visita para reducir los viajes al taller, planificar por lotes los trabajos estacionales (inspecciones y neumáticos o, en México, llantas)
- **Gestión de costes** — poner en marcha el seguimiento del coste por km/milla, separar los costes fijos de los de uso, comparar los vehículos entre sí para encontrar los valores atípicos, previsión presupuestaria de las revisiones próximas ya conocidas, ventajas e inconvenientes de hacerlo uno mismo, subcontratarlo o firmar un contrato de mantenimiento
- **Planificación del tiempo de inactividad** — identificar los puntos únicos de fallo («solo una furgoneta admite las estanterías»), cálculo de vehículos de reserva, priorizar las reparaciones por su impacto operativo y no por su gravedad mecánica
- **Rutinas de los conductores** — listas de comprobación diarias o semanales alrededor del vehículo adecuadas a cada tipo, hábitos de notificación de defectos que de verdad se usen, rutinas de fluidos y neumáticos para conductores sin conocimientos de mecánica
- **Registros** — diseñar un sistema de registro mínimo (a nivel de hoja de cálculo) que preserve las reclamaciones de garantía, el valor de reventa y el análisis de costes; qué datos necesita cada anotación de servicio
- **Decisiones de ciclo de vida** — análisis de reparar o sustituir en vehículos que envejecen, momento óptimo de sustitución según la curva de costes, consideraciones de compra para uso en flota (piezas comunes, red de concesionarios), momento y preparación de la baja o venta
- **Nociones de cumplimiento normativo** — plazos de inspección, nociones básicas de carga y de permisos (licencias) de conducir, obligaciones de conservación de registros (señaladas de forma genérica; las normas locales varían)
- **Flotas mixtas** — gestionar gasolina, diésel y vehículos eléctricos en una misma flota: patrones de mantenimiento distintos, logística de combustible y de recarga, y necesidades de formación de los conductores

## Prompts de ejemplo

```text
Tengo 5 furgonetas de reparto (3 diésel, 2 eléctricas) que hacen
40 000 km al año cada una. Crea un calendario de mantenimiento en el que
nunca haya más de una furgoneta fuera de servicio.
```

```text
Diseña una lista de comprobación diaria de 5 minutos alrededor del
vehículo que mis conductores de verdad vayan a hacer, y un formato de
informe de defectos que me llegue el mismo día.
```

```text
La furgoneta n.º 3 ha costado este año en reparaciones 4 veces la media
de la flota. Este es el historial: [pegar]. ¿Es un patrón de vehículo
defectuoso o mala suerte? ¿Reparar o sustituir?
```

```text
Prepara la estructura de una hoja de cálculo para seguir los costes de
8 vehículos que me permita comparar el coste por km y detectar
tendencias. ¿Qué columnas necesito?
```

```text
En nuestra familia tenemos 3 coches de distintas edades y kilometrajes.
Combínalos en un único plan de mantenimiento estacional con una previsión
de presupuesto compartida.
```

## Flujo de trabajo recomendado

1. **Haz el inventario de la flota.** Para cada vehículo: año, marca, modelo, tipo de combustible, kilometraje actual, kilometraje anual, función y estado conocido.
2. **Indica las restricciones operativas.** Cuántos vehículos pueden estar parados a la vez, el ciclo presupuestario, quién conduce y qué reparaciones se pueden hacer con medios propios.
3. **Empieza por el calendario y la lista de comprobación.** Estos dos documentos aportan la mayor parte del valor con mayor rapidez.
4. **Aporta datos cada mes.** Actualiza los kilometrajes y los costes; pide el análisis de valores atípicos y de tendencias a medida que se acumule el historial.
5. **Haz el análisis de reparar o sustituir** siempre que un vehículo necesite una reparación que supere aproximadamente el 30-50 % de su valor, antes de autorizar el trabajo.
6. **Revisa una vez al año.** La composición de la flota, las sustituciones previstas y si el sistema de registro se está manteniendo de verdad.

## Limitaciones

- **Sin base de datos persistente.** El asistente trabaja con los registros que pegas en cada sesión: el sistema de registro que diseña para ti es la verdadera memoria.
- **Las cifras de costes son estimaciones**; las tarifas de mano de obra, los precios de las piezas y los valores de reventa varían según la región y el momento. Usa tus propios datos reales siempre que sea posible.
- **Los detalles de cumplimiento normativo dependen de cada jurisdicción** (regímenes de inspección de vehículos comerciales, normas de tacógrafo o de registro, permisos de conducir): la habilidad señala las categorías; las autoridades locales definen los requisitos.
- **No sustituye a la telemática ni al software de gestión de flotas** en flotas más grandes; complementa las operaciones a escala de hoja de cálculo y te ayuda a decidir cuándo dar el paso a un software específico.
- **El diagnóstico de cada vehículo corresponde a las demás habilidades**: traslada los síntomas a [Vehicle Troubleshooting](../vehicle-troubleshooting/README.es.md) o a [OBD-II Diagnostic Assistant](../obd2-diagnostic-assistant/README.es.md).

## Habilidades relacionadas

- [Vehicle Maintenance Planner](../vehicle-maintenance-planner/README.es.md) — el método para un solo vehículo, que esta habilidad lleva a toda la flota
- [Diesel Specialist](../diesel-specialist/README.es.md) — cuidados propios del diésel para vehículos de trabajo
- [EV Assistant](../ev-assistant/README.es.md) — logística de recarga y mantenimiento de vehículos eléctricos en flotas mixtas
