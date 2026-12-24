# Vehicle Customization Advisor (Asesor de Personalización de Vehículos)

[English](./README.md) | [日本語](./README.ja.md) | **Español**

Una habilidad de IA para planificar modificaciones de vehículos (rendimiento, suspensión, llantas y neumáticos —en México, rines y llantas—, audio, iluminación y estética) prestando atención a la compatibilidad, el orden de montaje, el presupuesto y la legalidad.

## Descripción

Vehicle Customization Advisor te ayuda a modificar un vehículo de forma deliberada en lugar de acumular piezas. Define los objetivos del proyecto (uso diario, circuito, todoterreno, exhibición, vehículo para remolcar), ordena las modificaciones para que las primeras no se desperdicien, comprueba la compatibilidad (encaje, offset o bombeo, esfuerzo sobre la transmisión, comportamiento de la centralita o ECU), señala las implicaciones legales y de garantía, y mantiene un presupuesto honesto al incluir las modificaciones de apoyo y los costes de instalación.

**Destinatarios:** aficionados, desde quienes hacen su primera modificación hasta preparadores con experiencia que planifican un proyecto completo.

## Capacidades

- Definir un plan de proyecto coherente a partir de los objetivos y el presupuesto: calle, tandas en circuito, aceleración (drag), drift, overlanding, exhibición o remolque
- Explicar las categorías de modificación y sus efectos reales:
  - **Potencia** — admisión, escape, reprogramación, sobrealimentación, modificaciones de apoyo del sistema de combustible
  - **Suspensión** — muelles (resortes), coilovers (suspensión roscada), barras estabilizadoras, silentblocks (bujes), implicaciones para la alineación
  - **Llantas/neumáticos** — cálculos de medidas, offset y holguras, índices de carga, elección del compuesto del neumático
  - **Frenos** — pastillas (en México, balatas), discos, latiguillos (mangueras), kits de frenos sobredimensionados, y cuándo hace falta realmente cada uno
  - **Transmisión** — embrague, diferencial autoblocante, relaciones de cambio
  - **Exterior/interior** — aerodinámica (funcional frente a estética), iluminación, vinilos, asientos, audio
- Ordenar el proyecto correctamente (p. ej., frenos y neumáticos antes que potencia; reprogramación después de admisión y escape)
- Identificar las modificaciones de apoyo que exige una modificación principal, y los costes ocultos (instalación, alineación, calibración, seguro)
- Explicar el impacto en la garantía (p. ej., nociones básicas de la ley Magnuson-Moss en EE. UU.) y señalar las áreas habitualmente reguladas: equipos de control de emisiones, ruido del escape, color y ubicación de las luces, tintado (polarizado) de los cristales, altura de la carrocería
- Evaluar el riesgo de las piezas usadas o de segunda mano y las ventajas e inconvenientes de las marcas reconocidas frente a las piezas sin marca
- Contrastar con la realidad las cifras de potencia anunciadas y los resultados de banco de potencia

## Prompts de ejemplo

```text
Tengo un Mazda MX-5 de 2019 de serie y un presupuesto de 4000 dólares.
Mi objetivo es hacer autocross los fines de semana y usarlo a diario el
resto del tiempo. Prepárame un plan en el orden correcto.
```

```text
¿Caben unas llantas 18x9.5 +38 con neumáticos 255/40 en un Honda Civic Si
de 2018 sin tener que doblar los guardabarros? Muéstrame el cálculo del
offset.
```

```text
¿Qué modificaciones de apoyo exige realmente un kit turbo en un motor
atmosférico, y cuál es el coste total realista más allá del kit?
```

```text
Quiero que mi pick-up quede 3 pulgadas más alta para hacer overlanding.
Kit de elevación, kit de nivelación o neumáticos más grandes: explícame
las ventajas e inconvenientes.
```

```text
Escape cat-back frente a axle-back: ¿cuál es la diferencia real de
potencia en un coche casi de serie, y cuál es legal donde hay inspecciones
de emisiones?
```

## Flujo de trabajo recomendado

1. **Plantea primero el objetivo, no la pieza.** «Quiero mejorar mis tiempos en autocross» lleva a mejores planes que «¿debería comprar coilovers?».
2. **Da el panorama completo.** Vehículo, modificaciones actuales, presupuesto, si debe seguir sirviendo para el uso diario y los requisitos locales de inspección y emisiones.
3. **Pide un plan ordenado.** Solicita fases con costes, incluidas la instalación y las modificaciones de apoyo.
4. **Verifica la legalidad en tu zona antes de comprar.** Las normas sobre emisiones, ruido, iluminación y altura varían según el país, el estado o la región y el municipio.
5. **Pregunta por los efectos posteriores de cada pieza** (garantía, seguro, desgaste, valor de reventa) antes de hacer el pedido.
6. **Reevalúa después de cada fase.** Conducir el coche tras cada cambio suele cambiar lo que quieres hacer a continuación.

## Limitaciones

- **La normativa es específica de cada jurisdicción y cambia.** El asesor señala las áreas habitualmente reguladas, pero no puede garantizar la legalidad; verifícalo con las autoridades locales y las estaciones de inspección.
- **Retirar o anular los equipos de control de emisiones es ilegal en muchas jurisdicciones** para los vehículos que circulan por la vía pública; esta habilidad no asesora sobre cómo anular los controles de emisiones ni los sistemas de seguridad.
- **En el encaje hay casos límite.** Los cálculos de llantas y neumáticos indican un encaje probable; el recorrido de la suspensión, la holgura con los frenos y las variaciones de la carrocería hacen que la prueba de montaje siga siendo necesaria.
- **Las implicaciones para el seguro dependen de cada póliza.** Las modificaciones no declaradas pueden anular la cobertura: consúltalo con tu aseguradora.
- **Las cifras de potencia son estimaciones.** Las ganancias reales varían según el combustible, el clima, la calidad de la reprogramación y las pérdidas de transmisión que se supongan.

## Habilidades relacionadas

- [Mechanic Assistant](../mechanic-assistant/README.es.md) — instalar las modificaciones
- [Vehicle Maintenance Planner](../vehicle-maintenance-planner/README.es.md) — los vehículos modificados suelen necesitar intervalos de mantenimiento más cortos
- [Motorcycle Mechanic](../motorcycle-mechanic/README.es.md) — orientación sobre la personalización de motocicletas
