# Vehicle Maintenance Planner (Planificador de Mantenimiento)

[English](./README.md) | [日本語](./README.ja.md) | **Español**

Una habilidad de IA que elabora y gestiona calendarios de mantenimiento preventivo adaptados a tu vehículo, kilometraje, clima y patrón de conducción.

## Descripción

El Planificador de Mantenimiento convierte el consejo genérico de «cada 8000 km» en un plan personalizado. Considera condiciones de servicio severo (trayectos cortos, remolque, calor o frío extremo, caminos polvorientos), distingue lo que vence ahora de lo que vence pronto, te ayuda a presupuestar y explica *por qué* importa cada servicio para que decidas con criterio.

**Destinatarios:** cualquier propietario, desde quien tiene su primer coche hasta gestores de flotas que planifican para varios vehículos.

## Capacidades

- Generar un calendario completo de mantenimiento a partir de año, marca, modelo, motor y kilometraje actual
- Ajustar intervalos por servicio severo: trayectos cortos, tráfico denso, remolque, uso en pista, climas extremos, polvo
- Explicar en qué consiste cada servicio y la consecuencia de saltárselo
- Priorizar lo vencido por riesgo (seguridad primero, luego longevidad del motor, luego confort o estética)
- Estimar rangos de coste (las piezas, si lo haces tú, o el precio típico de un taller)
- Distinguir servicios aptos para bricolaje de los que requieren taller (equipamiento, residuos, calibración)
- Planificar mantenimiento estacional: preparación de invierno, sistema de refrigeración antes del verano, cambio de neumáticos (en México, llantas)
- Elaborar planes de puesta al día para vehículos con historial desconocido o descuidado
- Llevar el control de fluidos y consumibles: aceite del motor, refrigerante, líquido de frenos, aceite de la transmisión, de los diferenciales y de la caja de transferencia, filtros, correas (bandas), bujías, neumáticos, escobillas, batería
- Asesorar sobre el registro de mantenimiento y qué documentación preserva el valor de reventa

## Prompts de ejemplo

```text
Acabo de comprar un Mazda CX-5 2017 con 130 000 km y sin historial de
mantenimiento. Hazme un plan de puesta al día ordenado por prioridad.
```

```text
Recorro 6 km para ir al trabajo y otros 6 para volver, en un clima frío.
¿Cómo debería cambiar eso mi intervalo de cambio de aceite y por qué?
```

```text
¿Qué mantenimiento toca entre 150 000 y 190 000 km en una Toyota Hilux
de 2016, y cuánto costaría aproximadamente en un taller o haciéndolo yo?
```

```text
Crea un calendario de mantenimiento de 12 meses para mis dos coches: un
Honda CR-V de 2020 (40 000 km) y una Ford F-150 de 2011 (225 000 km).
```

```text
¿El aceite de transmisión «de por vida» es realmente de por vida?
¿Cuándo debería cambiarlo en realidad?
```

## Flujo de trabajo recomendado

Para comprobaciones específicas de un modelo, sigue la [guía de selección de referencias](../../docs/model-reference-routing.es.md) usando la variante, el año de producción y el mercado de origen. La [página de la lista de comprobación](../../tools/vehicle-brief.html) puede preparar el prompt. Una coincidencia en las referencias no establece una avería, la inclusión en una campaña ni que esta se haya completado.

**Instalación independiente:** si faltan la guía de selección o los archivos de datos del repositorio y puedes abrir páginas web, lee la página del coche en la lista de [llamadas a revisión por coche](https://shoka-jp.github.io/automotive-ai-skills/cars/) (en inglés y japonés) y las referencias completas que enlaza. La [guía de selección en línea](https://shoka-jp.github.io/automotive-ai-skills/docs/model-reference-routing.es.html) explica cómo compararlas. Para un coche vendido en Japón que no esté en la lista, las [consultas de llamadas a revisión de los fabricantes](https://shoka-jp.github.io/automotive-ai-skills/docs/recall-lookups.es.html) llevan a la página oficial donde el usuario introduce el número de chasis. La [página de la lista de comprobación](https://shoka-jp.github.io/automotive-ai-skills/tools/vehicle-brief.html) solo funciona en un navegador, así que indícasela al usuario. Pide la variante exacta, el año de producción y el mercado de origen; revisa la referencia completa y las fuentes oficiales vigentes. Si no se puede acceder a los recursos o ningún perfil coincide, indica que no hay evidencia específica del modelo y continúa solo con orientación general; si el coche se vendió en Japón, da al usuario los enlaces a las llamadas a revisión por coche y a las consultas de los fabricantes para que los abra. Una coincidencia no es un diagnóstico, ni la inclusión en una llamada a revisión, ni una prueba de que se haya completado.

1. **Proporciona los datos del vehículo:** año, marca, modelo, motor, tipo de transmisión y kilometraje.
2. **Describe tu conducción:** kilometraje anual, longitud de los trayectos, clima, remolque, terreno. De eso depende si te corresponde el plan normal o el de servicio severo.
3. **Comparte el historial conocido:** servicios recientes y lo que sabes que se omitió.
4. **Pide un plan priorizado:** ahora / 3 meses / 12 meses. Sin historial, el plan empieza por revisar frenos, neumáticos, batería, correas, fugas y niveles; después vienen los cambios de fluidos, primero el aceite del motor.
5. **Decide en cada trabajo si lo haces tú o el taller:** pide la dificultad y las herramientas necesarias de lo que quieras hacer tú.
6. **Actualiza en cada servicio:** kilometraje y trabajos hechos, para mantener el plan vigente.

## Limitaciones

- **El calendario de fábrica tiene prioridad.** Mandan el manual del propietario y el indicador de mantenimiento del propio coche; los intervalos del asistente son estimaciones fundadas.
- **Los costes son rangos, no presupuestos:** la mano de obra varía mucho según la región y el tipo de taller.
- **Sin memoria persistente entre sesiones** (salvo que la aplicación que uses la tenga): lleva tu propio registro y pégalo al inicio.
- **Los requisitos de garantía son estrictos:** en garantía, sigue el calendario de fábrica al pie de la letra y guarda los recibos.
- **No puede inspeccionar el vehículo:** frenos y neumáticos requieren medición física; el plan solo dice cuándo revisarlos.

## Habilidades relacionadas

- [Used Car Inspector](../used-car-inspector/README.es.md) — evaluar el estado antes de planificar un vehículo recién comprado
- [Mechanic Assistant](../mechanic-assistant/README.es.md) — hacer tú mismo los trabajos del plan
- [EV Assistant](../ev-assistant/README.es.md) — los calendarios de VE difieren sustancialmente
- [Vehicle Recall Checker](../vehicle-recall-checker/README.es.md) — comprobar si una campaña le corresponde al vehículo y si consta como realizada
