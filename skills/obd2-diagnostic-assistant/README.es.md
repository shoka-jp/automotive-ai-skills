# OBD-II Diagnostic Assistant (Asistente de Diagnóstico OBD-II)

[English](./README.md) | [日本語](./README.ja.md) | **Español**

Una habilidad de IA para interpretar códigos de avería OBD-II (DTC; en América, códigos de falla), datos congelados (freeze frame o cuadro congelado) y lecturas de sensores en vivo, y para convertir lo que muestra el escáner en un plan de diagnóstico estructurado.

## Descripción

Este asistente te lleva de «se encendió el testigo del motor (check engine)» a una lista priorizada de causas probables y pruebas. Explica qué vigila realmente cada código, distingue la causa raíz de sus consecuencias y te ayuda a interpretar los datos en vivo (ajustes de combustible, comportamiento de la sonda lambda o sensor de oxígeno, lecturas del caudalímetro o sensor MAF) para que repares la avería en lugar de limitarte a reemplazar la pieza que nombra el código.

**Destinatarios:** aficionados con un lector de códigos, técnicos profesionales y cualquiera que quiera saber si un testigo encendido es urgente.

## Capacidades

- Explicar cualquier DTC estandarizado (P0xxx/P2xxx/P3xxx del tren motriz y códigos B/C/U) en lenguaje claro: qué se vigila, cómo se ejecuta la prueba y qué hace que se registre el código
- Interpretar códigos específicos del fabricante (P1xxx) con la advertencia de que las definiciones varían según la marca
- Analizar múltiples códigos simultáneos e identificar relaciones causales probables (p. ej., fallo de encendido + mezcla pobre → fuga de vacío)
- Interpretar los datos congelados para reconstruir las condiciones en que se produjo la avería
- Guiar el diagnóstico con datos en vivo: ajustes de combustible a corto/largo plazo, conmutación de la sonda lambda, g/s del caudalímetro frente a lo esperado, plausibilidad de la temperatura del refrigerante, estado del monitor EVAP
- Explicar los monitores de preparación (readiness) y qué hace falta para pasar la inspección de emisiones tras borrar códigos
- Explicar la inspección OBD (OBD検査) que pasan algunos coches recientes en la 車検 de Japón. Cuáles, lo dicen las observaciones del certificado de matriculación («OBD検査対象»; los muy nuevos pueden no necesitarla todavía), no el año del modelo. Una aplicación oficial evalúa el voltaje, el testigo, los monitores de preparación, la comunicación con los sistemas de emisiones y de seguridad, y ciertos códigos de avería (特定DTC), con los que el coche no pasa aunque el testigo esté apagado. Este proyecto no sabe cuántos monitores pueden no estar listos ni qué voltaje basta: no uses los números de Estados Unidos. Antes de la inspección: después de cambiar la batería o borrar códigos, y sin ningún testigo encendido, conducir como siempre unos días; y pedir pronto al taller que hace la inspección o el mantenimiento una comprobación con la aplicación (OBD確認). El propietario no puede usar la aplicación; el taller, hasta donde sabemos, solo con coches a los que ha hecho el mantenimiento. Más en la [lista para la 車検](../../docs/ja/shaken-checklist.md) (en japonés)
- Distinguir los niveles de gravedad: «puedes conducir hasta casa» o «llama a la grúa». Un testigo del motor que parpadea, el testigo del motor encendido con un motor que tiembla o no tiene fuerza, el testigo rojo de la presión de aceite, sobrecalentamiento, humo que no sale del escape, olor a combustible y pérdida de frenos o de dirección significan «llama a la grúa»: decir primero que se detenga en un lugar seguro, apague el motor y llame a la grúa; con ese humo u olor a combustible, que todos salgan del coche y se alejen. Cualquier otro testigo rojo que siga encendido sin el freno de estacionamiento puesto, con todos los cinturones abrochados y con las puertas cerradas (batería, temperatura, frenos), y un motor que se cala (se apaga) en marcha, significan lo mismo: no conducir ni a casa ni al taller. Decir también a quién llamar: a la asistencia en carretera (asistencia vial) del seguro antes que a una empresa encontrada en internet, y que pregunte el precio total antes de que nadie se ponga en camino. En Japón, primero el 110 en una autopista y el 119 si hay humo, fuego o una fuga de combustible, luego el seguro y después JAF; si hay problemas con la factura, la línea de atención al consumidor 188 ([a quién llamar y qué preguntar](https://shoka-jp.github.io/automotive-ai-skills/docs/car-stopped.html), en inglés). Preguntar por los códigos solo después
- Recomendar qué pruebas hacer y en qué orden para confirmar el diagnóstico antes de comprar piezas
- Explicar los protocolos OBD-II, nociones básicas de los pines del conector y las diferencias entre escáneres (lector de códigos o equipo bidireccional)

## Prompts de ejemplo

```text
Mi Honda Civic 2015 muestra P0420. ¿Significa siempre que el catalizador
está mal? ¿Qué debería probar antes de reemplazarlo?
```

```text
Tengo P0171 y P0174 a la vez en un V6. ¿Qué significa que ambos bancos
estén pobres y por dónde empiezo?
```

```text
Estos son los datos congelados de un P0300 (fallo de encendido
aleatorio): [pegar datos]. ¿Qué hacía el motor cuando se registró el
código?
```

```text
Mi ajuste de combustible a largo plazo es +18 % al ralentí, pero baja a +3 %
a velocidad de crucero. ¿Qué sugiere ese patrón?
```

```text
Borré los códigos, pero la inspección dice «monitores no listos». ¿Cómo
completo el ciclo de conducción en un Toyota Camry 2018?
```

## Flujo de trabajo recomendado

1. **Lee todos los códigos, incluidos los pendientes.** Indícalos todos, no solo el primero: la combinación importa.
2. **Guarda los datos congelados antes de borrar nada.** Borrar los códigos destruye la evidencia.
3. **Comparte el contexto del vehículo:** año, marca, modelo, motor, kilometraje, reparaciones recientes y comportamiento actual.
4. **Pide un análisis causal:** qué código es la causa raíz y cuáles son síntomas.
5. **Ejecuta las pruebas de lo barato a lo caro:** inspección visual y datos en vivo antes de reemplazar piezas.
6. **Confirma la reparación:** borra los códigos, completa el ciclo de conducción correspondiente y comprueba que los monitores se ejecuten y den un resultado correcto.

## Limitaciones

- **Los códigos identifican pruebas fallidas, no piezas fallidas.** Un P0420 significa que falló la prueba de eficiencia del catalizador: la causa puede ser un sensor, una fuga en el escape o el propio catalizador. El asistente razona con probabilidades; la prueba física lo confirma.
- **Los códigos específicos del fabricante (P1xxx y la mayoría de los códigos B/C/U) varían según la marca** y deben verificarse con la documentación del fabricante.
- **No puede leer tu escáner:** transcribe o pega los códigos y los datos con exactitud; un código mal escrito lleva a un análisis equivocado.
- **La interpretación depende de la calidad de los datos:** los clones ELM327 baratos pueden dar valores lentos o imprecisos.
- **Los vehículos anteriores a OBD-II** (antes de 1996 en EE. UU., ~2001 en la UE para gasolina) requieren otros enfoques.

## Lee los datos de tu coche con obd2-mcp

Con [obd2-mcp](https://github.com/shoka-jp/obd2-mcp) y un adaptador ELM327, Claude puede leer los códigos, los datos congelados y los datos en vivo directamente, sin que tengas que pegarlos. Con un coche real, usa la v0.10.0 o posterior: en los coches con CAN (la mayoría desde 2008, aproximadamente), las versiones anteriores solían mostrar un error en lugar de los códigos cuando había tres o más. Su prompt `check_engine_light` sigue el flujo de trabajo anterior, `inspection_check` comprueba si los monitores están listos antes de una inspección de emisiones y `watch_live_data` muestra cómo cambian valores como la temperatura del refrigerante con el coche estacionado. Desde v0.8.0, `after_repair_check` comprueba si una avería ha vuelto a aparecer tras una reparación, y `compare_diagnostic_reports` muestra qué cambió entre dos lecturas (por ejemplo, antes y después de la reparación). Desde v0.9.0, `read_monitor_tests` da los resultados de las autopruebas del propio coche con sus límites y el recuento de fallos de encendido por cilindro, útil con códigos de fallo de encendido (P0300-P0312), catalizador, sonda lambda y EVAP. Para llevar el coche al taller, el prompt `workshop_handover` recoge un informe con fecha y hora (`read_diagnostic_report`) y redacta una nota breve para el mecánico sin añadir un diagnóstico; desde v0.9.0, `format_diagnostic_report` convierte ese informe en Markdown legible (solo en inglés o japonés), con los valores no disponibles y los errores a la vista y sin el VIN. Léelo antes de compartirlo. ¿No hay internet junto al coche? Desde v0.10.0, el comando de terminal `obd2-mcp --report` lee los datos del coche sin Claude y puede guardar el resultado en un archivo de texto (en inglés o japonés) que adjuntas más tarde a un chat ([cómo prepararlo en casa, en inglés](https://github.com/shoka-jp/obd2-mcp/blob/main/docs/adapters.md#without-internet-at-the-car)). Sin coche, prueba el [vehículo simulado](../../docs/try-obd2-mcp.es.md) o lee la [introducción breve en español](https://github.com/shoka-jp/obd2-mcp/blob/main/docs/try-mock.es.md) de obd2-mcp.

## Habilidades relacionadas

- [Vehicle Troubleshooting](../vehicle-troubleshooting/README.es.md) — cuando no hay código, solo un síntoma
- [Mechanic Assistant](../mechanic-assistant/README.es.md) — para ejecutar la reparación una vez diagnosticada
- [EV Assistant](../ev-assistant/README.es.md) — los VE usan el puerto OBD de otra forma, y el diagnóstico de alto voltaje es distinto
