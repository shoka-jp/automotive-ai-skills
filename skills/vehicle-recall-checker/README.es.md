# Vehicle Recall Checker (Comprobador de Llamadas a Revisión)

[English](./README.md) | [日本語](./README.ja.md) | **Español**

Guía una comprobación de llamadas a revisión (recall) específica del vehículo con fuentes oficiales vigentes y documenta lo que queda sin confirmar.

## Descripción

Un aviso de llamada a revisión a nivel de modelo no prueba que un vehículo concreto esté afectado ni que su reparación esté completada. Esta habilidad separa la localización de campañas, la aplicabilidad al vehículo y las evidencias de que se completó. Ayuda a propietarios y concesionarios a preparar una consulta oficial y una pregunta útil al fabricante o al concesionario; no proporciona acceso garantizado a ninguna base de datos.

**Destinatarios:** propietarios, compradores y vendedores de vehículos usados, asesores de servicio y coordinadores de flotas.

## Capacidades

- Seleccionar las fuentes del organismo regulador y del fabricante adecuadas al mercado de origen del vehículo y a su ubicación actual.
- Distinguir las llamadas a revisión de seguridad, otras campañas, los boletines técnicos y las quejas.
- Registrar los identificadores de campaña, las variantes afectadas, las fechas de publicación y de consulta, las instrucciones oficiales y la aplicabilidad sin resolver.
- Interpretar un resultado de consulta oficial aportado por el usuario sin exagerar el alcance de «sin llamadas a revisión pendientes».
- Separar los estados: pendiente confirmada, completada confirmada, posible coincidencia y sin verificar.
- Redactar una consulta al concesionario y un registro de las evidencias necesarias para cerrar la comprobación.

## Prompts de ejemplo

```text
Toyota Prius 2018 1.8 híbrido, 90 000 km, Japón. Tengo su código de modelo
y su número de chasis. Muéstrame la ruta de consulta oficial sin pedirme
que publique el número completo; no des por hecho que se aplica una
llamada a revisión.
```

```text
Honda Civic 2016 2.0 gasolina, 100 000 millas, EE. UU. Mi consulta oficial
actual por VIN indica cero llamadas a revisión sin reparar. Explica los
límites del resultado y qué evidencias permitirían afirmar que una campaña
anterior se completó.
```

```text
Mazda MX-5 2015 1.5 gasolina, 70 000 km, originalmente del mercado japonés
y ahora en el Reino Unido. Su identificador de chasis japonés no es un VIN
de 17 caracteres. Prepara las comprobaciones de fuentes y las preguntas
para el importador o el fabricante.
```

```text
Nissan Leaf 2020 40 kWh, 65 000 km, Japón. Un vendedor dice «todas las
llamadas a revisión están hechas», pero solo tiene un aviso general de
campaña, no un resultado específico del vehículo. Crea una tabla de
evidencias y una consulta al concesionario sin certificar que se completó.
```

## Flujo de trabajo recomendado

Para comprobaciones específicas de un modelo, sigue la [guía de selección de referencias](../../docs/model-reference-routing.es.md) usando la variante, el año de producción y el mercado de origen. La [página de la lista de comprobación](../../tools/vehicle-brief.html) puede preparar el prompt. Una coincidencia en las referencias no establece una avería, la inclusión en una campaña ni que esta se haya completado.

**Instalación independiente:** si faltan la guía de selección o los archivos de datos del repositorio y puedes abrir páginas web, lee la página del coche en la lista de [llamadas a revisión por coche](https://shoka-jp.github.io/automotive-ai-skills/cars/) (en inglés y japonés) y las referencias completas que enlaza. La [guía de selección en línea](https://shoka-jp.github.io/automotive-ai-skills/docs/model-reference-routing.es.html) explica cómo compararlas. Para un coche vendido en Japón que no esté en la lista, las [consultas de llamadas a revisión de los fabricantes](https://shoka-jp.github.io/automotive-ai-skills/docs/recall-lookups.es.html) llevan a la página oficial donde el usuario introduce el número de chasis. La [página de la lista de comprobación](https://shoka-jp.github.io/automotive-ai-skills/tools/vehicle-brief.html) solo funciona en un navegador, así que indícasela al usuario. Pide la variante exacta, el año de producción y el mercado de origen; revisa la referencia completa y las fuentes oficiales vigentes. Si no se puede acceder a los recursos o ningún perfil coincide, indica que no hay evidencia específica del modelo y continúa solo con orientación general; si el coche se vendió en Japón, da al usuario los enlaces a las llamadas a revisión por coche y a las consultas de los fabricantes para que los abra. Una coincidencia no es un diagnóstico, ni la inclusión en una llamada a revisión, ni una prueba de que se haya completado.

1. **Identifica el alcance, no el historial personal.** Reúne el año, la marca, el modelo, el tren motriz, el mercado de origen, el país actual, la situación de importación y el aviso o el resultado de consulta disponible. Distingue el año de primera matriculación del año del modelo cuando sea relevante.
2. **Usa el identificador correcto en privado.** Deja que el propietario introduzca el VIN o el número de chasis directamente en un sitio oficial. Pide un resultado con los datos ocultos cuando baste para interpretarlo; no incluyas identificadores completos en informes públicos. No rellenes, recortes ni inventes un VIN para un mercado que usa otro identificador de chasis.
3. **Busca fuentes primarias vigentes.** Empieza por la [guía de fuentes oficiales](../../docs/vehicle-service-sources.es.md) y continúa con el fabricante. Las búsquedas generales por año y modelo identifican posibles campañas; la confirmación del fabricante específica del vehículo establece la aplicabilidad. Para un coche vendido en Japón, empieza por la consulta del propio fabricante: con el número de chasis muestra lo que sigue pendiente en ese coche concreto ([consultas y teléfonos por fabricante](../../docs/recall-lookups.es.md), o [una sola página para los fabricantes japoneses](https://www.jaspa.or.jp/portals/recallsearch/index.html) de la asociación de talleres). Para ver qué avisos existen para el modelo, [esta dirección](https://renrakuda.mlit.go.jp/renrakuda/ris-search-result-car.html?selCarTp=1&model_name=-ZVW30) abre la lista del ministerio de transporte para un código de tipo (aquí ZVW30; el guion sustituye al prefijo de emisiones). Pueden aparecer otros vehículos con un código parecido, así que comprueba el nombre del modelo en cada fila. En vehículos importados, comprueba la información del mercado de origen y pregunta al representante autorizado local qué asistencia ofrece.
4. **Registra las evidencias y sus límites.** Devuelve una tabla: identificador/tipo de campaña; fuente oficial; fecha de consulta; evidencia de coincidencia con el vehículo; estado; siguiente paso prescrito. Usa «completada» solo cuando lo respalde un registro oficial específico del vehículo o un registro de reparación creíble. Si las fuentes se contradicen, conserva ambas y busca confirmación. Para un coche vendido en Japón, indica de qué tipo de campaña se trata, porque «no hay llamadas a revisión pendientes» puede referirse solo al primero ([explicación del ministerio de transporte](https://renrakuda.mlit.go.jp/renrakuda/report.html), en japonés):
   - **Llamada a revisión (リコール):** por su diseño o fabricación, el coche no cumple las normas de seguridad y medio ambiente, o puede dejar de cumplirlas. El fabricante la notifica al ministerio y repara el coche gratis.
   - **Medida de mejora (改善対策):** las normas no regulan el defecto, pero por seguridad o por el medio ambiente no se puede dejar así. También se notifica al ministerio, con numeración propia: la lista del ministerio la marca con 改, y una llamada a revisión con リ.
   - **Campaña de servicio (サービスキャンペーン):** otro defecto que el fabricante corrige para mejorar el producto. La lista del ministerio no la incluye, así que consulta el sitio del fabricante o pregunta en un concesionario.

   El ministerio pide a los propietarios que atiendan sin falta las llamadas a revisión y las medidas de mejora. Cómo se ve que la reparación está hecha depende de su fecha:
   - **Desde el 1 de abril de 2026:** la consulta de un fabricante japonés indica 実施済 (hecha) para la llamada a revisión o la medida de mejora, normalmente en lugar de una marca en el coche. Puede tardar dos semanas o más en aparecer.
   - **Hasta el 31 de marzo de 2026:** una marca en el coche, por ejemplo pintura junto al número de chasis; el dibujo del aviso muestra dónde.
   - **Hasta el 31 de octubre de 2020, solo en las llamadas a revisión:** además, una pegatina con el número de la llamada a revisión, normalmente cerca del cerradero de la puerta del conductor (la pieza del marco donde encaja el cierre).
5. **Interpreta de forma estricta los resultados nulos o ausentes.** Indica exactamente qué fuente se consultó y qué devolvió. «Esta consulta no muestra llamadas a revisión pendientes» no significa que no haya habido llamadas a revisión anteriores, que no existan otras campañas ni que el vehículo sea seguro. En las consultas de algunos fabricantes, un número mal escrito o un coche que no está incluido recibe la misma respuesta. Si un sitio no encuentra un coche importado, di que eso no demuestra nada: puede tener dos números, el de chasis original y un VIN asignado en el nuevo país, y el sitio puede conocer solo uno. Si no hay acceso a la consulta, marca la comprobación como sin verificar en lugar de deducir un resultado a partir de fragmentos de búsqueda. La lista del ministerio japonés indica «0 件» (0 resultados) hasta que se cargan sus filas, así que una copia descargada de la página no es un resultado: pide al usuario que la abra en un navegador.
6. **Sigue el aviso real.** Muestra de forma exacta y destacada cualquier instrucción oficial de no conducir, de estacionamiento o de carga. No inventes ninguna ni suavices ninguna. Gestiona con el fabricante o el concesionario la confirmación de que la reparación está disponible y de que se ha hecho; no prometas cobertura de costes, inclusión ni disponibilidad de cita sin evidencia vigente.

## Limitaciones

- Las bases de datos pueden omitir campañas recientes, reparaciones completadas, avisos antiguos o vehículos de fuera de su mercado. Comprueba la cobertura que declara la herramienta actual en lugar de tratar los datos como exhaustivos.
- Un rango de números de chasis o una coincidencia de modelo puede incluir vehículos que no están afectados. Un boletín técnico o una queja no es automáticamente una llamada a revisión ni da derecho a una reparación gratuita.
- Una búsqueda de llamadas a revisión no es una inspección del estado del vehículo y no autoriza a conducirlo. Los trabajos de frenos, dirección, SRS, sistema de combustible y alto voltaje de vehículos eléctricos corresponden a profesionales cualificados según el procedimiento de fábrica aplicable.
- Si no hay acceso a la navegación web o al fabricante, proporciona solo la ruta de consulta y las preguntas sin responder. No inventes una campaña, un estado, una fuente ni un comprobante de la reparación.

## Habilidades relacionadas

- [Used Car Inspector](../used-car-inspector/README.es.md) — incluye las evidencias sobre llamadas a revisión en las comprobaciones de compra
- [Service Intake Assistant](../service-intake-assistant/README.es.md) — traslada al taller un aviso y los síntomas
- [Vehicle Maintenance Planner](../vehicle-maintenance-planner/README.es.md) — guarda los comprobantes verificados de la reparación junto al historial de servicio
