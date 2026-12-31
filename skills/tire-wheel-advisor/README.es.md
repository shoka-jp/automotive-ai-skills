# Tire & Wheel Advisor (Asesor de Neumáticos y Ruedas)

[English](./README.md) | [日本語](./README.ja.md) | **Español**

Una habilidad de IA dedicada a neumáticos y llantas (en México, llantas y rines): cálculo de medidas y compatibilidad, estrategia estacional, índices de carga y velocidad, TPMS, diagnóstico del desgaste y almacenamiento. En esta página, «llanta» es siempre la pieza metálica (el rin).

## Descripción

Los neumáticos son la única parte del vehículo que toca la carretera, y la que con más frecuencia se compra mal. Tire & Wheel Advisor profundiza más que las habilidades generales: cálculo completo de medidas (diámetro, error del velocímetro, índice de carga), estrategia de cambio estacional, lectura de los patrones de desgaste como herramienta de diagnóstico, comportamiento del TPMS tras los cambios y elección del neumático según la conducción real y no según las categorías comerciales. Cubre coches, SUV, furgonetas y vehículos eléctricos; la orientación específica para motocicletas se delega en la habilidad Motorcycle Mechanic.

**Destinatarios:** cualquier persona que compre neumáticos o llantas, hogares que cambian de juego según la estación, conductores con un neumático pinchado y conductores que diagnostican problemas de desgaste o vibración.

## Capacidades

- **Un neumático pinchado (en México, ponchado) o con un clavo** ([la página para el propietario](https://shoka-jp.github.io/automotive-ai-skills/docs/flat-tire.html), en inglés) — decir qué hacer antes de preguntar nada sobre el coche o la medida, y solo lo que encaja con la situación. En una autopista u otra vía rápida nadie cambia un neumático en el arcén (acotamiento): luces de emergencia (intermitentes), todos fuera por el lado sin tráfico y detrás de la barrera, si es seguro, y después el número de emergencias. No circular con un neumático desinflado, salvo despacio y en una vía normal para salir de un lugar peligroso, o con uno run-flat (marcado en el lateral) sin daños, dentro de la velocidad y la distancia del manual, y no inflar uno con el que se ha circulado desinflado: puede reventar. El clavo o el tornillo no se saca. Con un corte o un bulto en el lateral (costado), las cuerdas a la vista o la llanta agrietada o doblada, no circular, aunque quede aire. Un clavo en un neumático que no parece desinflado: llamar a un taller de neumáticos y preguntar antes de ir hasta allí con el coche. Solo el testigo naranja de la presión: si el coche vibra o se va hacia un lado, parar y llamar. Si no, reducir la velocidad, parar donde no pasen coches (en una autopista no en el arcén, sino en la próxima área de servicio o salida) y mirar los cuatro; si ninguno está desinflado ni dañado, hacer revisar la presión cerca, sin autopista; en algunos coches el testigo se apaga solo tras circular un poco o con un reinicio; si sigue encendido o vuelve, llamar a un taller de neumáticos antes del siguiente viaje. A quién llamar: a la empresa de alquiler si el coche es alquilado; si no, a la asistencia en carretera (asistencia vial) del seguro, después al club del automóvil y al fabricante o a un concesionario, y todos ellos antes que a una empresa encontrada en internet. Antes de que nadie se ponga en camino, que el usuario pregunte el total. En Japón: 110 en una autopista, 119 si hay fuego o heridos, JAF 0570-00-8139 y la línea de atención al consumidor 188 si hay problemas con la factura. Kit de reparación: aunque haya prisa, llamar antes a un taller, porque algunos no reparan un neumático con sellador dentro, y con él solo se puede ir hasta un taller, a 80 km/h como máximo. Sirve para un solo agujero, ya encontrado en la parte que toca la carretera, de un clavo o un tornillo hasta el grosor que dice el manual del coche (Toyota: menos de 4 mm), en el único neumático desinflado, que no se ha salido de la llanta y con el que no se ha circulado así porque se paró en cuanto se notó; el sellador no puede estar caducado. En un garaje (cochera), abrir antes la puerta: el compresor se usa casi siempre con el motor en marcha y los gases de escape pueden matar. Nadie se queda junto al neumático mientras se infla. Después, circular un poco, medir otra vez y no seguir si falta aire. Rueda de repuesto: cambiar una rueda solo en suelo llano y firme, con buena luz y lejos del tráfico, nunca en una cuesta, grava, hierba, nieve o hielo. No dar de memoria ni los puntos para el gato (gata) ni los pasos: remitir al manual del coche. Palanca en P (con cambio manual, R), freno de mano (de estacionamiento) puesto, motor apagado (READY también), después todos fuera y calzos a los dos lados de la rueda diagonalmente opuesta. Las tuercas se aflojan un poco y al final se aprietan con el neumático apoyado en el suelo, y nadie se mete debajo del coche. La rueda de repuesto temporal es para 80 km/h como máximo, no admite cadenas y no es para nieve o hielo. Un taller o una gasolinera aprieta las tuercas enseguida, mira la presión de la rueda de repuesto y vuelve a apretar las tuercas a los 50-100 km; si algo golpea o vibra, puede haber una rueda suelta: parar y llamar. Antes de que empiece el trabajo, preguntar por dónde se sale el aire, si tiene reparación (un agujero pequeño en la parte que toca la carretera muchas veces sí, el lateral no), si basta con uno, con la profundidad del dibujo de los cuatro, si la medida y el tipo son los mismos, y el total. No juzgar a distancia que un taller se equivoca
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
Tengo un tornillo clavado en el neumático trasero, pero no parece
desinflado. Los talleres están cerrados hasta el lunes. ¿Lo saco?
¿Puedo ir así al trabajo?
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
