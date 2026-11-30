# Tests

```sh
node tests/motor.test.js        # el motor de generación de equipos
node tests/cancha.test.js       # la cancha: agrupado en líneas, sub-filas, nombre y escapado
node tests/escapado.test.js     # el escapado del texto de jugador (regla transversal de AGENTS.md)
node tests/colores.test.js      # intercambiar colores: qué se invierte, dos veces = identidad
node tests/fecha.test.js        # editar la fecha: qué fecha es válida, cambia sólo la fecha
node tests/puestos.test.js      # los ocho puestos: catálogo, motor, ficha, bloqueo, cancha, lo guardado
node tests/orden.test.js        # el orden del listado: comparador, preferencia leída, soltado, títulos
node tests/paginado.test.js     # el paginado de partidos: rango, números, cantidad leída, las dos preferencias
node tests/layout.test.js       # el layout responsive (Principio V)
node tests/sesion.test.js       # el rol desde el claim del token: fail-closed, refresco acotado
node tests/rol-script.test.js   # el script de roles: rechazos, listado, escritura conjunta
node tests/reglas.test.js       # el rol en el token contra staging (necesita credenciales)
```

Todos devuelven código de salida 1 solo si se rompe el comportamiento actual.

`motor.test.js`, `cancha.test.js`, `colores.test.js`, `fecha.test.js`, `puestos.test.js`, `orden.test.js`, `paginado.test.js`, `sesion.test.js` y `rol-script.test.js` no tienen
dependencias: Node y nada más (`puestos.test.js` lee además, con git, el `index.html` de antes del
catálogo de puestos para comparar cómo se ven los partidos viejos; si git no está, esos casos avisan
y se saltean). `layout.test.js` necesita un navegador y `reglas.test.js` necesita credenciales de
staging; los dos explican por qué más abajo, y los dos avisan y no fallan cuando no las
tienen.

## El test de escapado

`AGENTS.md` → Estilo fija una regla que no es de ninguna Spec: «Todo texto que venga de un
jugador se escapa antes de insertarse, tanto en contenido como en atributos». La auditoría de
conformidad del 2026-09-23 encontró cuatro superficies que la violaban —la ficha del partido en
la lista, la convocatoria, el autocompletado y el selector de duplas— y ninguna tenía un ID de
Spec que la cubriera, así que tampoco había un test que pudiera fallar.

Es un test **de fuente**, no de comportamiento, con el mismo criterio que la verificación de
literales de color de `cancha.test.js`: recorre `index.html` y exige que toda interpolación de
un nombre de jugador dentro de una plantilla (`${…}`) o de una concatenación pase por
`escaparHtml`. Al mirar el archivo entero cubre también la superficie que se escriba mañana.

Tres usos crudos son legítimos y están listados como excepción **por nombre de función**, no por
número de línea, para que mover código no las invalide:
`formatearFormacionParaCopiar` (texto plano al portapapeles), `__deletePlayer` (el mensaje va a
`openConfirm`, que escribe con `textContent`) y `explicacionesDelArmado` (las líneas se escapan
al insertarse, en `renderPorQueQuedaronAsi`). Cada excepción trae su propia aserción de que su
premisa sigue siendo cierta: si `openConfirm` pasara a usar `innerHTML`, el test falla aunque
nadie toque la lista. Una lista de excepciones que nadie revalida deja de ser una excepción y
pasa a ser un agujero.

Por qué no es un test de navegador: tres de las cuatro superficies escriben directamente sobre
el DOM en vez de devolver una cadena, y `layout.test.js` —el único harness con navegador—
devuelve 0 cuando Playwright no está instalado. Un test de fuente corre siempre.

## El test de la cancha

`cancha.test.js` cubre la parte de la cancha (rebanada 1 de
[equipos-en-el-campo](../docs/equipos-en-el-campo/)) que **no** necesita medir píxeles:
que las unidades de armado caigan en la línea correcta y en orden de dibujo, que una línea
de cinco o más se parta en dos sub-filas, que la dupla ocupe una sola posición, cómo se
abrevia el nombre y cómo se escapa.

Usa el mismo `extraer` de [harness.js](harness.js) que el motor, pero con lista propia de
declaraciones: el sandbox del motor no necesita nada de la cancha. Dos detalles que ese
recortador impone y que conviene saber antes de tocar `index.html`: corta un `const` en el
primer salto de línea a profundidad cero (así que una función de varias líneas va como
`function`), y no distingue una expresión regular de un string — un `"` dentro de `/.../`
le abre un string que cierra cientos de líneas después. Por eso `escaparHtml` escribe su
comilla como `\x22`.

Cada caso lleva el identificador de su escenario de la Spec en el título, entre comillas
("S-02a"), que es la convención de binding de [AGENTS.md](../AGENTS.md): los gates del
Implementation Plan la buscan con `grep`.

## Cómo está armado

El motor vive dentro del IIFE de `index.html` y no exporta nada. [harness.js](harness.js) recorta del archivo las declaraciones que necesita **por nombre** (`generarEquiposEstrategia3`, `asignarArquerosPorNiveles`, `construirUnidadDupla`, etc.) y las evalúa en un sandbox con `reglaEnabled`/`reglaParam` simulados. Así los tests corren contra el motor real sin duplicar código y sin tocar `index.html`.

Recortar por nombre y no por número de línea es a propósito: mover código dentro de `index.html` no rompe los tests. Renombrar o borrar una de esas funciones sí, y el test falla diciendo qué nombre no encontró.

Si algún día el motor se extrae a su propio archivo (lo que el Principio IV de la constitución favorece), lo único que cambia es de dónde lee `harness.js`.

## Los dos bloques

**BASELINE** — comportamiento actual, tiene que pasar hoy. Cuando un test de acá se rompe es una regresión y el runner devuelve 1.

**PENDIENTE** — lo que exigen las features todavía sin implementar. Falla a propósito y no hace fallar el runner. Cuando un pendiente pasa a `✓ ya cumple`, hay que moverlo al bloque BASELINE: pasa a ser comportamiento a preservar. El test `BUG vigente:` se borra cuando el pendiente que lo contradice queda cumplido.

**Hoy el bloque PENDIENTE está vacío**: `009` a `014` están implementadas y sus casos viven en BASELINE (`014 IMPLEMENTADA` en motor.test.js). La única feature sin implementar es `015-minimo-diferencia-alcanzable`, que sigue en `Draft` y no tiene casos escritos todavía.

## La Estrategia 4 ("Formación fija")

Arma igual que la Estrategia 3 y cambia una sola cosa: cómo elige el reparto entre los dos equipos. Por eso sus tests van en dos grupos:

> Se llamaba "Formación fija pareja" hasta el 2026-09-23, cuando la Estrategia 3 se retiró del catálogo de estrategias elegibles y le dejó el nombre. Lo que se retiró es la OPCIÓN, no el armado: `generarEquiposEstrategia3` sigue siendo el núcleo que la 4 llama con `balancePorLinea: true`, y los tests lo invocan directo sin esa opción — es la única forma de medir qué agrega el balance por línea, así que los dos grupos de abajo siguen valiendo tal cual.

- **Lo nuevo** — que las líneas queden parejas, que el total no se pase del margen configurado, y que con margen 0 nunca entregue un total peor que la Estrategia 3.
- **Lo heredado** — formación cumplida, nadie fuera de puesto, misma cantidad de jugadores por equipo, reparto de duplas y bloqueados. Es el grupo que importa cuando algo se rompe: una estrategia que empareja líneas rompiendo la formación no sirve para nada.

Hay dos tests clave, y hacen falta los dos porque el motor decide el armado en dos pasos: primero quién juega de qué (las posiciones) y después cómo se reparten los titulares entre los equipos.

**"el reparto elegido es el óptimo (fuerza bruta independiente)"** cubre el segundo paso. La estrategia se apoya en que enumera todos los repartos posibles y devuelve el mejor, no el mejor que encontró buscando. El test toma las posiciones que eligió el motor, genera las 2^n asignaciones de unidades a equipos por fuerza bruta, descarta las que rompen una restricción dura (cupo por posición y cupo de duplas, leídos del armado real) y comprueba que ninguna de las que quedan sea mejor. No usa la enumeración del motor: si hay un error ahí o en el costo, aparece acá.

**"el armado es el óptimo del espacio conjunto"** cubre los dos pasos a la vez, y es lo que el test anterior por sí solo no puede ver. Verificar el reparto partiendo de las posiciones que el motor eligió no dice nada sobre las posiciones que descartó: cuando varios escenarios de posiciones empatan en encaje, cuál se elija cambia el mejor balance por línea alcanzable. Este test enumera también ese eje —todos los escenarios empatados en el mejor encaje, cruzados con todos los repartos válidos de cada uno— y es el que exige FR-028. Tiene su variante con titulares bloqueados, donde el armado arranca parcialmente fijo y el espacio se restringe a los repartos que no mueven a nadie de equipo.

`PARTIDO_LINEAS_DESPAREJAS` en [fixtures.js](fixtures.js) es el partido del 2026-08-24 que motivó la estrategia: la 3 lo cerró con la diferencia total en 0.3 y la defensa despareja por 6.5, porque el mejor arquero y el mejor delantero cayeron en el mismo equipo y la defensa tuvo que pagar esos 7 puntos. Tiene dos líneas de un solo lugar por equipo con diferencias grandes (9 contra 6 en el arco, 8 contra 4 en el ataque), que es justamente lo que no se puede emparejar repartiendo: solo se puede elegir si se suman o se cancelan.

La feature `015-minimo-diferencia-alcanzable` no tiene tests acá: es comportamiento de mensajes, no del motor, y se verifica a mano en el navegador contra staging. De `012-puntajes-coherentes-panel`, el motor no tiene nada que decir, pero su FR-007 (que la fila de una dupla siga siendo operable en mobile) sí se verifica: es uno de los escenarios de [layout.test.js](layout.test.js).

## El test de layout (Principio V)

```sh
node tests/layout.test.js
LAYOUT_STRICT=1 node tests/layout.test.js
node tests/layout.test.js --solo=ficha      # un escenario, para iterar
```

Verifica lo único que el Principio V de la constitución exige y que **no se puede
verificar leyendo código**: que la interfaz no produzca scroll horizontal, ni deje
ningún elemento fuera del viewport, en ningún ancho desde el ancho mínimo
soportado (360px, declarado en el principio) hacia arriba.

### Arranca la aplicación real, no una maqueta

No hay copia de markup ni snapshot del CSS. El test sirve el `index.html` del repo
por HTTP y falsea **un solo global**: `firebase`. La aplicación hace
`firebase.initializeApp` + `firestore()` + `auth()` y de ahí en adelante todo pasa
por `window.storage`, `window.auth` y `resolveSession`, así que reemplazar ese
objeto ([fixtures-app.js](fixtures-app.js)) hace arrancar el código real completo
—los mismos renderers, el mismo CSS, los mismos contenedores— sin red y sin
credenciales.

Esto reemplazó un primer intento que armaba el markup en Node recortando las
funciones de render. Funcionaba, pero sólo servía para las que devuelven un
string: las que pintan una pestaña entera escriben en un contenedor con
`innerHTML`, y el markup de la fila del listado de jugadores está inline dentro de
`renderPlayersTab`, sin función que aislar. Falsear `firebase` cubre todas por
igual y no obliga a copiar ninguna cadena de contenedores.

Los datos salen de [fixtures-app.js](fixtures-app.js), que convierte
`PARTIDO_TESTIGO` de [fixtures.js](fixtures.js) —el plantel real de staging— a la
forma que la aplicación persiste. Se reusa a propósito: tiene los nombres largos
de verdad (`Leandro "cuñado" Lauty`, `Juan (Hijo de Claudio)`), que es lo que
empuja el ancho mínimo de una fila. Un fixture con nombres cortos no prueba nada.

Hay tres partidos, uno por estado, porque cada estado pinta una fila distinta: sin
inputs, con los tres inputs de carga de resultado, y con los stats de sólo lectura
(que llevan `white-space:nowrap`). Y los escenarios se corren con los dos roles
donde eso cambia el layout: `admin` pinta los controles de administración, que son
los que más ancho piden.

### Qué mide

**Dos comprobaciones, y hacen falta las dos.** El scroll horizontal es el síntoma
que ve el usuario. Pero un elemento puede salirse de su contenedor **sin** producir
scroll, si algo más arriba lo recorta: no scrollea y aun así esconde un control.
Ese fue el bug de `.match-card-top`, con los botones de admin en 379px dentro de un
contenedor que terminaba en 325px.

Se excluye lo invisible (`display:none`, `visibility:hidden`, `opacity:0`): un
tooltip oculto que se sale del viewport no molesta a nadie. Lo `position:fixed` en
cambio se mide igual —el toast, los overlays— porque ahí salirse del viewport es
exactamente el bug que se busca.

**Los anchos no son "los dispositivos populares"** sino los bordes donde el layout
cambia de forma: el piso, cada breakpoint del CSS (480, 560, 700) medido de los dos
lados, y la franja de tablet. Esa franja está porque es donde el desborde fue peor
(+206px a 600px) y donde es más fácil no mirar: es tentador leer "responsive" como
"mobile" y dar por sentado que arriba de 560px sobra lugar. Un dispositivo popular
puede caer lejos de todo borde y no probar nada.

### Los invariantes de alineación

Además del desborde, un escenario puede declarar uno o varios **invariantes**: aserciones
de layout que el contenido puede violar estando entero dentro del viewport. (`invariante`
para uno solo, `invariantes` para varios — los escenarios de la cancha declaran dos.)

Y puede declarar un **`comprobar(page)`**, para lo que no es layout: que la cancha aparezca
donde tiene que aparecer y no donde no, que el candado haga lo que dice, que abrir la
pantalla no escriba nada. No depende del ancho, así que corre una sola vez por escenario y
no trece. Nada de
esto produce scroll, así que la medición de desborde no lo ve — son dos preguntas
distintas sobre la misma pantalla. Hay dos, los dos por debajo de 560px:

- **Panel de equipos**: los inputs de carga de resultado, siempre en su propio
  renglón y centrados cuando el panel es angosto, y siempre en la misma línea que el
  nombre cuando es ancho. Dejarlo al wrap natural mezclaba filas de 39px con filas de
  69px según el largo del nombre.
- **La cancha**: que ninguna camiseta de una misma línea se encime con su vecina ni se
  salga del césped, y que el nombre no baje del cuerpo mínimo de 10.5px que fija el
  handoff. Nada de eso desborda la página: las camisetas pueden estar todas dentro del
  viewport y aun así pisarse.
- **El candado de la cancha**: que tenga nombre accesible —es solo-ícono— y que su
  objetivo táctil no baje de los 24px que tenía el botón de la lista que reemplaza. Por
  eso el botón mide 24px y la insignia visible va adentro, más chica: respetar el objetivo
  dibujando el candado a 24px tapaba un tercio de una camiseta de 42px.
- **Listado de jugadores**: los controles de administración, siempre en su propio
  renglón. Sin eso `.row-main` quedaba con 76px de ancho a 360px —los controles
  suman ~158px que no encogen— y adentro se apilaban el nombre en tres líneas y las
  estadísticas en cuatro, con filas de 94 a 130px.

**Un invariante flojo es peor que ninguno**, y el segundo lo fue en su primera
versión: aseguraba que el nombre no se partiera, que también se cumple con
`flex-wrap` sola. Pero sin el `flex-basis` el resultado es indeterminado — a 480px
quedaban 3 o 4 controles arriba en unas filas y 0 en otras, con alturas de 66 a
104px, o sea la misma irregularidad que el fix venía a sacar. Hay que asertar la
propiedad que importa (que TODOS los controles bajen), no un síntoma que se cumple
por casualidad.

El del panel de equipos asierta sobre el ancho del **panel**, no del viewport, igual
que la container query que gobierna esa regla en el CSS. El dato que lo obliga: el
panel mide 373px tanto a 901px de viewport como a 1400px, porque `.wrap` está
topeado en `max-width:760px`. O sea que el mismo panel angosto aparece en un
teléfono de 360px y en un monitor grande, y un umbral de viewport necesitaría dos
rangos disjuntos para cubrir el mismo fenómeno. Midiendo el panel, no queda ningún
ancho exento.

**Ojo con el content box.** Una container query mide el content box del contenedor,
no el border box: el panel de 528px con 16px de padding por lado se evalúa como
496px y matchea contra un umbral de 500. El invariante mide igual (`clientWidth`
menos los paddings), porque la primera versión comparaba el border box y discrepaba
con el CSS justo en el borde del umbral — el único lugar donde importa.

### Los tres resultados

`✗` es un desborde: la pantalla incumple el principio.

`!` es distinto y no hay que confundirlo — el escenario no se pudo **preparar**, o
sea el test no llegó a la pantalla y no midió nada. Suele significar que cambió un
selector o un flujo, y lo que hay que arreglar es el escenario, no el CSS. Se
reporta aparte por eso.

`–` es un escenario salteado a propósito, cuando la pantalla no existe con los
datos del fixture.

### La dependencia

Es el único test del repo que depende de algo externo, y no se puede evitar:
calcular un layout de CSS grid/flex requiere un motor de render. No hay forma de
verificar este principio con Node solo.

```sh
npx playwright install chromium && npm i playwright
```

Si Playwright no está, el test **avisa y no falla** (código 0), para que la
ausencia de un navegador no rompa a quien solo quiere correr el motor. Con
`LAYOUT_STRICT=1` la ausencia sí falla, que es lo que conviene en CI: un test que
nunca corre es peor que uno que falla, porque se lee como que todo está bien.

### Mirarlo en un navegador de verdad

```sh
node tools/servir-fixture.js
node tools/servir-fixture.js --rol=jugador --puerto=8123
```

Sirve la aplicación con los mismos datos y en los mismos estados que mide el
test, reemplazando los `<script>` del CDN de Firebase por el doble. El login
entra directo con cualquier credencial, no hay red y no se escribe nada.

Existe porque los escenarios que importan no se pueden abrir contra staging sin
modificarla: el principal es la pantalla de carga de resultado, que sólo aparece
con la inscripción cerrada, y cerrarla en staging es una escritura real.

Es la contraparte manual del test, y hace falta: **el test mide desborde, no
estética**. Que una fila envuelva garantiza que nada quede inalcanzable, pero si
la fila envuelta se lee bien es un juicio que ninguna aserción hace. Eso se mira
acá, con el emulador de dispositivo del navegador.

### Que pase no alcanza

Un test de layout verde no dice nada hasta que se lo ve fallar. Cuando se agrega un
escenario o un invariante, hay que revertir el fix que lo motiva y confirmar que lo
atrapa — el
Principio V lo exige, no es una sugerencia. Los escenarios se validaron así contra
el `index.html` previo al arreglo de `.teams-wrap`, y ahí apareció algo que la
verificación manual en el navegador no había encontrado: la fila de dupla desborda
además a 390px y 768px, que contra staging no se veía porque los partidos con dupla
tenían la inscripción abierta y no pintaban los inputs.

Los dos invariantes se validaron igual, y el del panel en las dos direcciones:
bajando el umbral de la container query a 0 falla donde el panel es angosto (360,
390, 430, 479 y toda la banda de dos columnas); subiéndolo a 900 falla donde es
ancho (600 a 900), avisando que los inputs bajaron habiendo lugar. Al del listado se
le quitó el `flex-basis` de `.row-main` y falla nombrando la fila y cuántos controles
quedaron arriba.

Esa validación es la que atrapó la primera versión floja del segundo invariante.
Sin ella habría entrado al repo un invariante que no asegura nada, que es peor que
no tenerlo: ocupa el lugar de una garantía sin serlo.

## Los tests del rol en el token

**[sesion.test.js](sesion.test.js)** — `resolveSession()`, que es la función que traduce el claim
del token a `window.session`. Recorta las declaraciones de `index.html` por nombre con
[harness.js](harness.js) y le inyecta un `user` de Firebase Auth falso cuyo
`getIdTokenResult(forzado)` devuelve claims distintos según se pida o no un token nuevo: eso es
lo que vuelve unitario el **corte** de la mudanza, que en la realidad depende de una sesión
abierta desde antes del cambio. Dos grupos de casos merecen atención:

- **El fail-closed no tiene rama propia.** `window.session` arranca en `jugador` y sólo se
  sobrescribe cuando el claim es *exactamente* la cadena `admin`. Los casos recorren todas las
  formas en que el claim puede venir mal —ausente, `null`, vacío, `Admin`, `administrador`, un
  número, un array, un objeto con `toString`— y ninguna da `admin`. La comparación es por
  igualdad exacta a propósito: con `==`, `['admin']` pasaría.
- **El refresco está acotado a uno por carga de página**, y eso es una propiedad sobre el número
  de llamadas, no sobre el resultado. El caso `rol/S-11c` corre 40 resoluciones al azar sobre el
  *mismo* sandbox —que es lo que representa una sola carga— y cuenta los pedidos forzados.

Los casos `rol/S-21a`, `rol/NFR-005`, `rol/FR-032`, `rol/TC-010` y `rol/TC-002` son aserciones
**sobre la fuente** de `index.html`, con el mismo mecanismo que usa `panel.test.js`. Es la única
forma de probar la *ausencia* de un camino de código: que no quede nada que lea una pista del rol
de `localStorage`, que ninguna línea ejecutable nombre `userRoles`, y que la lectura del token
viva sólo dentro de `resolveSession` y no se haya filtrado a la interfaz.


La feature [rol-en-el-token](../docs/rol-en-el-token/) mueve el rol de cada cuenta
(`admin`/`jugador`) de un documento de Firestore a un *custom claim* del token de Firebase
Auth. Eso deja dos superficies nuevas que probar, y una de ellas no vive en el repositorio.

**[rol-script.test.js](rol-script.test.js)** — el script [tools/rol.js](../tools/rol.js), que
es lo único que sabe escribir un claim. No necesita nada: el script recibe el Admin SDK **por
parámetro**, así que el test le inyecta un doble que anota cada escritura en una lista. Esa
lista es lo que vuelve verificable la afirmación importante de la Spec, que no es "el rechazo
tira" sino "el rechazo **no escribió nada**" — un rol inválido, una cuenta inexistente o una
llave ausente tienen que dejar la lista vacía. También fija el orden de las dos escrituras:
primero el claim (la fuente de verdad) y después el registro legible `userRoles`, porque si
falla la segunda lo que queda desactualizado es la consola y no los permisos. Al revés sería
la inconsistencia peligrosa.

**[reglas.test.js](reglas.test.js)** — el claim contra el proyecto Firebase de **staging**. Es
el único test que toca un proyecto de verdad, y no se puede evitar: las Firestore Security
Rules **no están versionadas**. Se publican a mano desde la consola de cada proyecto, así que
la única forma de saber qué autorizan es preguntárselo al proyecto. Entra por la API REST de
Identity Toolkit y de Firestore en vez de por el SDK de cliente, para no sumar una segunda
dependencia instalable: el token de la cuenta viaja como Bearer y las reglas se aplican igual.

Las credenciales salen del entorno, nunca del repositorio:

```sh
ROL_TEST_LLAVE=~/llaves/staging.json \
ROL_TEST_ADMIN_USER=... ROL_TEST_ADMIN_PASS=... \
ROL_TEST_JUGADOR_USER=... ROL_TEST_JUGADOR_PASS=... \
  node tests/reglas.test.js
```

Sigue el patrón de salteo de `layout.test.js`, con una vuelta más: el salteo es **parcial**.
La llave habilita los casos del script y las cuatro credenciales de cuenta habilitan los de
las reglas, así que quien tiene una sola de las dos cosas corre su mitad y ve declarada la
otra. Sin nada avisa y devuelve 0; con `REGLAS_STRICT=1` cualquier credencial que falte falla,
que es lo que conviene en CI. Ojo con dónde se apunta: el test **escribe** claims, y se niega
a correr si la llave no es la de staging.

## Medir, además de testear

Los tests responden "¿el motor cumple?" sobre unos pocos planteles elegidos. [tools/medir-motor.js](../tools/medir-motor.js) responde dos preguntas que un test no puede:

```sh
node tools/medir-motor.js verificar                     # los planteles del repo contra el óptimo
node tools/medir-motor.js buscar --cancha=9 --n=400     # busca planteles donde el motor NO sea óptimo
node tools/medir-motor.js comparar <commit>             # el motor actual contra el de ese commit
node tools/medir-motor.js volcar <semilla>              # imprime un plantel como código de fixture
node tools/medir-motor.js perf                          # cuánto tarda una generación
```

**¿CUÁNTO cuesta un problema?** Genera planteles al azar (con semilla, así que todo hallazgo se reproduce) y los compara contra el óptimo del espacio conjunto. La palanca es `--mezcla`, la proporción de titulares con posición secundaria cargada: es lo que controla cuántos escenarios de encaje empatan, o sea cuán duro es el caso. Sin esto, el gap del desempate de encaje (FR-028) parecía teórico; medido, resultó que en planteles con empate el motor se quedaba corto en cerca de la mitad de los casos, hasta por 4.5 puntos en una línea. Eso es lo que justificó el arreglo.

**¿El motor de hace N commits se comportaba distinto?** `comparar` vuelca el `index.html` de un commit a un temporal, lo carga con el mismo harness y corre las dos versiones sobre los mismos planteles. Es lo que se usó para elegir los fixtures de regresión: un fixture donde el motor viejo ya acertaba no protege de nada. `PARTIDO_CANCHA9_EMPATE` salió de ahí — el motor previo al arreglo fallaba en el 41% de los planteles de cancha de 9, y ese es uno de los peores.

### Medir el arranque

[tools/medir-arranque.js](../tools/medir-arranque.js) responde las dos preguntas que el doble de
Firebase no puede, porque no tiene red: **cuánto tarda** la barra de solapas en quedar pintada
contra Firebase de verdad, y **cuántas lecturas** cuesta un arranque.

```sh
ROL_MEDIR_USER=admin ROL_MEDIR_PASS=... node tools/medir-arranque.js --caso=vigente
ROL_MEDIR_USER=admin ROL_MEDIR_PASS=... node tools/medir-arranque.js --caso=vencido
node tools/medir-arranque.js --caso=vigente --lecturas   # sólo el conteo por colección
```

Cuenta las lecturas envolviendo `firebase.firestore` **antes** de que arranque la aplicación, y
es exacto porque la aplicación tiene exactamente tres puntos de acceso a Firestore y todos pasan
por ahí. Lo que este conteo **no** ve son los `get()` que hacen las propias Security Rules: esos
no los ejecuta el cliente, y para ésos la evidencia es el texto publicado más el panel de uso de
la consola de Firebase.

El caso `vencido` no espera una hora: vacía el claim `rol` del primer token que el SDK entrega,
lo que fuerza el mismo intercambio de red contra el endpoint de tokens que el SDK hace cuando el
token expira solo. Es el mismo mecanismo, no la misma corrida — y por eso el marcador
`[UNVERIFIED]` de `NFR-001b` en la Spec sigue abierto en ese punto.

Mide contra **staging**: sirve el `index.html` del repo en 127.0.0.1, y cualquier hostname que no
sea el de GitHub Pages hace que la aplicación se conecte al proyecto de staging. Sólo lee.

El ciclo completo es `comparar` → una semilla interesante → `volcar` → fixture nuevo. Los dos fixtures sintéticos de [fixtures.js](fixtures.js) llevan anotado el comando que los regenera exacto.

La definición de "óptimo" vive en [optimo-conjunto.js](optimo-conjunto.js) y la comparten los tests y la herramienta a propósito: si cada uno tuviera la suya, una podría pasar mientras la otra falla.

## El partido testigo

[fixtures.js](fixtures.js) tiene el plantel real que motivó las tres features, leído de la base de staging: 18 jugadores, dos duplas de rotación, un único candidato a arquero que entra por posición secundaria. Antes de `011`, el motor sobre ese plantel reproducía exactamente el armado que se vio en la aplicación (Blanco 51.8 / Negro 51.3), incluido el bug: la dupla que no cubre Delantero terminaba de Delantero. Hoy da 50.8 / 51.3 con la formación cumplida en los dos equipos y la misma diferencia de puntaje, que es el piso de ese plantel.

Los tests de reparto de duplas se corren con **todos los órdenes de convocatoria** (rotaciones de la lista de unidades). Sin eso pasaban por casualidad: con el orden "natural" el reparto greedy acierta, y falla recién en otros órdenes. Una garantía que solo vale para algunos órdenes no es una garantía.
