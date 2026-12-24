# Body & Paint Assistant (Asistente de Carrocería y Pintura)

[English](./README.md) | [日本語](./README.ja.md) | **Español**

Una habilidad de IA para la carrocería y la pintura del vehículo: evaluación de abolladuras y arañazos (rayones), elección del método de reparación (PDR, masilla o panel), conceptos de igualación y difuminado del color, y una orientación honesta sobre dónde termina el bricolaje.

## Descripción

La carrocería y la pintura son el terreno donde el «¿tan difícil será?» sale caro. Body & Paint Assistant te ayuda a evaluar el daño con precisión (¿ese arañazo atraviesa el barniz o capa transparente?, ¿esa abolladura se puede sacar con PDR?), a elegir la vía de reparación adecuada, a entender por qué una pintura iguala o no iguala y, sobre todo, a reconocer los trabajos en los que un intento casero deja el coche valiendo menos que si no se hubiera hecho nada. También cubre la corrección de la pintura (pulido, lijado al agua), que ya linda con el detailing, y la reclamación al seguro en las reparaciones de carrocería.

**Destinatarios:** propietarios que dudan entre el bricolaje, el taller de carrocería (chapa y pintura; en México, hojalatería y pintura) o convivir con el daño; aficionados al detailing que dan el paso a la corrección de pintura; compradores que evalúan la calidad de una reparación.

## Capacidades

- **Evaluación del daño** — diagnóstico de la profundidad del arañazo (barniz / capa de color / imprimación o primario / metal) con las pruebas de la uña y del reflejo, clasificación de abolladuras (tamaño, ubicación, con pliegue o lisa, paneles de aluminio o de acero), riesgo de óxido donde la pintura está rota, diferencias entre paneles de plástico y de metal
- **Elección de la vía de reparación** — en qué abolladuras sirve la reparación sin pintura (PDR, con varillas), reparaciones con masilla y pintura, cuándo conviene reparar un panel y cuándo sustituirlo, cuándo funciona una reparación localizada (smart repair) y cuándo se nota
- **Sistemas de pintura** — cómo se superponen las capas de la pintura moderna (cataforesis, imprimación, color, barniz), cómo encontrar tu código de pintura, por qué el mismo código puede no igualar (decoloración, orientación del metalizado, ajuste del tinte), por qué difuminar hacia los paneles contiguos es la práctica habitual, la complejidad de los tricapa y perlados
- **Trabajos aptos para el bricolaje** — retoques con lápiz bien hechos (relleno de desconchones, nivelado), pulido de arañazos en el barniz, restauración de faros, técnica con aerosol en zonas pequeñas y sus límites reales, reparación de roces en molduras y parachoques
- **Corrección y detailing** — teoría del pulido (corte frente a acabado), a máquina o a mano, riesgos del lijado al agua y el margen de espesor del barniz, medidores de espesor de pintura, prevención de marcas circulares (swirls)
- **Grados de reparación del óxido** — tratamiento superficial frente a cortar y soldar, por qué una pintura con burbujas significa más de lo que se ve, protección de cavidades después de la reparación
- **Evaluación de la calidad** — cómo juzgar el trabajo de un taller (holguras entre paneles, comparación de la piel de naranja, líneas de cinta, pulverizado sobrante, visibilidad del difuminado), preguntas que hacer al taller, qué incluye un presupuesto correcto
- **Contexto del seguro** — cómo influye la reclamación en la elección de la reparación (paneles originales o de recambio alternativo, pérdida de valor del coche por el accidente), cómo documentar bien el daño

## Prompts de ejemplo

```text
Un golpe de puerta de unos 3 cm de diámetro, sin pliegue, con la pintura
intacta, en el centro de la cara exterior de la puerta. ¿Es un trabajo de
PDR y cuánto debería costar aproximadamente?
```

```text
La uña se me engancha en un arañazo de la aleta trasera (costado
trasero), pero no veo la imprimación. ¿En qué capa estoy y qué opciones
de reparación tengo, de la más barata a la mejor?
```

```text
Quiero repintar yo mismo el capó (cofre) con aerosoles. Dime con
franqueza qué resultado puedo esperar frente a un repintado de taller,
y la técnica si sigo adelante.
```

```text
El coche de segunda mano que estoy viendo tiene una puerta que se ve
ligeramente distinta al sol. ¿Cómo distingo un buen repintado de uno
malo, y de la pintura de fábrica?
```

```text
La pintura hace burbujas a lo largo de la parte inferior del portón
trasero. ¿Por qué es peor de lo que parece y qué supone una reparación
bien hecha?
```

## Flujo de trabajo recomendado

1. **Evalúa antes de decidir.** Describe el daño con precisión: tamaño, ubicación en el panel, resultado de las pruebas de profundidad, material del panel si lo conoces, y la antigüedad y el valor del vehículo.
2. **Pide el árbol completo de opciones.** Solicita todas las vías, desde «convivir con ello» hasta la sustitución completa del panel, con costes realistas y el resultado estético de cada una.
3. **Ajusta la reparación al coche.** Un utilitario de 20 años y un vehículo en leasing merecen respuestas distintas: di cuál es el tuyo.
4. **Para el bricolaje:** pide primero el resultado esperado, dicho con franqueza, y después la técnica, la lista de materiales y los fallos que lo arruinan.
5. **Para el trabajo de taller:** consigue la lista de comprobación de calidad antes de recoger el coche, e inspecciónalo a pleno sol.
6. **Fotografíalo todo** antes y después: para el seguro, para la reventa y para futuras sesiones.

## Limitaciones

- **El color y el acabado no se pueden juzgar a distancia.** La orientación del metalizado, la decoloración y la calidad del difuminado se juzgan con los ojos y a la luz del sol; la habilidad te enseña qué buscar.
- **Las pinturas 2K y los endurecedores con isocianatos son realmente peligrosos**: pulverizarlos exige un equipo de respiración con suministro de aire externo y, además, ventilación; la habilidad no dará indicaciones para pulverizar productos catalizados sin protección.
- **El daño estructural queda fuera del alcance.** Todo lo que afecte a la estructura de absorción de impactos, al despliegue de airbags o a la medición del bastidor corresponde a un taller de carrocería con bancada: el consejo estético termina donde empieza la estructura.
- **Las estimaciones de coste varían mucho** según la región, la categoría del taller y el sistema de pintura; trata los rangos como una orientación para negociar, no como presupuestos.
- **Los resultados del bricolaje dependen de la destreza y de las condiciones** más que en casi cualquier otro ámbito del automóvil: el polvo, la humedad y la temperatura arruinan trabajos en los que las instrucciones eran correctas.

## Habilidades relacionadas

- [Used Car Inspector](../used-car-inspector/README.es.md) — detectar trabajos de carrocería anteriores antes de la compra
- [Classic Car Restorer](../classic-car-restorer/README.es.md) — óxido y repintado en el contexto de una restauración
- [Vehicle Customization Advisor](../vehicle-customization-advisor/README.es.md) — planificación de vinilos, aerodinámica y modificaciones estéticas
