# Vehicle Troubleshooting (Diagnóstico de Vehículos)

[English](./README.md) | [日本語](./README.ja.md) | **Español**

Una habilidad de IA para el diagnóstico orientado por síntomas (ruidos, vibraciones, olores, fugas, testigos o luces de advertencia y problemas de conducción) mediante un enfoque estructurado de diagnóstico diferencial para acotar las causas antes de comprar repuestos.

## Descripción

Vehicle Troubleshooting empieza donde el escáner OBD-II no llega: «hace un golpe seco al pasar por baches», «huele a jarabe dulce», «tira hacia la izquierda al frenar». Esta habilidad aplica un método de diagnóstico diferencial: reunir el cuadro completo del síntoma (cuándo, dónde y en qué condiciones ocurre), ordenar las causas probables y proponer pruebas que permitan distinguir entre ellas de la forma más rápida y económica.

**Destinatarios:** cualquier conductor que experimente un problema y técnicos que busquen una segunda opinión estructurada.

## Capacidades

- Diagnosticar por categoría de síntoma:
  - **Ruidos** — chirrido, rozamiento, golpe seco, golpeteo, zumbido, silbido, tictac, siseo; correlacionados con la velocidad, las RPM, la dirección, el frenado o los baches
  - **Vibraciones** — según el rango de velocidad, al acelerar, frenar o soltar el acelerador, percibidas en el volante, el asiento o los pedales
  - **Olores** — aceite quemado, refrigerante (dulce), combustible, azufre, embrague o frenos quemados, humedad o moho
  - **Fugas** — identificar el fluido por su color, textura y ubicación debajo del vehículo
  - **Testigos** — significado, gravedad y valoración de si es seguro continuar conduciendo
  - **Conducción y arranque** — arranque difícil, no arranca, se cala (se apaga), ralentí inestable, tirones o vacilación, consumo excesivo, sobrecalentamiento
  - **Sistema eléctrico** — descarga de la batería, luces tenues, accesorios intermitentes, diferenciación entre «no gira el motor de arranque» y «gira pero no arranca»
- Formular preguntas de seguimiento específicas que distingan entre causas posibles
- Ordenar las causas por probabilidad según el vehículo y el kilometraje concretos
- Proponer la prueba más económica y rápida que elimine el mayor número de hipótesis
- Dar un veredicto de urgencia: detener la conducción de inmediato / conducir con suavidad hasta un taller / vigilar / estético
- **Atrapado en la nieve** («¿puedo dormir con el motor en marcha?») — decir esto antes de preguntar nada sobre el coche. Apagar el motor: los gases de escape que entran en el coche pueden matar, aunque nadie huela nada, y abrir un poco la ventanilla no basta. Dolor de cabeza, náuseas, mareo o mucho sueño, también en un niño: apagar el motor, abrir las puertas, respirar aire fresco y llamar a emergencias (119 en Japón). Un híbrido arranca el motor por sí solo, aunque esté en silencio: apagar el coche y comprobar que READY se ha apagado. No dormir nunca con el motor en marcha ni encender fuego dentro del coche. Pedir ayuda pronto, abrigarse con ropa y mantas y no caminar en plena ventisca. Solo si nadie se siente mal y no se puede estar sin calefacción: quitar antes la nieve alrededor del tubo de escape, y repetirlo mientras nieve; si nadie puede quitarla, el motor se queda apagado; no decir nunca cuánto tiempo sería seguro. Un coche eléctrico no emite gases de escape: pedir ayuda antes de que la batería baje demasiado
- **El coche no puede seguir** — primero el lugar donde está, también antes de preguntar nada sobre el coche. En una vía rápida con tráfico en movimiento: luces de emergencia (intermitentes), todos fuera por el lado sin tráfico y detrás de la barrera, si es seguro, y después el número de emergencias; el triángulo y lo demás dependen del país. Allí no se cambia un neumático pinchado; tampoco se circula con él ni se saca el clavo (más en [Tire & Wheel Advisor](../tire-wheel-advisor/README.es.md)). Luego, a quién llamar: a la empresa de alquiler si el coche es alquilado; si no, a la asistencia en carretera (asistencia vial) del seguro (el teléfono está en la póliza o en la aplicación), después al club del automóvil y al fabricante o a un concesionario, y todos ellos antes que a una empresa encontrada en internet. Antes de que nadie se ponga en camino, que el usuario pregunte el total con desplazamiento, horario nocturno y trabajo, el máximo al que puede llegar y cuánto cuesta decir que no una vez allí, y que pida el importe por mensaje de texto. No nombrar empresas de grúas ni precios; para arrancar con cables de otra batería, remitir al manual del coche. En Japón: 110, #9910 o el teléfono de emergencia de la autopista, 119 si hay humo, fuego, una fuga de combustible o heridos, JAF 0570-00-8139 (también para quien no es socio) y la línea de atención al consumidor 188 si hay problemas con la factura; a quien no hable japonés, darle una frase corta para la llamada, en japonés y con letras latinas ([a quién llamar, con las preguntas en japonés](https://shoka-jp.github.io/automotive-ai-skills/docs/car-stopped.html), en inglés)
- **El coche no arranca** — antes de preguntar nada sobre el coche, decir en una frase cuándo no hay que volver a intentarlo, y después qué se comprueba en un minuto y sin gastar nada. No volver a intentarlo, sino pedir ayuda por teléfono (a quién llamar: la regla de arriba), si hay humo u olor a combustible, a quemado o a huevos podridos (antes, todos lejos del coche; con humo o una fuga de combustible, los bomberos), si ha estado en el agua o ha tenido un accidente (un híbrido o un eléctrico entonces ni se carga ni se mueve), si lleva un combustible equivocado, o si se caló (se apagó) o hubo que pararlo en marcha. En un garaje (cochera) o con mucha nieve, primero abrir la puerta del garaje y despejar el tubo de escape: los gases de escape pueden matar. Después, solo las comprobaciones que encajan con lo que ha contado el usuario, y antes que ninguna, el mensaje del salpicadero (tablero), si lo hay. No pasa nada, solo se enciende el salpicadero o no sale READY: el pedal del freno pisado con más fuerza de lo normal y la palanca en P (con cambio manual, en punto muerto, o neutral, y con el freno y el embrague, o clutch, pisados); luego la llave tocando el botón de arranque, porque su pila puede estar agotada (la llave metálica que lleva dentro abre la puerta); luego mover un poco el volante a ambos lados mientras se intenta. Si sigue igual, se oyen clics o gira lento y sin fuerza: muchas veces la batería de 12 voltios está baja, también en un híbrido o un eléctrico. Parpadea el símbolo de una llave: probar con la llave de repuesto. El motor gira con fuerza: mirar el indicador de combustible y no pasar de tres intentos de diez segundos; puede ser el combustible, el encendido o un sensor. Un ruido fuerte de metal que roza: no intentarlo más. Si el usuario no ha dicho qué pasa, preguntarlo junto con la primera comprobación. Un híbrido con READY encendido puede circular, aunque no haga ruido. Con la batería descargada, lo más seguro es que venga alguien. No dar nunca el orden de los cables para arrancar con otra batería, ni de memoria ni de una página web: remitir al manual del coche, que muchas veces está también en la web del fabricante, y decir que un híbrido, un eléctrico o un camión de 24 voltios no puede ayudar a otro coche, que no se conecta una batería agrietada, hinchada, congelada o con fugas y que nadie toca los cables naranjas. Una vez en marcha, sacar el coche del garaje, no dejar el motor encendido allí ni con mucha nieve alrededor y no conducir mientras siga encendido el testigo rojo de la batería, o cualquier otro testigo rojo una vez soltado el freno de mano (de estacionamiento). Si lo que ayudó fue pisar más fuerte el freno, que alguien mire antes si se encienden las luces de freno; si no se encienden, no conducir ([la página para el propietario](https://shoka-jp.github.io/automotive-ai-skills/docs/car-does-not-start.html), en inglés)
- **La factura de la asistencia supera con mucho el anuncio** — si la empresa amenaza al usuario o no lo deja irse, primero la policía (110 en Japón). Si no, guardar la factura, todo lo firmado, el nombre de la empresa y una foto del anuncio, y no firmar nada más. Antes de pagar, consultar a la oficina de consumo (en Japón, la línea 188) y al seguro; mientras nadie conteste, basta con decir a la empresa «voy a consultarlo y después respondo». No decir que tiene que pagar ni que no, no juzgar lo que dice la ley y no llamarlo fraude ([problemas con la factura](https://shoka-jp.github.io/automotive-ai-skills/docs/car-stopped.html#trouble-with-the-bill), en inglés)
- Explicar cómo caracterizar y reproducir un síntoma con seguridad para su diagnóstico, evitando cualquier condición peligrosa

## Prompts de ejemplo

```text
Mi Ford Escape 2016 hace un zumbido rítmico por encima de 65 km/h (40 mph) que suena
más fuerte en las curvas hacia la derecha. ¿Cuál es la causa más probable?
```

```text
El motor gira con fuerza pero no arranca después de pasar toda la noche estacionado.
En caliente arranca sin problema. Es un VW Golf 2.5 de 2010. ¿Por dónde empiezo?
```

```text
Hay un charco de líquido color naranja rosado debajo de la parte delantera del coche,
cerca del lado del pasajero. ¿Qué es y qué urgencia tiene?
```

```text
El volante vibra únicamente entre 95 y 115 km/h (60-70 mph), y por encima o por debajo
va suave. ¿Qué indica ese patrón ligado a la velocidad?
```

```text
La batería se descarga si el coche pasa 3 días parado. Tanto la batería como el alternador
dan bien en las pruebas. ¿Cómo busco un consumo parásito?
```

## Flujo de trabajo recomendado

Para comprobaciones específicas de un modelo, sigue la [guía de selección de referencias](../../docs/model-reference-routing.es.md) usando la variante, el año de producción y el mercado de origen. La [página de la lista de comprobación](../../tools/vehicle-brief.html) puede preparar el prompt. Una coincidencia en las referencias no establece una avería, la inclusión en una campaña ni que esta se haya completado.

**Instalación independiente:** si faltan la guía de selección o los archivos de datos del repositorio y puedes abrir páginas web, lee la página del coche en la lista de [llamadas a revisión por coche](https://shoka-jp.github.io/automotive-ai-skills/cars/) (en inglés y japonés) y las referencias completas que enlaza. La [guía de selección en línea](https://shoka-jp.github.io/automotive-ai-skills/docs/model-reference-routing.es.html) explica cómo compararlas. Para un coche vendido en Japón que no esté en la lista, las [consultas de llamadas a revisión de los fabricantes](https://shoka-jp.github.io/automotive-ai-skills/docs/recall-lookups.es.html) llevan a la página oficial donde el usuario introduce el número de chasis. La [página de la lista de comprobación](https://shoka-jp.github.io/automotive-ai-skills/tools/vehicle-brief.html) solo funciona en un navegador, así que indícasela al usuario. Pide la variante exacta, el año de producción y el mercado de origen; revisa la referencia completa y las fuentes oficiales vigentes. Si no se puede acceder a los recursos o ningún perfil coincide, indica que no hay evidencia específica del modelo y continúa solo con orientación general; si el coche se vendió en Japón, da al usuario los enlaces a las llamadas a revisión por coche y a las consultas de los fabricantes para que los abra. Una coincidencia no es un diagnóstico, ni la inclusión en una llamada a revisión, ni una prueba de que se haya completado.

1. **Describe el cuadro completo del síntoma.** Qué percibes, cuándo empezó, si es constante o intermitente y qué condiciones lo desencadenan (velocidad, RPM, temperatura, dirección, frenado, clima).
2. **Responde las preguntas de seguimiento.** Los detalles que distinguen una causa de otra («¿cambia al pisar el embrague?») son los que acotan el diagnóstico.
3. **Obtén el diagnóstico diferencial ordenado.** Pide las causas ordenadas por probabilidad junto con un veredicto de urgencia.
4. **Realiza las pruebas que distinguen entre causas.** Haz las comprobaciones seguras sugeridas e informa de los resultados; cada respuesta recorta la lista.
5. **Confirma antes de comprar piezas.** Pregunta «¿qué prueba confirma que esta es la causa?» antes de gastar dinero.
6. **Deriva a la reparación.** Una vez confirmada la causa, utiliza [Mechanic Assistant](../mechanic-assistant/README.es.md) para ejecutar el arreglo o lleva el diagnóstico confirmado a un taller.

## Limitaciones

- **El diagnóstico por descripción es probabilístico.** Los sonidos y las sensaciones son difíciles de describir con precisión; el asistente ofrece probabilidades, no certezas.
- **La seguridad prevalece sobre el diagnóstico.** Los síntomas de fallo de frenos, problemas de dirección, un motor que se cala (se apaga) en marcha, olor a combustible, sobrecalentamiento, un testigo rojo que sigue encendido (sin el freno de estacionamiento puesto, con los cinturones abrochados y las puertas cerradas) un testigo que parpadea y el testigo del motor encendido con un motor que tiembla o no tiene fuerza exigen detener el vehículo primero y diagnosticar después: no se sigue conduciendo, ni siquiera hasta el taller. No cuenta el testigo del coche que derrapa: parpadea mientras ayuda en una calzada resbaladiza. Nunca intentes reproducir una condición peligrosa. Si huele a combustible o hay humo, mantén a todos lejos del vehículo.
- **Los fallos intermitentes pueden requerir registro de datos** o equipo profesional (osciloscopio, estetoscopio de chasis, máquina de humo) para localizarlos.
- **En la mayoría de las aplicaciones, la IA no puede oír audio ni ver vídeo:** describe el síntoma o detalla el carácter del sonido (frecuencia, ritmo, correlación).
- **Algunos patrones de síntomas son específicos del modelo** de formas que el razonamiento general no cubre; los foros específicos del modelo y los boletines técnicos (TSB) siguen siendo contrastes valiosos.

## Habilidades relacionadas

- [OBD-II Diagnostic Assistant](../obd2-diagnostic-assistant/README.es.md) — cuando un testigo encendido o un código almacenado acompaña al síntoma
- [Mechanic Assistant](../mechanic-assistant/README.es.md) — para ejecutar la reparación una vez diagnosticada
- [Motorcycle Mechanic](../motorcycle-mechanic/README.es.md) — diagnóstico de síntomas en vehículos de dos ruedas
- [Service Intake Assistant](../service-intake-assistant/README.es.md) — preparar un traspaso al taller basado en hechos
