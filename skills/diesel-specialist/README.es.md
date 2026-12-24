# Diesel Specialist (Especialista en Motores Diésel)

[English](./README.md) | [日本語](./README.ja.md) | **Español**

Una habilidad de IA para motores diésel modernos y antiguos: sistemas common rail, postratamiento de emisiones (DPF/EGR/SCR), calentadores (bujías de precalentamiento), turbocompresores y el diagnóstico y mantenimiento propios del diésel.

## Descripción

Diesel Specialist cubre lo que la experiencia con motores de gasolina no enseña: los sistemas de combustible common rail de alta presión, la regeneración del filtro de partículas diésel, los sistemas AdBlue/DEF y los patrones de avería propios del encendido por compresión. Ayuda a diagnosticar arranques difíciles, humo, pérdida de potencia y avisos de emisiones, y a crear hábitos de mantenimiento que evitan las averías caras por las que son conocidos los diésel: DPF obstruidos, inyectores desgastados y admisiones atascadas por la EGR.

**Destinatarios:** propietarios de coches, camiones y furgonetas diésel; técnicos que amplían su trabajo desde la gasolina; operadores de flotas con vehículos diésel.

## Capacidades

- **Sistema de combustible** — principios y presiones del common rail, síntomas de fallo de los inyectores (golpeteo, arranque difícil, humo, lecturas de desequilibrio), diagnóstico de la bomba de alimentación frente a la bomba de alta presión, respuesta ante la contaminación del combustible (agua, combustible equivocado, crecimiento bacteriano), intervalos de cambio del filtro y procedimientos de cebado
- **Postratamiento** — funcionamiento del DPF, regeneración pasiva, activa y forzada, causas de las regeneraciones fallidas y de la obstrucción (trayectos cortos, aceite inadecuado, averías aguas arriba), síntomas de ensuciamiento de la EGR y opciones de limpieza, sistemas SCR/AdBlue (DEF): consumos, cristalización, avisos de calidad y cuenta atrás hasta que el motor ya no arranca
- **Arranque en frío** — comprobación y sustitución de los calentadores, calefactores de admisión, combustible de invierno (gelificación, punto de enturbiamiento, aditivos antigelificantes), exigencias de batería y de velocidad de giro en el arranque que impone la compresión del diésel
- **Turbocompresores** — agarrotamiento de la geometría variable (VGT/VNT), diagnóstico de fugas de presión de sobrealimentación, problemas de alimentación de aceite, códigos de sobrepresión y de presión insuficiente
- **Diagnóstico** — interpretación del humo blanco, azul y negro, consumo excesivo de combustible, causas del modo de emergencia, conocer el embalamiento del motor diésel y saber cómo responder
- **Mantenimiento** — las especificaciones del aceite importan más en los diésel (low-SAPS en motores con DPF), intervalos de la correa (en México, banda) o la cadena de distribución, reglaje de válvulas en motores antiguos, consideraciones sobre el refrigerante y las juntas de los inyectores
- **Decisiones de compra y uso** — si un diésel encaja con el patrón de conducción del propietario (riesgo para el DPF con trayectos cortos), puntos de inspección de un diésel de segunda mano y curvas de coste típicas con muchos kilómetros

## Prompts de ejemplo

```text
Mi VW Golf TDI de 2016 muestra el testigo del DPF y casi siempre hago
trayectos cortos por ciudad. ¿Qué está pasando y qué opciones tengo antes
de que necesite una regeneración forzada?
```

```text
El diésel arranca con dificultad solo en las mañanas frías, el motor de
arranque gira bien y echa mucho humo blanco hasta que se calienta. Isuzu
D-Max de 2012. ¿Por dónde empiezo?
```

```text
El aviso de AdBlue dice que quedan 1000 km hasta que no se pueda
arrancar. Rellenar no lo ha borrado. ¿Qué significa y qué debo comprobar?
```

```text
He echado por error 10 litros de gasolina en el depósito de mi coche diésel
y luego lo he llenado con diésel. El depósito tiene ahora alrededor de un
15 % de gasolina. ¿Conduzco o lo vacío?
```

```text
¿Qué diferencias en el plan de mantenimiento debo seguir en una furgoneta
diésel de reparto diario frente al plan de gasolina al que estoy
acostumbrado?
```

## Flujo de trabajo recomendado

1. **Identifica el motor y el equipo de emisiones.** Año, marca, modelo, código de motor si lo conoces y si lleva DPF/EGR/SCR (a grandes rasgos: DPF de serie desde ~2009 en la UE, AdBlue habitual desde ~2015).
2. **Describe el patrón de conducción.** La proporción entre trayectos cortos y autopista es el factor que más influye en la salud del postratamiento de un diésel.
3. **Indica los avisos con precisión.** Los avisos del DPF, del AdBlue y de emisiones suben de nivel por etapas: anota exactamente qué mensaje o testigo aparece y cualquier cuenta atrás.
4. **Comparte datos en vivo cuando sea posible.** La carga de hollín del DPF, la presión diferencial y la presión del raíl acotan mucho el diagnóstico.
5. **Actúa antes de que vaya a más.** Muchos sistemas diésel (sobrecarga del DPF, cuenta atrás del AdBlue) pasan de un punto en el que se acaban las opciones para el aficionado y empieza la intervención forzosa del concesionario: pregunta «¿cuánto tiempo me queda?».
6. **Verifica la reparación con una regeneración o un ciclo de conducción** y confirma que las lecturas correspondientes vuelven a la normalidad.

## Limitaciones

- **Eliminar o anular los sistemas de emisiones queda excluido.** Suprimir el DPF, la EGR o el AdBlue es ilegal para circular por la vía pública en la mayoría de las jurisdicciones; esta habilidad explica, diagnostica y repara estos sistemas, pero no asesorará sobre cómo quitarlos.
- **Los sistemas de combustible de alta presión son peligrosos.** Las presiones del common rail pueden superar los 2000 bar: nunca aflojes una tubería de inyector bajo presión; las lesiones por inyección son graves. Los procedimientos de comprobación que implican componentes presurizados corresponden a profesionales equipados.
- **La regeneración forzada y la codificación de inyectores suelen requerir equipos de diagnóstico de nivel de concesionario**: la habilidad te avisa cuando has llegado a ese límite.
- **Las especificaciones varían mucho** (especificaciones de aceite, umbrales del DPF, lógica del AdBlue) según el fabricante y el mercado; verifícalas con la documentación de fábrica.
- **Los diésel antiguos de inyección mecánica** (bombas rotativas o en línea) se cubren de forma conceptual, pero la reconstrucción de bombas es trabajo de especialista.

## Habilidades relacionadas

- [Mechanic Assistant](../mechanic-assistant/README.es.md) — procedimientos generales de reparación compartidos con los vehículos de gasolina
- [OBD-II Diagnostic Assistant](../obd2-diagnostic-assistant/README.es.md) — interpretación de los DTC y de los datos en vivo de un diésel
- [Fleet Manager](../fleet-manager/README.es.md) — gestión del mantenimiento diésel en varios vehículos
