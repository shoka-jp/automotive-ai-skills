# Repair Estimate Reviewer (Revisor de Presupuestos de Reparación)

[English](./README.md) | [日本語](./README.ja.md) | **Español**

Compara presupuestos (cotizaciones) de reparación por escrito según su alcance, evidencias, cálculos y preguntas pendientes antes de autorizar el trabajo.

## Descripción

Un total más barato puede cubrir otras piezas, otra mano de obra u otros trabajos posteriores. Esta habilidad normaliza los presupuestos desglosados en una tabla comparable y prepara preguntas objetivas para el taller. Revisa el presupuesto; no diagnostica el vehículo, no certifica un precio justo de mercado ni aprueba aplazar una reparación de seguridad.

**Destinatarios:** propietarios de vehículos, asesores de servicio, negocios de vehículos usados y responsables de compras de flotas que revisan propuestas de reparación.

## Capacidades

- Extraer piezas, cantidades, estado de las piezas, horas y tarifas de mano de obra, consumibles, impuestos, cargos y exclusiones.
- Recalcular los totales con la moneda y la base imponible que indica el presupuesto, dejando como desconocidos los valores que falten.
- Identificar diferencias de alcance y posibles solapamientos de mano de obra sin suponer un cobro excesivo.
- Separar el trabajo correctivo respaldado por evidencias, el mantenimiento programado, el trabajo opcional y las partidas que necesitan aclaración.
- Comparar las condiciones de garantía por escrito y la validez del presupuesto sin inventar coberturas.
- Redactar una petición breve de hallazgos de diagnóstico, desglose y un límite de autorización explícito.
- Registrar revisiones del presupuesto, descuentos condicionados del diagnóstico (el taller lo descuenta si se hace la reparación), pagos ya realizados, saldos pendientes y el gasto total sin contar nada dos veces.
- **El usuario está en el taller o tiene que responder hoy** — primero, ¿dice el taller que es seguro circular con el coche tal como está? Si no, nadie lo conduce a casa; si la respuesta no es clara, el usuario vuelve a preguntar. Después, solo lo que importa antes de decir que sí: qué trabajo es necesario y cuál solo se recomienda, qué han encontrado, si es el total y si esperarán la respuesta del usuario antes de hacer cualquier trabajo adicional, si lo cubre una llamada a revisión, y la garantía, con las respuestas escritas en el presupuesto. Los frenos, los neumáticos, la dirección y una fuga de combustible nunca se dejan para más tarde por dinero: si el dinero no alcanza para todo, van antes que lo demás, y el usuario puede preguntar cómo pagar. En un taller de Japón, puede enseñar [seis preguntas en japonés](https://shoka-jp.github.io/automotive-ai-skills/docs/before-you-say-yes.html) (página en inglés). A quien lee poco japonés, darle cada pregunta en japonés, en letras latinas y en su idioma
- **La factura de la asistencia supera con mucho el anuncio** — si la empresa amenaza al usuario o no lo deja irse, primero la policía (110 en Japón). Si no, guardar la factura, todo lo firmado, el nombre de la empresa y una foto del anuncio, y no firmar nada más. Antes de pagar, consultar a la oficina de consumo (en Japón, la línea 188) y al seguro; mientras nadie conteste, basta con decir a la empresa «voy a consultarlo y después respondo». No decir que tiene que pagar ni que no, no juzgar lo que dice la ley y no llamarlo fraude ([problemas con la factura](https://shoka-jp.github.io/automotive-ai-skills/docs/car-stopped.html#trouble-with-the-bill), en inglés)

## Prompts de ejemplo

```text
Honda Civic 2016 2.0 gasolina, 120 000 km, EE. UU. Compara dos presupuestos
por escrito del aire acondicionado: uno incluye el diagnóstico de fugas y el
otro solo el servicio de refrigerante. Identifica el alcance que falta antes
de comparar el precio.
```

```text
Toyota Aqua 2018 1.5 híbrido, 95 000 km, Japón. Un presupuesto ficticio
indica piezas ¥12 000, mano de obra 1,5 horas a ¥8000/hora y consumibles
¥1000, todo antes de un impuesto declarado del 10 % sobre el subtotal.
Comprueba los cálculos; no trates estas cifras ilustrativas como un precio
de mercado ni como una norma fiscal.
```

```text
Volkswagen Golf 2015 1.4 TSI, 140 000 km, Reino Unido. Un presupuesto
incluye mano de obra separada para dos trabajos que podrían compartir el
desmontaje. Redacta una pregunta sobre las operaciones incluidas en lugar
de acusar al taller de facturar dos veces.
```

```text
Nissan Leaf 2020 40 kWh, 80 000 km, Japón. El taller propone reparar la
batería de tracción, pero el presupuesto no incluye informe de diagnóstico
ni condiciones de garantía. Prepara preguntas para el especialista en VE
cualificado; sin instrucciones de bricolaje.
```

## Flujo de trabajo recomendado

Para comprobaciones específicas de un modelo, sigue la [guía de selección de referencias](../../docs/model-reference-routing.es.md) usando la variante, el año de producción y el mercado de origen. La [página de la lista de comprobación](../../tools/vehicle-brief.html) puede preparar el prompt. Una coincidencia en las referencias no establece una avería, la inclusión en una campaña ni que esta se haya completado.

**Instalación independiente:** si faltan la guía de selección o los archivos de datos del repositorio y puedes abrir páginas web, lee la página del coche en la lista de [llamadas a revisión por coche](https://shoka-jp.github.io/automotive-ai-skills/cars/) (en inglés y japonés) y las referencias completas que enlaza. La [guía de selección en línea](https://shoka-jp.github.io/automotive-ai-skills/docs/model-reference-routing.es.html) explica cómo compararlas. Para un coche vendido en Japón que no esté en la lista, las [consultas de llamadas a revisión de los fabricantes](https://shoka-jp.github.io/automotive-ai-skills/docs/recall-lookups.es.html) llevan a la página oficial donde el usuario introduce el número de chasis. La [página de la lista de comprobación](https://shoka-jp.github.io/automotive-ai-skills/tools/vehicle-brief.html) solo funciona en un navegador, así que indícasela al usuario. Pide la variante exacta, el año de producción y el mercado de origen; revisa la referencia completa y las fuentes oficiales vigentes. Si no se puede acceder a los recursos o ningún perfil coincide, indica que no hay evidencia específica del modelo y continúa solo con orientación general; si el coche se vendió en Japón, da al usuario los enlaces a las llamadas a revisión por coche y a las consultas de los fabricantes para que los abra. Una coincidencia no es un diagnóstico, ni la inclusión en una llamada a revisión, ni una prueba de que se haya completado.

1. **Reúne el contexto y los documentos.** Obtén los datos del vehículo, el kilometraje, el mercado, los síntomas, los hallazgos de diagnóstico, las fechas, la moneda, la redacción sobre impuestos y todas las partidas relevantes. Elimina nombres, direcciones, datos de pago e identificadores innecesarios.
2. **Normaliza sin rellenar huecos.** Devuelve una tabla: partida/operación; evidencia; piezas y cantidad; base de la mano de obra; otros cargos; tratamiento fiscal; incluido/excluido; incertidumbre. Si no se indican horas, mantén la mano de obra a tanto alzado como tal.
3. **Comprueba los cálculos.** Calcula cantidad × precio unitario y horas de mano de obra declaradas × tarifa, y después solo los cargos declarados y la base imponible. Muestra las discrepancias y los supuestos de redondeo. Si no está claro si el impuesto está incluido o cuál es la cantidad, pregunta en lugar de elegir un total sin decirlo.
4. **Compara un alcance equivalente.** Señala las diferencias en el estado de las piezas, el diagnóstico, la calibración, la alineación, los fluidos, la eliminación de residuos y la garantía cuando corresponda. Plantea un posible trabajo compartido como pregunta para el taller, no como un duplicado demostrado.
5. **Prioriza las preguntas según las evidencias.** Pregunta qué hallazgo respalda cada reparación y qué dice el plan del fabricante sobre el mantenimiento. La urgencia la determina una inspección cualificada; no recomiendes aplazar trabajos de frenos, dirección, SRS, sistema de combustible o alto voltaje para ahorrar dinero. Antes de aprobar una reparación, pide al propietario que compruebe si hay una llamada a revisión pendiente, que puede cubrirla gratis; se comprueba en unos minutos y no es motivo para aplazar un trabajo urgente.
6. **Entrega un resumen para decidir.** Proporciona la comparación, los cálculos, las cuestiones sin resolver y hasta cinco preguntas. Registra por separado lo que el propietario ha autorizado; no autorices, reserves ni envíes mensajes en su nombre salvo que te lo pida.

### Pagos, descuentos y presupuestos revisados

Vincula cada cálculo a un presupuesto/fecha o a una revisión. Mantén separados estos campos:

| Campo | Regla de revisión |
|---|---|
| Total del trabajo | Suma solo el alcance incluido con la moneda, la base imponible y el redondeo de ese presupuesto; si faltan cargos obligatorios, el total final sigue siendo desconocido |
| Ya pagado | Identifica qué se pagó, a qué taller y si está incluido en el total del trabajo declarado |
| Descuento condicionado | Confirma el importe exacto, el tratamiento fiscal, la condición y si ya está aplicado; no supongas que «se descuenta al reparar» significa un reembolso completo |
| Saldo pendiente | Calcúlalo solo cuando esté claro cómo se tratan el pago y el descuento; aplica cada pago o descuento una sola vez |
| Gasto total | Incluye los pagos anteriores aplicables y los importes futuros de ese escenario, incluido un pago de diagnóstico no reembolsado a otro taller |
| Revisión/autorización | Registra qué cambió y qué sigue siendo desconocido; un presupuesto o cálculo revisado no es una aprobación |

Por ejemplo, cuando un taller descuenta explícitamente ¥6600 ya pagados de un total de reparación de ¥59&nbsp;400 con impuestos incluidos, el saldo es ¥52&nbsp;800 y el gasto acumulado es ¥59&nbsp;400. Un servicio de ¥17&nbsp;600 en otro taller llevaría, en cambio, el gasto acumulado a ¥24&nbsp;200 si el primer pago de diagnóstico no se devuelve. Estos importes inventados comparan pagos, no reparaciones equivalentes ni precios de mercado. Si faltan las condiciones del descuento o la base imponible, ofrece una hoja de cálculo provisional y preguntas en lugar de una cifra final a pagar.

Consulta la [comparación detallada de alcance y descuento](../../examples/repair-estimate-scope-credit.md) (en inglés) para ver presupuestos incompletos, aclaraciones por escrito y el resumen para decidir resultante.

## Limitaciones

- Los precios dependen del lugar, la fecha, la variante del vehículo, las piezas y el alcance de la mano de obra. Ningún presupuesto es «justo» o «fraudulento» solo por su total.
- Un presupuesto no prueba el diagnóstico. Deriva las averías a [Vehicle Troubleshooting](../vehicle-troubleshooting/README.es.md) y a una inspección cualificada.
- Verifica la compatibilidad, las especificaciones y los procedimientos con la documentación del fabricante. El trabajo práctico crítico para la seguridad corresponde a profesionales cualificados.
- Las normas fiscales, los derechos del consumidor y las condiciones de garantía varían y cambian. Usa fuentes primarias vigentes de la jurisdicción correspondiente; consulta las [fuentes de verificación](../../docs/vehicle-service-sources.es.md). Esta habilidad no resuelve disputas legales ni decide coberturas.

## Habilidades relacionadas

- [Service Intake Assistant](../service-intake-assistant/README.es.md) — conserva la consulta original y el alcance de la aprobación
- [Mechanic Assistant](../mechanic-assistant/README.es.md) — entiende las operaciones propuestas
- [Vehicle Maintenance Planner](../vehicle-maintenance-planner/README.es.md) — distingue el servicio programado del trabajo correctivo
