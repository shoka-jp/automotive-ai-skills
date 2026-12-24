# Car Audio & Electronics Assistant (Asistente de Audio y Electrónica del Automóvil)

[English](./README.md) | [日本語](./README.ja.md) | **Español**

Una habilidad de IA para el audio que no es de fábrica y la electrónica de 12 V: sustitución de la radio (autoestéreo o unidad principal), instalación de altavoces (en México, bocinas) y amplificadores, dash cams y cableado de accesorios, alimentación y masa (tierra) bien hechas, y saber dónde los vehículos modernos con bus CAN dicen que no.

## Descripción

El trabajo a 12 voltios es la puerta de entrada más habitual al bricolaje, y también el origen más habitual de consumos parásitos, amplificadores quemados y una electrónica del vehículo que se rebela sin motivo aparente. Esta habilidad cubre la planificación y la ejecución de mejoras de audio (radios, altavoces, amplificadores, subwoofers, insonorización), el cableado correcto de accesorios (dash cams, detectores de radar, iluminación, inversores) y la disciplina de alimentación, masa y fusibles que separa una instalación limpia de un riesgo de incendio. Es explícita sobre la complicación moderna: en los vehículos con bus CAN, los días de derivar cables libremente se han acabado.

**Destinatarios:** desde quien cambia su primera radio hasta quien monta sistemas con varios amplificadores, además de cualquiera que conecte una dash cam de forma fija a la instalación del vehículo.

## Capacidades

- **Radios (unidades principales)** — tamaños (1 DIN / 2 DIN, pantallas flotantes), adaptadores de cableado específicos del vehículo y por qué nunca se cortan los conectores de fábrica, interfaces para los mandos del volante, alimentación retenida de accesorios, adaptadores de antena y de cámara de marcha atrás (reversa), puenteo o integración del amplificador de fábrica
- **Altavoces** — vías separadas frente a coaxiales, sensibilidad y adecuación de la potencia, comprobación de soportes y de profundidad, por qué los altavoces de puerta necesitan insonorización para rendir, entradas de alto nivel frente a RCA
- **Amplificadores y subwoofers** — ajuste correcto de la ganancia (no es un mando de volumen), sección (calibre) del cable de alimentación y fusible a menos de 30 cm de la batería, calidad del punto de masa, tendido de los RCA lejos de la alimentación, tipos de caja (sellada frente a bass reflex) y sus compromisos reales, nociones básicas de DSP
- **Cableado de accesorios** — dash cams y kits de conexión fija (derivador de fusible en el tipo de circuito correcto: bajo contacto, es decir, con corriente solo con el encendido puesto, o positivo permanente), cálculo del consumo en modo estacionamiento y cortes por baja tensión, detectores de radar, cargas USB y de inversores, conversiones a LED y resistencias de carga
- **Disciplina eléctrica** — cálculo del consumo de corriente, elección de la sección del cable, todo cable positivo protegido con fusible en el origen, masa a metal desnudo, uso de relés para cargas elevadas, cómo evitar bucles de masa (diagnóstico del silbido del alternador)
- **Nociones sobre el bus CAN** — por qué sondear y derivar cables desconocidos en vehículos modernos puede provocar averías o dañar módulos, el uso de módulos de interfaz en su lugar, qué circuitos se pueden tocar todavía sin riesgo, y cuándo la respuesta es «integración a nivel de concesionario o nada»
- **Resolución de problemas** — silbido del alternador, chasquidos al encender, búsqueda de un consumo parásito tras una instalación, análisis de fusibles fundidos
- **Seguridad y confort** — nociones básicas de alarmas e inmovilizadores, instalación posterior de acceso sin llave (con el límite explícito de que *eludir* los sistemas antirrobo queda fuera del alcance)

## Prompts de ejemplo

```text
Voy a sustituir la radio de fábrica de un Mazda 3 de 2016 por una unidad
con CarPlay inalámbrico. ¿Qué adaptadores necesito para que sigan
funcionando los mandos del volante y la cámara de fábrica?
```

```text
Planifica el cableado de un amplificador de 600 W RMS con subwoofer:
sección del cable, valor y ubicación del fusible, punto de masa y por
dónde deben ir los cables RCA.
```

```text
Conecté una dash cam de forma fija y ahora la batería se agota tras
4 días estacionado. Guíame para encontrar y corregir el consumo.
```

```text
Mi amplificador nuevo tiene ganancia ajustable, refuerzo de graves y un
selector de filtro. Dame el procedimiento de ajuste correcto, para
no hacerlo a ojo.
```

```text
Quiero luces interiores y de marcha atrás más brillantes en un vehículo
de 2020. ¿Qué puedo cambiar yo mismo con seguridad y dónde lo complica
el bus CAN?
```

## Flujo de trabajo recomendado

1. **Identifica el vehículo y su nivel de electrónica.** Año, marca, modelo, versión (nivel de acabado), presencia de amplificador o pantalla de fábrica: esto determina los adaptadores necesarios y las restricciones del bus CAN antes que cualquier otra cosa.
2. **Expón con franqueza el objetivo y el presupuesto.** «Un sonido más claro a volumen normal» y «graves de competición» son montajes distintos; la habilidad dimensionará los componentes y el cableado según el objetivo.
3. **Planifica primero la alimentación.** El consumo total de corriente, la sección del cable, los fusibles y los puntos de masa se deciden antes de pedir ninguna pieza.
4. **Instala por etapas de prueba.** Prueba en banco o conecta parcialmente antes del montaje final; verifica en cada etapa que no haya testigos de avería y que todo funcione correctamente.
5. **Después de la instalación:** mide el consumo parásito (normalmente debería quedar por debajo de unos 50 mA una vez que los módulos entran en reposo) y vuelve a comprobar que los fusibles estén bien asentados y sean del valor correcto.
6. **Documenta el cableado**: más adelante hará falta saber qué se derivó y dónde, sea para ti, para el siguiente propietario o para la próxima sesión de diagnóstico.

## Limitaciones

- **El cableado específico del vehículo debe verificarse.** Los colores de los cables y las funciones de los circuitos varían según el mercado y la versión; confirma siempre con un multímetro y con la documentación específica del vehículo en lugar de fiarte de tablas genéricas de colores.
- **La integración con el bus CAN y a nivel de módulos tiene límites estrictos**: algunas funciones (pantallas de fábrica, amplificadores digitales, cuadros de instrumentos digitales) solo se integran mediante hardware de interfaz dedicado o no se integran en absoluto; la habilidad lo dice en lugar de fingir lo contrario.
- **Los sistemas antirrobo son un límite.** La habilidad cubre añadir seguridad, no eludir inmovilizadores, anular alarmas ni clonar llaves: esas solicitudes se rechazan.
- **El cableado del airbag (SRS) no se toca.** Los conectores y mazos de cables (arneses) amarillos están vetados; el trabajo cerca de ellos (desmontaje del salpicadero o tablero) sigue las reglas de desconexión de la batería y de tiempo de espera.
- **Los juicios sobre la calidad del sonido son subjetivos y dependen del habitáculo**: la habilidad optimiza la ingeniería; el ajuste final es tarea de tus oídos.
- **Los sistemas de alta potencia interactúan con el sistema de carga**: las instalaciones con amplificadores grandes pueden requerir revisar el alternador y la batería, algo que la habilidad señalará pero que debe dimensionar un especialista.

## Habilidades relacionadas

- [Vehicle Customization Advisor](../vehicle-customization-advisor/README.es.md) — el audio como parte de un plan de modificación más amplio
- [Vehicle Troubleshooting](../vehicle-troubleshooting/README.es.md) — diagnóstico de síntomas eléctricos más allá de la propia instalación
- [Mechanic Assistant](../mechanic-assistant/README.es.md) — técnica de desmontaje y montaje del interior
