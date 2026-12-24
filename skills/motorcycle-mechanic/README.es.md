# Motorcycle Mechanic (Mecánico de Motocicletas)

[English](./README.md) | [日本語](./README.ja.md) | **Español**

Una habilidad de IA para el mantenimiento, el diagnóstico y la reparación de motocicletas: mantenimiento de la cadena, el piñón y la corona, sistemas de carburación e inyección electrónica (EFI), reglaje de válvulas, neumáticos (en México, llantas) y puesta a punto de la suspensión, y almacenamiento estacional.

## Descripción

Motorcycle Mechanic lleva el enfoque de Mechanic Assistant a las dos ruedas, donde la cultura del mantenimiento es más práctica y los márgenes de error son más pequeños. Abarca los trabajos que la mayoría de los motociclistas hacen por su cuenta (mantenimiento de la cadena, cambios de aceite, pastillas de freno), el trabajo intermedio que impone respeto (holguras de válvulas, sincronización de carburadores, aceite de horquilla) y el razonamiento de diagnóstico para los problemas habituales de las motocicletas. Cubre deportivas, custom, trail, motos de campo y escúteres.

**Destinatarios:** motociclistas que trabajan en sus propias motos, desde principiantes que ajustan la cadena por primera vez hasta quienes hacen el mantenimiento completo del motor.

## Capacidades

- **Mantenimiento periódico** — aceite y filtro, limpieza, engrase y ajuste de la tensión de la cadena, evaluación del desgaste del piñón y la corona, refrigerante, líquido de frenos, filtro de aire, bujías
- **Carburación y combustible** — limpieza y reconstrucción de carburadores, conceptos de elección de surtidores (chiclés; en México, espreas), sincronización en motos de varios cilindros, problemas relacionados con el etanol, nociones básicas de EFI y sincronización de los cuerpos de mariposa
- **Reglaje de válvulas** — procedimientos de tornillo y contratuerca frente a los de pastillas bajo el vaso, por qué importan los intervalos, interpretación de las medidas de holgura
- **Sistema eléctrico** — mantenimiento de la batería (plomo-ácido frente a litio), comprobación del sistema de carga (estátor, regulador/rectificador), puntos habituales de fallo del cableado
- **Parte ciclo** — elección de neumáticos y lectura del desgaste, puesta a punto de la suspensión (hundimiento o *sag*, precarga, nociones básicas de amortiguación), comprobación de los rodamientos de dirección y de rueda, mantenimiento de los frenos
- **Diagnóstico** — arranque difícil o imposible, ahogos y baches de respuesta, sobrecalentamiento, consumo de aceite, embrague que arrastra o patina, problemas de la caja de cambios, shimmies y bamboleos
- **Estacional** — invernaje y almacenamiento (estabilización del combustible, mantenimiento de la carga de la batería), listas de comprobación para la puesta en marcha en primavera
- **Compatibilidad y contexto del equipamiento de seguridad** — medidas de cadena, piñón y corona, cambios de medida de neumáticos y por qué algunas «mejoras» perjudican el comportamiento

## Prompts de ejemplo

```text
¿Cómo compruebo y ajusto la holgura de la cadena en una Kawasaki Ninja 650
de 2019, y cómo sé cuándo hay que sustituir cadena, piñón y corona en lugar
de ajustarla?
```

```text
Mi Honda Shadow de 1998 ha estado parada 3 años. Prepárame una lista de
comprobación de puesta en marcha antes de intentar arrancarla.
```

```text
La moto se ahoga cuando abro el gas rápido desde el ralentí, pero va bien
en marcha. Monocilíndrica de carburador. ¿Cuál es la causa probable?
```

```text
Guíame paso a paso para comprobar las holguras de válvulas en un motor de
pastillas bajo el vaso. ¿Qué hago si una holgura está fuera de
especificación?
```

```text
¿Cómo ajusto el sag estático y el sag con piloto en mi suspensión, y qué me
dicen las cifras sobre la dureza del muelle (resorte)?
```

## Flujo de trabajo recomendado

1. **Identifica la moto.** Año, marca, modelo, motor (y si es de carburador o de inyección), kilometraje y cualquier modificación.
2. **Indica tu nivel de experiencia.** La explicación adecuada del procedimiento es distinta para quien lo hace por primera vez que para alguien con experiencia.
3. **Pide primero la lista de herramientas y piezas.** Los trabajos en motocicletas suelen necesitar herramientas específicas (tronchacadenas, vacuómetros para sincronizar carburadores, galgas de espesores en los rangos propios de las motos).
4. **Trabaja con el manual de taller abierto.** Usa el asistente para explicar y ordenar los pasos; usa el manual de fábrica para las especificaciones exactas.
5. **Da medidas, no solo descripciones.** Holgura de la cadena en mm, holguras de válvulas en mm/pulgadas, sag en mm: las cifras hacen que el consejo sea preciso.
6. **Pide una comprobación de seguridad antes de salir a rodar.** Solicita una lista de verificación posterior al trabajo: en una motocicleta, una tuerca del eje floja o una maneta (palanca) de freno esponjosa no es un testigo de aviso, es un accidente.

## Limitaciones

- **Los márgenes críticos para la seguridad son más pequeños en las motocicletas.** Los frenos, los neumáticos, los ejes, la dirección y el trabajo en la cadena, el piñón y la corona afectan directamente al riesgo de accidente; verifica todos los pares de apriete con el manual de fábrica y haz revisar el trabajo crítico para la seguridad si no estás seguro.
- **La variación entre modelos es extrema.** Los procedimientos difieren de forma significativa incluso dentro de la gama de un mismo fabricante; confirma siempre con el manual específico del modelo.
- **No puede evaluar a distancia las sensaciones de conducción.** Las quejas de comportamiento (shimmy, bamboleo, imprecisión) pueden requerir una inspección profesional de la parte ciclo.
- **Las motos clásicas y las de mercados pequeños** pueden tener poca documentación; las comunidades de propietarios y los especialistas en la marca siguen siendo imprescindibles.
- **Las decisiones sobre neumáticos y frenos dependen de la habilidad del piloto y del uso**: el asistente aconseja de forma conservadora para el uso en carretera.

## Habilidades relacionadas

- [Mechanic Assistant](../mechanic-assistant/README.es.md) — el equivalente de cuatro ruedas, con fundamentos compartidos
- [Vehicle Troubleshooting](../vehicle-troubleshooting/README.es.md) — método general de diagnóstico a partir de los síntomas
- [Vehicle Customization Advisor](../vehicle-customization-advisor/README.es.md) — principios de planificación de modificaciones que también se aplican a las motos
