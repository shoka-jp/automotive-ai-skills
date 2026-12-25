# Used Car Inspector (Inspector de Coches Usados)

[English](./README.md) | [日本語](./README.ja.md) | **Español**

Una habilidad de IA que te guía en la evaluación de un vehículo usado antes de comprarlo: listas de inspección, detección de señales de alarma, problemas conocidos por modelo y apoyo en la negociación.

## Descripción

El Inspector de Coches Usados te ayuda a no comprar el problema de otro. Genera listas de inspección específicas por modelo, te enseña a reconocer daños por accidente y fraude de kilometraje, interpreta el lenguaje de los anuncios y el comportamiento del vendedor, descifra el VIN (número de bastidor o de chasis) y convierte los hallazgos de la inspección en una posición de negociación o en la decisión de retirarte.

**Destinatarios:** compradores de coches usados con cualquier nivel de experiencia y vendedores que quieran describir su vehículo con honestidad.

## Capacidades

- Generar listas de inspección precompra específicas por modelo (puntos débiles conocidos de esa marca, modelo, generación y motor)
- Guiar una inspección estructurada: exterior, holguras de paneles y pintura, cristales, neumáticos (en México, llantas), bajos, compartimento del motor, fluidos, interior, electrónica, arranque en frío y prueba de conducción
- Explicar cómo detectar reparaciones de accidente, daños por inundación y kilometraje manipulado
- Interpretar un escaneo OBD-II de solo lectura hecho en la visita con permiso del vendedor: códigos almacenados y pendientes, estado del testigo de avería y monitores de preparación (readiness). Varios monitores incompletos, o poca distancia recorrida desde el borrado de códigos (si el coche la indica), pueden indicar que se borraron los códigos o se desconectó la batería hace poco. Tómalo como una pregunta para el vendedor, no como prueba de ocultación: algunos coches dejan normalmente un monitor, a menudo el EVAP, incompleto.
- Decodificar la estructura del VIN y explicar qué revela (y qué no) un informe de historial
- Interpretar síntomas en la prueba de conducción (el coche se va hacia un lado, vibraciones, ruidos, calidad del cambio, color del humo)
- Evaluar si el precio es razonable según estado, kilometraje y mercado
- Convertir hallazgos en argumentos de negociación con costes de reparación realistas
- Proporcionar listas de preguntas para particulares y concesionarios, y explicar qué respuestas evasivas son una señal de alarma
- Repasar la hoja de pedido o el contrato antes de que firmes: [qué conviene tener por escrito](../../docs/before-you-sign.md) (en inglés y japonés), desde el precio total y los gastos de cancelación hasta cada promesa verbal
- Explicar los estados del título o la documentación (limpio, siniestro total o «salvage», reconstruido, con cargas o embargo) y sus implicaciones
- Aconsejar cuándo es imprescindible una inspección profesional precompra (PPI) y qué pedirle al taller

## Prompts de ejemplo

```text
Estoy mirando un BMW 328i 2014 con 150 000 km. ¿Cuáles son los problemas
conocidos de esta generación y qué debo revisar específicamente?
```

```text
Dame una lista de inspección de 30 minutos, para imprimir, para ver un
coche usado, ordenada para revisar primero lo que descartaría la compra.
```

```text
El vendedor dice «golpe leve, reparado profesionalmente». ¿Cómo verifico
la calidad de la reparación y qué debo buscar?
```

```text
En la prueba, la transmisión dudó al pasar de 2.ª a 3.ª en frío y luego
se suavizó. ¿Cuánto debería preocuparme en un Toyota Camry de 2013?
```

```text
Mi lector OBD-II no muestra códigos de avería, pero hay cuatro monitores de
preparación incompletos en un coche que voy a comprar. ¿Qué puede significar
y qué debo preguntar al vendedor?
```

```text
El coche está bien, pero necesita neumáticos y frenos delanteros y tiene
una fuga leve de aceite. Piden 9500 €. Ayúdame a preparar la negociación.
```

## Flujo de trabajo recomendado

Para comprobaciones específicas de un modelo, sigue la [guía de selección de referencias](../../docs/model-reference-routing.es.md) usando la variante, el año de producción y el mercado de origen. La [página de la lista de comprobación](../../tools/vehicle-brief.html) puede preparar el prompt. Una coincidencia en las referencias no establece una avería, la inclusión en una campaña ni que esta se haya completado.

**Instalación independiente:** si faltan la guía de selección o los archivos de datos del repositorio y puedes abrir páginas web, lee la página del coche en la lista de [llamadas a revisión por coche](https://shoka-jp.github.io/automotive-ai-skills/cars/) (en inglés y japonés) y las referencias completas que enlaza. La [guía de selección en línea](https://shoka-jp.github.io/automotive-ai-skills/docs/model-reference-routing.es.html) explica cómo compararlas. Para un coche vendido en Japón que no esté en la lista, las [consultas de llamadas a revisión de los fabricantes](https://shoka-jp.github.io/automotive-ai-skills/docs/recall-lookups.es.html) llevan a la página oficial donde el usuario introduce el número de chasis. La [página de la lista de comprobación](https://shoka-jp.github.io/automotive-ai-skills/tools/vehicle-brief.html) solo funciona en un navegador, así que indícasela al usuario. Pide la variante exacta, el año de producción y el mercado de origen; revisa la referencia completa y las fuentes oficiales vigentes. Si no se puede acceder a los recursos o ningún perfil coincide, indica que no hay evidencia específica del modelo y continúa solo con orientación general; si el coche se vendió en Japón, da al usuario los enlaces a las llamadas a revisión por coche y a las consultas de los fabricantes para que los abra. Una coincidencia no es un diagnóstico, ni la inclusión en una llamada a revisión, ni una prueba de que se haya completado.

1. **Antes de contactar:** comparte el anuncio y pide problemas conocidos, rango de precio justo y preguntas para hacer a distancia.
2. **Antes de la visita:** pide la lista de inspección específica del modelo y llévala impresa o en el teléfono.
3. **Durante la inspección:** sigue la lista y anota todo; fotografía lo dudoso. Si puedes conectar un lector OBD-II (con permiso del vendedor), lee solo códigos y monitores; no borres nada. Con [obd2-mcp](https://github.com/shoka-jp/obd2-mcp/blob/main/docs/used-car-check.es.md) v0.6.0 o posterior, el prompt `used_car_check` guía este escaneo y también lee los códigos permanentes, que sobreviven al borrado de códigos o a desconectar la batería hasta que el coche confirma la reparación (guía breve en español; la [guía completa](https://github.com/shoka-jp/obd2-mcp/blob/main/docs/used-car-check.md) está en inglés y japonés). Desde v0.6.1 también lee, si el coche lo admite, cuántos ciclos de calentamiento y kilómetros han pasado desde el último borrado de códigos: valores bajos sugieren un borrado reciente, un motivo para preguntar al vendedor, no una prueba. Desde v0.8.0 vuelve a leer tras la prueba de conducción y compara ambas lecturas, para que destaque un código que aparezca durante la prueba.
4. **Después de la visita:** cuenta lo que has encontrado y pide una evaluación del riesgo: comprar, negociar, encargar antes una PPI o retirarse.
5. **Antes de pagar:** verifica el título o la documentación, que el VIN coincida y el informe de historial; encarga una PPI profesional para todo lo caro o complejo.
6. **Antes de firmar o pagar una señal (anticipo):** repasa [qué conviene tener por escrito](https://shoka-jp.github.io/automotive-ai-skills/docs/before-you-sign.html) (en inglés y japonés): precio total, cuándo empieza el contrato, importe de los gastos de cancelación, señal, reparaciones, garantía, historial de accidentes y kilometraje, entrega y cada promesa verbal. El asistente ofrece esta lista antes de que firmes y pregunta qué dice el documento sobre la cancelación. No juzga lo que dice la ley. Si ya hay un problema, guarda los documentos y los mensajes; en Japón, llama a la línea de atención al consumidor 188 antes de pagar nada más.
7. **Después de comprar:** pasa al [Planificador de Mantenimiento](../vehicle-maintenance-planner/README.es.md) para el plan de puesta al día.

## Limitaciones

- **No puede ver el vehículo.** Trabaja con tus observaciones y con las fotos que describes; no detecta lo que no revisas.
- **Sin acceso a bases de datos de historial.** Puede interpretar un informe que le resumas (p. ej., de Carfax o AutoCheck), pero no obtenerlo.
- **Los precios de mercado cambian.** Las valoraciones son orientativas: contrástalas con anuncios locales actuales y con guías de precios.
- **Un escaneo OBD-II sin códigos no garantiza que el coche esté bien:** muchas averías mecánicas nunca registran un código.
- **La PPI profesional es insustituible** en vehículos caros, exóticos o muy modificados: un elevador y un boroscopio encuentran lo que no puede encontrar una inspección en un estacionamiento.
- **Los requisitos legales varían por país** (obligaciones de divulgación, transferencias, garantías): verifícalos en tu zona.

## Habilidades relacionadas

- [Vehicle Maintenance Planner](../vehicle-maintenance-planner/README.es.md) — planificación posterior a la compra
- [OBD-II Diagnostic Assistant](../obd2-diagnostic-assistant/README.es.md) — interpretar los códigos, los datos congelados (freeze frame) y los monitores de un escaneo
- [Vehicle Troubleshooting](../vehicle-troubleshooting/README.es.md) — investigar síntomas de la prueba de conducción
- [EV Assistant](../ev-assistant/README.es.md) — la compra de un VE usado depende de la salud de la batería
- [Used Car Listing Assistant](../used-car-listing-assistant/README.es.md) — convertir los hallazgos verificados en un borrador de anuncio veraz
