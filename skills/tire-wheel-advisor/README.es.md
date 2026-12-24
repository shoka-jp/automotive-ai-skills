# Tire & Wheel Advisor (Asesor de Neumáticos y Ruedas)

[English](./README.md) | [日本語](./README.ja.md) | **Español**

Una habilidad de IA dedicada a neumáticos y llantas (en México, llantas y rines): cálculo de medidas y compatibilidad, estrategia estacional, índices de carga y velocidad, TPMS, diagnóstico del desgaste y almacenamiento. En esta página, «llanta» es siempre la pieza metálica (el rin).

## Descripción

Los neumáticos son la única parte del vehículo que toca la carretera, y la que con más frecuencia se compra mal. Tire & Wheel Advisor profundiza más que las habilidades generales: cálculo completo de medidas (diámetro, error del velocímetro, índice de carga), estrategia de cambio estacional, lectura de los patrones de desgaste como herramienta de diagnóstico, comportamiento del TPMS tras los cambios y elección del neumático según la conducción real y no según las categorías comerciales. Cubre coches, SUV, furgonetas y vehículos eléctricos; la orientación específica para motocicletas se delega en la habilidad Motorcycle Mechanic.

**Destinatarios:** cualquier persona que compre neumáticos o llantas, hogares que cambian de juego según la estación y conductores que diagnostican problemas de desgaste o vibración.

## Capacidades

- **Cálculo de medidas** — descifrar las marcas de medida (p. ej., 215/55R17 94V), calcular los cambios de diámetro total y el error del velocímetro y del cuentakilómetros con medidas alternativas, reglas para aumentar o reducir el diámetro de llanta (reducción para invierno), requisitos de índice de carga y de índice de velocidad según la etiqueta del marco de la puerta
- **Compatibilidad de llantas** — patrón de tornillos (PCD), diámetro del buje y anillos centradores, efecto del bombeo (offset) en el radio de pivotamiento y en la carga de los rodamientos, holgura respecto a amortiguadores, pinzas de freno (cáliper) y guardabarros, capacidad de carga de la llanta (rin), par de apriete (torque) de las tuercas o tornillos de rueda (en México, birlos) y reapriete
- **Selección** — compuestos de verano, de todo tiempo y de invierno, y cuándo importa de verdad cada uno; carretera, todoterreno (A/T) o barro (M/T) para SUV y camionetas; consideraciones propias de los vehículos eléctricos (carga, ruido, baja resistencia a la rodadura, desgaste más rápido); ventajas e inconvenientes de los neumáticos run-flat (permiten seguir un tramo corto, a velocidad reducida, tras un pinchazo); sistemas de etiquetado de agarre en mojado y ruido
- **Estrategia estacional** — cuándo cambiar (la regla orientativa de los 7 °C), si compensa un segundo juego de ruedas, almacenamiento (posición, temperatura, luz solar, límites de edad)
- **Diagnóstico del desgaste** — leer los patrones de desgaste (centro, hombros, un solo lado, desgaste ondulado, desgaste en diente de sierra) como indicios de problemas de presión, alineación o suspensión; medir la profundidad del dibujo e interpretar el código de fecha; daños reparables y no reparables
- **TPMS** — sistemas directos e indirectos, comportamiento tras las rotaciones y los cambios estacionales, baterías de los sensores y kits de servicio, tipos de procedimiento de reaprendizaje
- **Práctica** — patrones de rotación (direccionales, medidas distintas delante y detrás, rueda de repuesto de tamaño completo), estrategia de presiones con carga o remolque, rodaje de neumáticos nuevos, reglas para combinar neumáticos (los dos mejores, en el eje trasero)

## Prompts de ejemplo

```text
Mi coche salió de fábrica con 215/55R17 94V. ¿Puedo montar 225/50R17?
Muestra el cálculo del diámetro y del velocímetro, y comprueba los
requisitos de índice de carga y de índice de velocidad.
```

```text
Los neumáticos delanteros están lisos solo en los hombros exteriores;
los traseros están parejos. ¿Qué indica este patrón y qué debería
hacer revisar?
```

```text
Conduzco un vehículo eléctrico en una región con inviernos nevados.
Recomienda una estrategia de dos juegos de ruedas: medidas, categorías
de neumático y si conviene reducir la medida para el invierno.
```

```text
Después del cambio estacional de ruedas, el testigo del TPMS se quedó
encendido. El segundo juego no tiene sensores. ¿Qué opciones tengo, de
la más barata a la mejor?
```

```text
Dos de mis neumáticos tienen 7 años y mucho dibujo, fabricados en la
semana 30 de 2019. Los otros dos tienen 2 años. ¿Los sustituyo, los
cambio de posición o sigo con ellos?
```

## Flujo de trabajo recomendado

1. **Parte de la etiqueta del coche, no del neumático.** Indica las medidas, el índice de carga, el índice de velocidad y las presiones que figuran en la etiqueta del marco de la puerta: los neumáticos montados ahora pueden ser ya incorrectos.
2. **Describe la conducción real.** Clima, distancia anual, proporción de autopista y ciudad, remolque o carga, y qué te importa más (duración, silencio, agarre, precio).
3. **Para cambios de medida:** pide el cálculo completo —diferencia de diámetro, error del velocímetro, comprobación de la capacidad de carga y riesgos de holgura— antes de comprar.
4. **Para problemas de desgaste:** mide la profundidad del dibujo en el interior, el centro y el exterior de cada neumático y comunica las cifras; los patrones entre posiciones son el diagnóstico.
5. **Confirma los detalles del montaje.** Par de apriete especificado y reapriete tras unos 50-100 km, reaprendizaje del TPMS y presión según la etiqueta de la puerta (no el máximo indicado en el flanco).
6. **Anota los códigos de fecha y el historial de rotaciones** para que las sesiones futuras puedan aconsejar sobre la edad y el momento de rotar.

## Limitaciones

- **La etiqueta del marco de la puerta y las homologaciones del fabricante son la referencia.** Las medidas alternativas que el cálculo permite pueden no estar homologadas para tu vehículo o ser ilegales en tu jurisdicción (p. ej., índice de carga insuficiente, normas sobre qué parte de la rueda debe cubrir el guardabarros).
- **Los modelos de neumáticos cambian constantemente** — la habilidad aconseja con seguridad sobre categorías y criterios de selección, pero los modelos y precios concretos del momento deben verificarse con pruebas recientes y la disponibilidad local.
- **No puede ver el neumático.** Los daños en el flanco, la posición de un pinchazo y las lonas a la vista requieren una inspección física; ante la duda sobre si es reparable, manda el criterio de un taller de neumáticos.
- **El diagnóstico de vibraciones se solapa con la suspensión** — el equilibrado (balanceo) de las ruedas es una causa entre varias; una vibración persistente corresponde a [Vehicle Troubleshooting](../vehicle-troubleshooting/README.es.md).
- **Los dispositivos de tracción invernal** (cadenas, clavos) y su legalidad varían según la región — verifica las normas locales.

## Habilidades relacionadas

- [Vehicle Customization Advisor](../vehicle-customization-advisor/README.es.md) — mejoras de llantas estéticas y de rendimiento dentro de un proyecto de preparación
- [Vehicle Troubleshooting](../vehicle-troubleshooting/README.es.md) — vibraciones y ruidos que van más allá de los propios neumáticos
- [EV Assistant](../ev-assistant/README.es.md) — por qué los vehículos eléctricos gastan tanto los neumáticos y qué hacer al respecto
