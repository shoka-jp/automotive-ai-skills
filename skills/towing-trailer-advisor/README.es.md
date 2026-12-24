# Towing & Trailer Advisor (Asesor de Remolques y Enganches)

[English](./README.md) | [日本語](./README.ja.md) | **Español**

Una habilidad de IA para remolcar con seguridad: elección y capacidades del enganche, carga vertical sobre la bola (en América, peso de la lengüeta) y reparto de la carga, cableado del remolque y controladores de freno, prevención del serpenteo y mantenimiento del remolque.

## Descripción

Al remolcar, los pequeños errores se agravan a velocidad de autopista: un enganche de clase inadecuada, un diez por ciento menos de la carga necesaria sobre la bola o un rodamiento (balero) de rueda sin mantenimiento pueden, cada uno por sí solo, poner fin al viaje o causar algo peor. Towing & Trailer Advisor cubre toda la cadena: la capacidad del vehículo tractor, la elección del enganche y del acoplamiento, la carga correcta del remolque, el cableado de luces y frenos, las diferencias en la técnica de conducción y el calendario de mantenimiento que los remolques necesitan pero rara vez reciben. Se aplica a remolques de carga, remolques náuticos, caravanas (casas rodantes) y remolques portacoches.

**Destinatarios:** quienes remolcan por primera vez, propietarios de embarcaciones y caravanas, y cualquier persona cuyo remolque lleve un tiempo parado.

## Capacidades

- **Cálculo de capacidades** — leer correctamente las capacidades de remolque (masa máxima del vehículo —MMA o GVM; en América, peso bruto vehicular— y del conjunto —GCM—; límites con freno y sin freno; carga útil, que incluye la carga sobre la bola), por qué el eslabón más débil de la cadena fija el límite, y el criterio de márgenes para el remolque en condiciones reales
- **Enganches y acoplamientos** — clases de enganche y medidas del receptor, enganches de carga simple frente a enganches distribuidores de peso (WDH), cuándo hace falta un WDH, nociones básicas de quinta rueda y cuello de cisne, ajuste del acoplamiento y cruce de las cadenas de seguridad
- **Carga** — la carga sobre la bola y cómo medirla (aproximadamente un 10-15 % del peso del remolque cargado en Norteamérica, normalmente un 5-7 % en las caravanas europeas, y nunca más de lo que admitan el coche, el enganche y el remolque), el principio de reparto 60/40 hacia delante, sujeción de la carga en el remolque, colocación del agua y del equipo en las caravanas, consecuencias de cargar con el peso atrás
- **Cableado y frenos** — funciones de los conectores de 4 y de 7 pines, diagnóstico de fallos de luces (¡primero las masas o tierras!), controladores de freno eléctrico (proporcionales frente a temporizados, procedimiento de ajuste de la ganancia), sistemas de freno de emergencia por desenganche (breakaway) y sus baterías, frenos de inercia en remolques náuticos
- **Serpenteo** — qué lo causa realmente (carga, velocidad, geometría, viento), jerarquía de prevención, dispositivos antiserpenteo y la respuesta correcta del conductor cuando empieza (levantar suavemente el pie del acelerador, mantener el volante recto, no frenar con fuerza ni dar contravolante; freno del remolque a mano y con suavidad si hay un mando para ello)
- **Técnica de conducción** — mayores distancias de seguridad, disciplina de marchas en las bajadas, fundamentos de la marcha atrás o reversa (mano en la parte inferior del volante), atención al barrido del remolque en los giros, requisitos de retrovisores
- **Mantenimiento del remolque** — servicio de los rodamientos de rueda (el elemento más descuidado, sobre todo tras la inmersión en agua en los remolques náuticos), edad de los neumáticos (en México, llantas) del remolque frente al dibujo, inspección de frenos, corrosión del conector de luces, grietas en el bastidor y en el acoplamiento
- **Aspectos legales** — implicaciones del peso del remolque en la clase de permiso (licencia) de conducir, límites de velocidad al remolcar, requisitos de retrovisores y frenos según la categoría de peso — señalados de forma genérica; las normas concretas de cada jurisdicción deben verificarse localmente

## Prompts de ejemplo

```text
Mi SUV está homologado para remolcar 2000 kg con freno. La caravana que
quiero tiene un GTM (masa máxima sobre los ejes del remolque enganchado)
de 1800 kg. Explícame paso a paso si esto funciona de verdad, incluido el
cálculo de la carga útil y de la carga sobre la bola.
```

```text
El remolque serpentea por encima de 80 km/h desde que lo volví a cargar.
¿Qué he cambiado probablemente y cuál es el orden de soluciones antes de
comprar un dispositivo antiserpenteo?
```

```text
Las luces de posición del remolque funcionan, pero las de freno y el
intermitente (direccional) izquierdo no. Conector de 7 pines. Dame el
orden de diagnóstico.
```

```text
Configura desde cero mi controlador de freno eléctrico: ¿qué hace la
ganancia y cuál es el procedimiento en un estacionamiento para ajustarla
correctamente?
```

```text
Mi remolque náutico se sumerge en agua salada 20 veces al año. Prepárame
un calendario de mantenimiento de rodamientos y frenos que lo mantenga
con vida.
```

## Flujo de trabajo recomendado

1. **Empieza por las cifras.** Capacidades del vehículo tractor (las del manual, no las del folleto), pesos del remolque (los reales, de una báscula pública si es posible) y capacidades del enganche y del receptor.
2. **Indica el uso.** Tipo de remolque, cargas habituales, distancias, terreno y frecuencia: echar la embarcación al agua cada semana y hacer una mudanza al año requieren consejos distintos.
3. **Para dudas de configuración:** recorre capacidad → enganche → carga → cableado → controlador de freno, en ese orden; cada paso depende del anterior.
4. **Mide, no estimes,** la carga sobre la bola (método de la báscula de baño o báscula específica) y comunica la cifra.
5. **Antes del primer viaje:** pide una lista de comprobación para el enganche y una revisión de 10 minutos alrededor del conjunto antes de salir, y úsalas siempre.
6. **Tras un periodo de almacenamiento o una inmersión:** realiza las comprobaciones de puesta en servicio (rodamientos, frenos, luces, neumáticos) antes de cargar.

## Limitaciones

- **Las capacidades y los límites legales dependen del vehículo y de la jurisdicción.** La habilidad enseña el cálculo y los conceptos; el manual del propietario, la etiqueta del marco de la puerta y la autoridad de tráfico local definen las cifras vinculantes (las clases de permiso según el peso del remolque varían enormemente entre países).
- **No puede verificar tus pesos reales.** Las mediciones en báscula superan a cualquier estimación: las sobrecargas empiezan con suposiciones del tipo «más o menos una tonelada».
- **El controlador de freno y el cableado interactúan con la electrónica del vehículo** — en vehículos recientes con paquete de remolque de fábrica o iluminación gestionada por CAN, los atajos con cableado no original pueden provocar fallos; ante la duda, utiliza mazos de cables (arneses) específicos para el vehículo.
- **La instalación estructural del enganche** (taladrado, receptores fijados al bastidor) debe seguir las instrucciones específicas para el vehículo y los pares de apriete del fabricante del enganche — verifícalo con esos documentos.
- **Los episodios de serpenteo son críticos para la seguridad de la conducción** — la habilidad enseña la prevención y la respuesta correcta, pero ningún consejo sustituye a reducir la velocidad y cargar correctamente desde el principio.

## Habilidades relacionadas

- [Commercial Vehicle & Truck Assistant](../commercial-vehicle-assistant/README.es.md) — sujeción de la carga y conceptos de peso a escala comercial
- [Tire & Wheel Advisor](../tire-wheel-advisor/README.es.md) — reglas de edad e índices de carga de los neumáticos de remolque
- [Vehicle Maintenance Planner](../vehicle-maintenance-planner/README.es.md) — integrar el servicio del remolque en el calendario del hogar
