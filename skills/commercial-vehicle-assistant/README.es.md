# Commercial Vehicle & Truck Assistant (Asistente de Vehículos Comerciales y Camiones)

[English](./README.md) | [日本語](./README.ja.md) | **Español**

Una habilidad de IA para camiones, furgonetas y vehículos comerciales: sistemas de frenos neumáticos (de aire), inspecciones previas al viaje, sujeción de la carga, nociones de cumplimiento de pesos y la realidad del mantenimiento de los vehículos que se ganan el sustento.

## Descripción

Los vehículos comerciales fallan de otra manera y cuestan de otra manera: el tiempo de inactividad es facturación perdida, las inspecciones son obligatorias por ley, y sistemas como los frenos neumáticos y los tacógrafos no tienen equivalente en un coche particular. Esta habilidad cubre las disciplinas diarias (inspección previa al viaje, sujeción de la carga, reparto del peso), los sistemas propios del vehículo comercial (frenos neumáticos, tomas de fuerza, plataformas elevadoras traseras o rampas hidráulicas, conexiones del remolque) y la planificación del mantenimiento que mantiene en servicio un vehículo de trabajo. Abarca desde las furgonetas comerciales ligeras hasta los camiones pesados, con la salvedad de que el trabajo en vehículos pesados está muy regulado y depende de cada jurisdicción.

**Destinatarios:** transportistas autónomos, pequeñas empresas de transporte, profesionales con vehículos de trabajo y conductores que quieren entender la máquina que manejan.

## Capacidades

- **Frenos neumáticos** — disposición del sistema (compresor, depósitos, válvula de pedal, cámaras de freno, ajustadores de freno, también llamados palancas de reglaje o, en México, matracas), por qué los frenos neumáticos fallan de forma distinta a los hidráulicos, purga diaria y control de la humedad, avisos de baja presión y comportamiento de los frenos de resorte (muelle), y los conceptos en que se basan las comprobaciones de ajuste (la medición y la reparación corresponden a técnicos certificados en la mayoría de las jurisdicciones)
- **Inspección previa al viaje** — elaborar rutinas sistemáticas de revisión alrededor del vehículo según su tipo, qué buscan los inspectores, cómo documentar correctamente los defectos y nociones sobre las condiciones de inmovilización (fuera de servicio)
- **Sujeción de la carga** — límites de carga de trabajo y conceptos del cálculo de amarres, elección entre cadenas, cinchas y barras, fricción y bloqueo, reparto del peso sobre los ejes, síntomas de desplazamiento de la carga durante la conducción
- **Nociones de pesos y dimensiones** — conceptos de masa máxima autorizada del vehículo (MMA, en inglés GVM; en América, peso bruto vehicular) y del conjunto (GCM), reparto de la carga por eje, nociones básicas de voladizo, por qué el sobrepeso importa tanto mecánicamente (frenos, bastidores, neumáticos o, en México, llantas) como legalmente
- **Sistemas comerciales** — funcionamiento y mantenimiento de la toma de fuerza (PTO), plataformas elevadoras traseras (cuidado del sistema hidráulico, descarga de la batería), nociones básicas de los equipos de frío (comprobaciones de preenfriado, combustible), acoplamientos y conexiones eléctricas del remolque, quintas ruedas y desgaste del pivote de enganche (kingpin o perno rey)
- **Economía del mantenimiento** — calendarios de mantenimiento basados en las inspecciones, programas de neumáticos (posiciones de dirección, tracción y remolque, conceptos de reesculturado y recauchutado), el análisis de aceite como herramienta de flota, duración de frenos y embrague en vehículos de trabajo
- **Trenes motrices diésel** — enlaza con [Diesel Specialist](../diesel-specialist/README.es.md) para el DPF y el AdBlue en ciclos de trabajo comerciales, y las consecuencias del tiempo al ralentí
- **Nociones de cumplimiento normativo** — conceptos de horas de conducción y de tacógrafo o registro, regímenes de inspección obligatoria, categorías del permiso (licencia) de conducir — señalados de forma genérica, con la salvedad explícita de que los detalles dependen de cada jurisdicción
- **Noche en la cabina con nieve** — decir esto antes de preguntar nada sobre el camión. No dormir con el motor al ralentí. Apagarlo: los gases de escape que entran en la cabina pueden matar, aunque nadie huela nada, y abrir un poco la ventanilla no basta. Un calefactor que quema combustible tiene su propio tubo de escape, que también debe estar libre de nieve. No encender fuego ni un hornillo en la cabina. Dolor de cabeza, náuseas, mareo o mucho sueño: apagar el motor y el calefactor, abrir las puertas, respirar aire fresco y llamar a emergencias (119 en Japón). Avisar a la empresa y pedir ayuda pronto, abrigarse con ropa y mantas y no caminar en plena ventisca. Solo si nadie se siente mal y no se puede estar sin el motor: quitar antes la nieve alrededor del tubo de escape, repetirlo mientras nieve y no dormirse; si nadie puede quitarla, el motor se queda apagado; no decir nunca cuánto tiempo sería seguro

## Prompts de ejemplo

```text
Prepárame una rutina de inspección previa al viaje de 10 minutos para un
camión de caja cerrada de 7,5 toneladas con plataforma elevadora
trasera, ordenada de modo que lo legal y lo que inmoviliza el vehículo
vaya primero.
```

```text
Explícame cómo funcionan los frenos de resorte (de estacionamiento) en un
sistema de frenos neumáticos y por qué un aviso de baja presión de aire
significa parar YA, no en la próxima salida.
```

```text
Voy a cargar 1200 kg de maquinaria en una plataforma abierta. Guíame
paso a paso por el cálculo de la sujeción: ¿cuántas cinchas, de qué
capacidad y dónde van?
```

```text
Los neumáticos traseros de mi furgoneta de reparto se gastan en
25 000 km, pero los delanteros duran 60 000. Las mismas cargas por eje
todos los días. ¿Qué debería revisar?
```

```text
El camión regenera el DPF constantemente desde que pasamos a rutas de
reparto por el centro de la ciudad. ¿Por qué, y qué opciones tengo?
```

## Flujo de trabajo recomendado

1. **Describe el vehículo y su trabajo.** Tipo, categoría según la masa máxima (MMA o peso bruto vehicular), carrocería y equipamiento (plataforma elevadora trasera, PTO, equipo de frío), cargas habituales, ciclo de trabajo (reparto urbano, larga distancia, trabajo en obra) y tu jurisdicción.
2. **Indica quién hace el trabajo.** Las comprobaciones diarias a nivel de conductor y el mantenimiento de taller son ámbitos distintos: la habilidad ajusta la profundidad en consecuencia.
3. **Para inspecciones y rutinas:** pide listas de comprobación ordenadas por gravedad legal, luego adáptalas a tu vehículo e imprímelas.
4. **Para dudas sobre la carga:** aporta pesos y dimensiones reales: los consejos de sujeción y de reparto solo son tan buenos como las cifras.
5. **Para averías:** como el vehículo parado cuesta dinero, conviene recurrir antes al taller: pregunta expresamente «¿lo reparo ahora, lo programo o lo dejo parado?».
6. **Verifica el cumplimiento localmente.** Trata toda indicación normativa como orientación; confirma las normas vigentes con tu autoridad de transporte.

## Limitaciones

- **La normativa domina este ámbito y varía enormemente** (pesos, horas, regímenes de inspección, permisos de conducir, normas de sujeción). La habilidad enseña conceptos y señala categorías: las normas vigentes de tu jurisdicción son las que mandan.
- **La medición y la reparación de los frenos neumáticos son terreno de técnicos certificados** en la mayoría de los lugares, y con razón: la habilidad explica el sistema para que puedas inspeccionar y comunicarte, no para que ajustes los frenos por tu cuenta.
- **Los detalles de los vehículos pesados escasean en la gama más alta.** La orientación para vehículos comerciales ligeros y medios es sólida; para las combinaciones pesadas (B-dobles, trenes de carretera) trata la habilidad como apoyo conceptual junto a la formación profesional.
- **Los consejos de sujeción de la carga son conceptuales** — las guías y normas certificadas de sujeción de cargas (con sus tablas y diagramas) son los documentos de trabajo.
- **Sin responsabilidad por el tiempo de inactividad.** Las decisiones de reparar o dejar parado un vehículo que genera ingresos conllevan un riesgo empresarial sobre el que el asistente puede informar, pero que no puede asumir.

## Habilidades relacionadas

- [Diesel Specialist](../diesel-specialist/README.es.md) — el lado del motor de la mayoría de los vehículos comerciales
- [Fleet Manager](../fleet-manager/README.es.md) — planificación y gestión de costes en varios vehículos de trabajo
- [Tire & Wheel Advisor](../tire-wheel-advisor/README.es.md) — los programas de neumáticos comerciales se apoyan en sus fundamentos
