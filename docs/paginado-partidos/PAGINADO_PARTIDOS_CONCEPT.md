# Paginado del listado de partidos — Concept Note

> **Status:** Draft · **Date:** 2026-11-30 · **Owner:** Lucas Manoukian
>
> **Reviewers:** *pending*
>
> **Spec:** [PAGINADO_PARTIDOS_SPEC.md](./PAGINADO_PARTIDOS_SPEC.md) · **Implementation plan:** [PAGINADO_PARTIDOS_IMPLEMENTATION_PLAN.md](./PAGINADO_PARTIDOS_IMPLEMENTATION_PLAN.md)

## 1. TL;DR

Hoy la solapa Partidos muestra todos los partidos juntos, del más nuevo al más
viejo, sin límite. Con un volumen previsto de hasta ~500 partidos por grupo
(`AGENTS.md`, "Volumen esperado"), el listado se vuelve una tira interminable.
Se propone **paginar ese listado**: 10 partidos por página de entrada, con un
selector para pasar a 25, 50 o 100 (`D-02`), un texto "Mostrando 1–10 de N
partidos", botones Anterior y Siguiente y números de página con elipsis
(`D-07`). Es para todas las cuentas, `admin` y `jugador`. La decisión que el
lector debe conocer antes que ninguna otra: **la cantidad elegida se recuerda
por cuenta** (`D-03`), y se guarda en el documento de preferencias que cada
cuenta ya tiene para el orden de jugadores. Así no hay que publicar reglas de
Firestore nuevas (`D-04`). El listado de Jugadores queda afuera (`D-01`).

## 2. Problem statement

- **Pain 1 — un listado sin fin.** `renderMatchList` dibuja una tarjeta por
  cada partido guardado, sin corte
  ([index.html:7581-7616](../../index.html#L7581-L7616)). Cada partido
  finalizado suma además su resultado con los goleadores
  (`matchResultSummaryHtml`,
  [index.html:7619-7659](../../index.html#L7619-L7659)), así que cada tarjeta
  ocupa varios renglones. Con decenas de partidos, llegar a uno viejo es
  scrollear mucho, sobre todo en el celular.
- **Pain 2 — el volumen previsto ya es grande.** `AGENTS.md` fija el diseño
  para hasta ~500 partidos por grupo. Con un partido por semana, son
  casi diez años de partidos en una sola tira (500 / 52 ≈ 9,6). `[INFERRED — el owner no dio la
  cantidad actual de partidos en producción; la cuenta sale del techo de
  AGENTS.md]`

## 3. Goals

- Que el listado de partidos muestre de entrada sólo los 10 más recientes, y
  que llegar a cualquier otro partido lleve pocos toques.
- Que cada cuenta pueda elegir ver 10, 25, 50 o 100 partidos por página, y que
  esa elección se mantenga en su próxima visita, en cualquier dispositivo.
- Que el usuario sepa en todo momento qué parte del total está viendo
  ("Mostrando 11–20 de 48 partidos").
- Que entrar a un partido y volver no le haga perder la página en la que
  estaba.

## 4. Non-goals

- **Cambiar cómo se cargan los partidos.** Todos los partidos viajan juntos en
  un solo documento, `data/partidos`
  ([index.html:2307](../../index.html#L2307),
  [index.html:2347](../../index.html#L2347)). El paginado corta lo que se
  dibuja, no lo que se descarga.
- **Buscar o filtrar partidos.** El listado no tiene buscador ni filtros hoy y
  esta feature no los agrega.
- **Cambiar el orden del listado.** Sigue siendo del más nuevo al más viejo
  por fecha ([index.html:7593](../../index.html#L7593)).
- **Tocar el motor de generación de equipos.** No genera nada ni aparece en el
  resumen de generación.

## 5. Vision / desired end state

Un jugador abre la aplicación el lunes para ver cómo salió el partido del
jueves. La solapa Partidos le muestra los 10 más recientes. Arriba dice
"Mostrando 1–10 de 48 partidos". Abajo están los botones Anterior y Siguiente,
los números de página y el selector "Resultados por página" en 10.

Quiere ver un partido de hace tres meses. Toca la página 2, entra al partido,
mira los goleadores y toca "Volver a partidos". Vuelve a la página 2, no a la
1. Como prefiere ver más de una vez, elige 50 en el selector. A la semana
siguiente entra desde la computadora y el listado ya le muestra 50 por página.

El administrador, con su propia cuenta, sigue viendo 10 por página: la
elección de cada uno es suya.

### 5.1 System context diagram

No aplica. La feature vive dentro de la aplicación existente (`index.html`) y
usa el mismo Firestore que ya usa. No cruza ningún límite de sistema nuevo.

### 5.2 Security posture (`MD-31`)

- **Feature exposure** — Una entrada nueva: la cantidad por página que elige
  cada cuenta autenticada (`admin` o `jugador`), que se escribe en Firestore y
  se vuelve a leer en la próxima visita. Ese valor se puede alterar desde la
  consola del navegador o con una escritura directa al documento de la propia
  cuenta, así que al leerlo hay que aceptar sólo 10, 25, 50 o 100.
- **Data sensitivity** — Ninguna regulada. Un número de preferencia de
  pantalla, sin datos personales. Ninguna cuenta lee la preferencia de otra
  ([`firestore-rules.md` §3](../rol-en-el-token/contracts/firestore-rules.md),
  fila `preferenciasOrden/{uid}`).
- **Deployment surface** — Aplicación estática en GitHub Pages, sin cambios.
  No se agregan colecciones ni reglas de Firestore (`D-04`).

## 6. Context & background

- **Existing system** — La solapa Partidos tiene dos vistas: el listado
  (`#matchesListView`) y el detalle de un partido (`#matchDetailView`)
  ([index.html:1333-1345](../../index.html#L1333-L1345)). `renderMatchesTab`
  elige cuál dibujar según `currentMatchId`
  ([index.html:7544-7547](../../index.html#L7544-L7547)). Abrir un partido
  pone ese id ([index.html:7703-7710](../../index.html#L7703-L7710)) y "Volver
  a partidos" lo borra ([index.html:8224-8227](../../index.html#L8224-L8227)).
  No hay rutas en la URL: todo es memoria de la página.
- **Related work** — `orden-por-columnas` creó la única preferencia de
  pantalla que hoy se recuerda por cuenta: el orden del listado de Jugadores,
  en `preferenciasOrden/{uid}`
  ([index.html:1547-1566](../../index.html#L1547-L1566)). Se lee al arrancar,
  junto con los demás documentos
  ([index.html:2310-2321](../../index.html#L2310-L2321)).
- **Organisational context** — Pedido directo del owner el 2026-11-30, con una
  imagen de referencia (§17). La idea ya estaba en `Roadmap.md:89`, para
  Jugadores y Partidos y con 10 / 25 / 50. El owner primero sumó Jugadores y
  después lo sacó, al ver que el paginado choca con el arrastre manual de ese
  listado (§9.1, `D-01`).

### 6.5 Sources & Origins (`MD-25`)

**Codebase evidence**

- [index.html:7581-7616](../../index.html#L7581-L7616) — `renderMatchList`:
  estado vacío si no hay partidos; si hay, copia `matches`, la ordena por
  fecha descendente y dibuja todas las tarjetas en `#matchList`. Es el único
  lugar a paginar (`D-05`, §4).
- [index.html:7619-7659](../../index.html#L7619-L7659) —
  `matchResultSummaryHtml`: la tarjeta de un finalizado suma el resultado y
  los goleadores. Por eso cada tarjeta es alta (Pain 1).
- [index.html:1333-1341](../../index.html#L1333-L1341) — el marcado de la
  solapa: `.controls` con "+ Nuevo partido" arriba y `#matchList` abajo. El
  paginador va en esta vista.
- [index.html:7544-7547](../../index.html#L7544-L7547),
  [index.html:7703-7710](../../index.html#L7703-L7710),
  [index.html:8224-8227](../../index.html#L8224-L8227) — abrir y volver de un
  partido sólo cambian `currentMatchId` y repintan. Sin rutas en la URL, la
  página actual puede vivir en memoria y sobrevivir a la vuelta (`D-06`).
- [index.html:2307](../../index.html#L2307),
  [index.html:2347](../../index.html#L2347) — todos los partidos llegan en el
  documento `partidos`, para los dos roles (§4).
- [index.html:1547-1566](../../index.html#L1547-L1566) —
  `window.preferenciaDeOrden`: `leer()` devuelve `doc.data().value`;
  `guardar(valor)` hace `.set({ value: valor })`, que **reemplaza el documento
  entero**. Si el tamaño de página se suma a ese documento, guardar el orden
  borraría el tamaño, y al revés. Hay que resolverlo (`D-04`, §11).
- [index.html:2310-2321](../../index.html#L2310-L2321) — la preferencia de
  orden se pide junto con los demás documentos al arrancar, no después
  (`orden-por-columnas` `TC-015`). El tamaño de página viaja en esa misma
  lectura (`D-04`).
- [index.html:120](../../index.html#L120) — `.filter-select`: el desplegable
  que ya usa la solapa Jugadores (borde de tinta, chevron, `--radius-control`)
  ([index.html:1286-1294](../../index.html#L1286-L1294)). Candidato para
  "Resultados por página" (`D-07`).
- [index.html:300](../../index.html#L300) — `.match-list` es una columna
  flexible con `gap: 10px`; el paginador va fuera de ella.
- [tests/reglas.test.js:570-590](../../tests/reglas.test.js#L570-L590) — los
  casos `orden/S-20`, `S-20a` y `S-20b` prueban que una cuenta no lee ni
  escribe la preferencia de otra; `S-20c` (línea 591) y `S-20f` (línea 628),
  que una cuenta sin claim `rol` no toca la suya y que una con rol sí. Todos
  escriben sólo el campo `value`. Que también protejan un campo nuevo es
  `[INFERRED — la regla no restringe campos (firestore-rules.md:298-300);
  ningún caso escribe otro campo]`: la Spec pide un caso que lo escriba
  (`D-04`, §16).
- [tests/orden.test.js:338-346](../../tests/orden.test.js#L338-L346) —
  `orden/TC-013`: falla si `preferenciasOrden` o `currentUser` aparecen fuera
  del bloque `window.preferenciaDeOrden`. Es la interfaz que fijó
  `orden-por-columnas` `TD-02` (comentario en
  [index.html:1547-1551](../../index.html#L1547-L1551)): el resto del código
  sólo conoce `leer()` y `guardar(valor)`, y `leer()` devuelve sólo `value`.
  Guardar el tamaño ahí obliga a que todo lo que nombre la colección o la
  cuenta quede dentro del mismo bloque (`D-04`).
- [index.html:8476-8496](../../index.html#L8476-L8496) — `clearRenderedState`
  vacía a mano el estado en memoria al cerrar sesión (`currentMatchId`,
  `puntajesOcultos`, la solapa activa) para que nada de una cuenta sobreviva
  en la siguiente. La página actual y el tamaño leído tienen que entrar ahí
  (`D-10`).
- [tests/layout.test.js:1245](../../tests/layout.test.js#L1245),
  [:4584](../../tests/layout.test.js#L4584),
  [:4590](../../tests/layout.test.js#L4590),
  [:5180](../../tests/layout.test.js#L5180) — escenarios existentes que
  cuentan tarjetas de `#matchList` o hacen clic en una por fecha. Los datos de
  ejemplo traen 5 partidos (hay 5 `id: 'm-…'` en el archivo), menos que una
  página de 10, así que no deberían cambiar. Riesgo de §11.

**Industry-standard evidence**

- *Regulatory:* WCAG 2.1 (<https://www.w3.org/TR/WCAG21/>), verificado el
  2026-11-30 contra la página del W3C:
  - Criterio 4.1.2 *Name, Role, Value*, nivel A: "the name and role can be
    programmatically determined; states, properties, and values that can be
    set by the user can be programmatically set". Los números de página son
    botones de un solo carácter y necesitan un nombre accesible ("Página 3"),
    y la página actual tiene que exponer que es la actual (`OPEN-Q-07`).
  - Criterio 2.5.5 *Target Size*, nivel AAA: "at least 44 by 44 CSS pixels".
    No obliga en AA, pero el proyecto ya usa 44 px como tamaño de toque
    (`.panel-icono`, [index.html:899](../../index.html#L899)), y eso pesa en
    cuántos números entran a 360 px (`OPEN-Q-03`).
- *Architectural:* ninguna restricción más allá de las del proyecto.
- *Style / project convention:* [`AGENTS.md`](../../AGENTS.md) — Simplicidad
  ante todo; persistencia sólo en Firestore, nunca en localStorage como fuente
  de datos (`D-03`); Responsive desde 360 px, con escenario nuevo en
  `tests/layout.test.js` que se vea fallar; Design system como fuente de
  verdad de UI. Design system en
  [`.claude/skills/football-app-design/`](../../.claude/skills/football-app-design/):
  - No tiene un componente de paginado. Se buscó "pagin", "Anterior" y
    "Siguiente" en toda la carpeta; la única coincidencia es "la siguiente
    acción", en un texto sobre estados vacíos
    ([`readme.md:79`](../../.claude/skills/football-app-design/readme.md))
    (`D-07`).
  - `Button` `tertiary`: blanco con línea fina de tinta, radio
    `--radius-button` 24 px, 48 px de alto
    ([`Button.prompt.md`](../../.claude/skills/football-app-design/components/core/Button.prompt.md)).
    Candidato para Anterior y Siguiente (`D-07`).
  - `IconButton` `outline`: circular, línea fina de tinta, 40 px por defecto
    ([`IconButton.prompt.md`](../../.claude/skills/football-app-design/components/core/IconButton.prompt.md)).
    Candidato para los números de página (`D-07`).
  - "Selected (fila de tabla, chip de formación, fila de sidebar) es el
    relleno verde pálido con texto en tinta bosque"
    ([`readme.md:182`](../../.claude/skills/football-app-design/readme.md)).
    La página actual va así, y no en negro como en la referencia (`D-08`,
    confirmada por el owner).
  - `primary` verde "debe aparecer una vez por vista"
    ([`Button.prompt.md`](../../.claude/skills/football-app-design/components/core/Button.prompt.md)).
    En esta vista ya lo usa "+ Nuevo partido", así que el paginador no lo usa
    (`D-08`).
  - Los números van en dígitos, siempre
    ([`readme.md:66`](../../.claude/skills/football-app-design/readme.md)), y
    son tabulares donde se comparan
    ([`readme.md:116`](../../.claude/skills/football-app-design/readme.md)).

**Prior-art evidence**

- [`orden-por-columnas`](../orden-por-columnas/) — la preferencia de pantalla
  por cuenta en `preferenciasOrden/{uid}`, y sus reglas
  ([`firestore-rules.md` §3 y §4](../rol-en-el-token/contracts/firestore-rules.md),
  líneas 237 y 298-300): "la lee y la escribe sólo la cuenta cuyo `uid` es el
  del documento, y sólo con `rol` `admin` o `jugador`". La regla no restringe
  qué campos lleva el documento (`D-04`).
- [`ORDEN_POR_COLUMNAS_SPEC.md`](../orden-por-columnas/ORDEN_POR_COLUMNAS_SPEC.md)
  — `TC-014` (línea 199) fija un documento por cuenta, con el `uid` como
  identificador y una regla de ruta explícita, pero no la forma del documento:
  "la forma del documento de preferencia" queda libre para el Plan (línea
  790). Sumarle un campo no contradice esa Spec. `NFR-002` (línea 441) pide
  que la colección de preferencias sume exactamente una lectura al arranque;
  reutilizar el documento la mantiene en una (`D-04`).
- [`001-organizacion-partidos/spec.md`](../001-organizacion-partidos/spec.md)
  — no tiene un requisito sobre cómo se muestra el listado de partidos (se
  buscó "lista", "listado" y "ordenad"; sólo aparece "listado" de paso, en las
  líneas 34 y 84). No hay parte que declarar reemplazada.
- [`ocultar-puntajes`](../ocultar-puntajes/OCULTAR_PUNTAJES_CONCEPT.md) §9.3 —
  difirió recordar el estado del ojo por cuenta, por dos motivos: una lectura
  y una escritura más en Firestore, y el riesgo de quedarse armando sin ver
  los números sin recordar por qué. Acá el segundo no aplica, porque un tamaño
  de página no esconde nada (§9.2), y el primero se evita en la lectura
  reutilizando el documento que ya se lee al arrancar (`D-04`).
- [`EDITAR_FECHA_PARTIDO_SPEC.md`](../editar-fecha-partido/EDITAR_FECHA_PARTIDO_SPEC.md)
  — `FR-042` (líneas 339-341): al cambiar la fecha, la lista muestra el
  partido en la posición que le toca por la fecha nueva, así que puede pasar a
  otra página (`OPEN-Q-02`). `FR-050` (líneas 359-362): entre fechas iguales,
  el orden es el guardado, que es estable. Eso garantiza que cada partido cae
  en una sola página.
- Productos pares: el patrón de la referencia (texto "Mostrando X–Y de N",
  Anterior / Siguiente, números con elipsis, selector de tamaño) es el
  paginador de tabla habitual. `[INFERRED — por conocimiento general; no se
  investigaron productos concretos (§7.1)]`

## 7. Research & industry context

### 7.1 How established products handle this

No se investigó. El owner trajo la referencia visual y fijó las opciones. No
queda una decisión abierta que un producto par pudiera resolver mejor que esa
referencia y el design system.

### 7.2 Relevant prior art / papers / standards

- WCAG 2.1, criterio 4.1.2 — botones de número sin texto descriptivo y una
  página actual que tiene que anunciarse (§6.5).

### 7.3 Proofs of concept

No hubo PoC. El comportamiento se deduce del código leído en §6.5.

## 8. Proposed direction

### 8.1 Approach

`renderMatchList` sigue ordenando todos los partidos del más nuevo al más
viejo. En vez de dibujarlos todos, dibuja sólo los de la página actual. Debajo
del listado aparece un paginador armado con piezas del design system: el texto
"Mostrando X–Y de N partidos", los botones Anterior y Siguiente, los números
de página con elipsis cuando son muchos, y el selector "Resultados por página".

La página actual vive en la memoria de la página. Sobrevive a entrar y salir
de un partido y vuelve a la 1 al recargar y al cerrar sesión (`D-10`). La
cantidad por página se lee de la
preferencia de la cuenta al arrancar, y se guarda cada vez que la cuenta la
cambia.

### 8.2 Information / data model sketch

- **Tamaño de página** — por cuenta, persistido. Uno de 10, 25, 50 o 100; 10
  si no hay valor guardado o si el guardado no es uno de esos cuatro. Vive
  junto a la preferencia de orden, en el mismo documento de la cuenta (`D-04`).
- **Página actual** — en memoria, no persistida. Arranca en 1.

No hay entidades nuevas. El documento `data/partidos` no cambia.

## 9. Alternatives considered

### 9.1 Paginar también el listado de Jugadores

- **Description:** el mismo paginador en las dos solapas, como decía
  `Roadmap.md:89`.
- **Pros:** una sola feature para los dos listados largos.
- **Cons:** en Jugadores toda fila se puede arrastrar para reordenar a mano
  (`orden-por-columnas` `FR-030`,
  [index.html:3012-3013](../../index.html#L3012-L3013)). Con páginas, no se
  puede llevar un jugador de una página a otra. Además ese listado tiene
  buscador, dos filtros y orden por columnas, y cada uno tiene que interactuar
  con la página actual.
- **Decision:** Deferred — el owner lo sacó el 2026-11-30 al ver el choque con
  el arrastre. Queda en `Roadmap.md` (§14).

### 9.2 No recordar la cantidad elegida

- **Description:** la cantidad vale mientras la página está abierta y vuelve a
  10 al recargar.
- **Pros:** cero lecturas y escrituras nuevas en Firestore.
- **Cons:** quien prefiere ver 50 tiene que elegirlo en cada visita.
- **Decision:** Rejected — el owner eligió recordarla por cuenta.

### 9.3 Guardarla en un documento nuevo de Firestore

- **Description:** una colección nueva, p. ej. `preferenciasListado/{uid}`.
- **Pros:** el nombre dice lo que guarda; el orden y el tamaño no comparten
  documento.
- **Cons:** las reglas de Firestore no viven en el repositorio y se publican a
  mano desde la consola, en staging y en producción
  ([`firestore-rules.md:19-20`](../rol-en-el-token/contracts/firestore-rules.md)).
  Una colección nueva sin su regla queda denegada para todos. Suma además una
  lectura al arranque.
- **Contra qué se pesó:** reutilizar el documento existente tampoco es gratis.
  Ata el campo nuevo a la interfaz `window.preferenciaDeOrden`, que fijó
  `orden-por-columnas` `TD-02` y protege `orden/TC-013` (§6.5), y abre la
  ventana de la pestaña vieja (§11).
- **Decision:** Rejected — el owner eligió el documento existente el
  2026-11-30, conociendo los dos costos (`D-04`).

### 9.4 Guardarla en el navegador (localStorage)

- **Description:** recordar la cantidad en el navegador de cada dispositivo.
- **Pros:** sin lecturas ni escrituras a Firestore.
- **Cons:** `AGENTS.md` prohíbe localStorage como fuente de datos; además no
  se recordaría al cambiar de dispositivo.
- **Decision:** Rejected.

### 9.5 "Cargar más" o scroll infinito

- **Description:** un botón al pie que suma 10 partidos más, o que se sumen
  solos al llegar al final.
- **Pros:** menos controles en pantalla.
- **Cons:** no permite saltar a un partido viejo; no es lo que muestra la
  referencia del owner.
- **Decision:** Rejected.

## 10. Key decisions

| ID | Decision | Rationale | Reversibility |
|---|---|---|---|
| D-01 | Se pagina sólo el listado de la solapa Partidos. El listado de Jugadores no cambia | El owner lo eligió el 2026-11-30, después de sumarlo y sacarlo al ver el choque con el arrastre manual (§9.1) | Easy |
| D-02 | Opciones de cantidad por página: 10, 25, 50 y 100. Por defecto, 10 | Pedido del owner el 2026-11-30. Reemplaza el 10 / 25 / 50 de `Roadmap.md:89` | Easy |
| D-03 | La cantidad elegida se recuerda por cuenta, para `admin` y `jugador`, y vale en cualquier dispositivo. Sin sesión no hay listado, así que no hay caso sin cuenta | Elegido por el owner el 2026-11-30 (§9.2). Persistencia en Firestore por `AGENTS.md` (§9.4) | Easy |
| D-04 | La cantidad se guarda como un campo más del documento `preferenciasOrden/{uid}` que ya tiene cada cuenta. No se agregan colecciones ni reglas de Firestore. Guardar el orden no puede borrar la cantidad, y guardar la cantidad no puede borrar el orden; un documento que sólo tiene uno de los dos vale con el otro en su valor por defecto. Se lee en la misma lectura de arranque que el orden. Todo código que nombre la colección o la cuenta vive dentro de `window.preferenciaDeOrden` (`orden-por-columnas` `TD-02`, `orden/TC-013`); si esa interfaz se amplía o no lo decide el Plan *(enmendado al escribir la Spec: antes decía que se amplía, pero el orden ya se guarda como un paquete JSON en `value`, [index.html:2946-2948](../../index.html#L2946-L2948), y la lectura ignora las claves que no conoce, [index.html:2874-2886](../../index.html#L2874-L2886), así que hay al menos un camino que no la toca)*. Se acepta que, mientras alguien tenga abierta una pestaña con la versión anterior, guardar el orden desde ahí borre la cantidad hasta que esa pestaña se recargue | Confirmada por el owner el 2026-11-30, después de conocer el costo de la interfaz y el de la pestaña vieja (§9.3, §17). Evita publicar reglas a mano y mantiene una sola lectura al arranque (`orden-por-columnas` `NFR-002`). La regla vigente no restringe campos (§6.5). El nombre del documento queda impreciso | Medium — cambiar de documento después implica migrar los valores guardados, publicar reglas y volver a tocar la interfaz que protege `orden/TC-013` |
| D-05 | El paginado sólo corta lo que se dibuja. No cambia cómo se cargan ni cómo se ordenan los partidos, ni el motor | Simplicidad ante todo; todos los partidos ya llegan en un documento (§4) | Easy |
| D-06 | La página actual vive en memoria y no se guarda. (a) Entrar a un partido y volver conserva la página. (b) Recargar vuelve a la 1, aunque la cantidad por página sí se recuerde | (a) Elegido por el owner el 2026-11-30, primera ronda. (b) Confirmado por el owner el 2026-11-30, tercera ronda (§17): al recargar se ven los más recientes | Easy |
| D-07 | Lo visual se arma sólo con piezas del design system, que no tiene paginador propio, sin inventar colores, radios ni sombras. Números en dígitos tabulares. Cuántos números se ven y dónde va la elipsis lo fija la Spec. Asignación propuesta, `[INFERRED — elegida al redactar; la Spec puede cambiarla dentro del design system]`: Anterior y Siguiente con la forma de `Button` `tertiary`; los números con la forma de `IconButton` `outline`; "Resultados por página" con el desplegable `.filter-select` que ya usa Jugadores; el texto "Mostrando X–Y de N partidos" en el tono atenuado de los textos secundarios | Pedido del owner: "usá componentes del design system nuestro". Es el paso 2 del orden de resolución de `AGENTS.md` (combinación de tokens existentes) | Easy |
| D-08 | La página actual se marca con el estado "Selected" del design system (verde pálido con texto en tinta bosque), no con el relleno negro de la referencia. Ningún control del paginador usa el verde `primary`. La referencia del owner aporta la estructura (qué elementos hay y en qué orden), no el estilo | Confirmado por el owner el 2026-11-30: "el ejemplo lo tomé de uno que encontré, siempre respetar el design system" (§17). `readme.md:182` define así lo seleccionado; `primary` va una vez por vista y ya lo usa "+ Nuevo partido" (§6.5) | Easy |
| D-09 | Con una sola página, se ven el texto y el selector, pero no Anterior, Siguiente ni los números. Sin partidos, se ve el estado vacío de hoy y ningún paginador | Elegido por el owner el 2026-11-30 para el caso de una página. El caso sin partidos es `[INFERRED]`: "Mostrando 0–0 de 0" no aporta nada junto al estado vacío | Easy |
| D-10 | Al cerrar sesión, la página actual vuelve a la 1 y la cantidad leída se descarta. La cuenta que entra después ve la página 1 con su propia cantidad, o 10 si no tiene una guardada o si la lectura falla; nunca la de la cuenta anterior | `[INFERRED]` de una obligación vigente: `clearRenderedState` vacía todo estado en memoria al cerrar sesión para que nada de una cuenta llegue a la siguiente (`index.html:8476-8496`, `007-permisos-por-usuario` `FR-003`/`FR-004`), y `ocultar-puntajes` hizo lo mismo con el ojo (`FR-018`). Detectado por la crítica independiente (hallazgo 5) | Easy |

## 11. Risks

| Risk | Severity | Likelihood | Mitigation idea |
|---|---|---|---|
| Guardar el orden de Jugadores borra la cantidad por página, o al revés, porque las dos van al mismo documento y hoy la escritura lo reemplaza entero (§6.5) | Med | High si no se cambia la escritura | `D-04` lo prohíbe. La Spec agrega un escenario: cambiar una preferencia y después la otra, y recargar con las dos |
| A 360 px no entran en un renglón Anterior, los números y Siguiente (en la referencia son 5 círculos de 40-48 px más dos botones anchos) | Med | High | La Spec declara el comportamiento desde 360 px (`OPEN-Q-03`); el Plan agrega un escenario a `tests/layout.test.js` que se vea fallar |
| Un valor alterado en el documento (p. ej. 100000 o un texto) deja la página sin paginar o rompe el cálculo | Low | Low — sólo con la consola, sobre la propia cuenta | Aceptar sólo 10, 25, 50 o 100 al leer; cualquier otro valor vale 10 (§5.2) |
| Borrar el último partido de la última página deja una página vacía, o crear uno nuevo lo pone en una página que no se está viendo | Low | Med | La Spec fija qué página se muestra en cada caso (`OPEN-Q-02`) |
| Guardar la preferencia falla (sin conexión, reglas) y el usuario cree que quedó guardada | Low | Low | La Spec fija qué se ve (`OPEN-Q-05`). El listado ya cambió de tamaño en pantalla, así que el impacto es sólo en la próxima visita |
| Un nombre de documento que dice "orden" y guarda otra cosa confunde a quien lo lea después | Low | Med | El código que lo usa lo explica en un comentario; la Spec deja el reemplazo de §3/§4 de `firestore-rules.md` sin cambios y anota el campo nuevo |
| Una pestaña abierta con la versión anterior guarda el orden reemplazando el documento entero y borra la cantidad recién guardada (GitHub Pages publica el cambio sin forzar recarga) | Low | Low — hace falta una pestaña vieja abierta y un cambio de orden desde ella | Aceptado por el owner (`D-04`). En el peor caso la cuenta vuelve a 10 y elige otra vez; desaparece cuando todas las pestañas se recargan |
| Ampliar `window.preferenciaDeOrden` rompe el orden de Jugadores, o el código nuevo queda fuera del bloque y falla `orden/TC-013` | Med | Med | `D-04` fija que todo vive dentro del bloque; `node tests/orden.test.js` lo detecta. La Spec pide un escenario de que el orden sigue igual después de guardar una cantidad |
| La página actual o la cantidad de una cuenta sobreviven al cierre de sesión y la siguiente cuenta las hereda | Med | Med si se olvida `clearRenderedState` | `D-10`; la Spec agrega un escenario de cambio de cuenta en la misma pestaña |
| Escenarios existentes de `tests/layout.test.js` que cuentan tarjetas o hacen clic en una por fecha dejan de verla si los datos de ejemplo superan una página | Low | Low — hoy son 5 partidos (§6.5) | El Plan corre `node tests/layout.test.js` completo en la rama y revisa esos cuatro escenarios |

## 12. Success signals

- Al abrir la solapa Partidos con más de 10 partidos guardados, se ven
  exactamente 10 tarjetas, las 10 más recientes.
- Una cuenta que elige 50, recarga o entra desde otro dispositivo, ve 50
  tarjetas por página.
- Ningún partido queda en dos páginas ni en ninguna: recorrer todas las
  páginas muestra cada partido una vez.

Las tres se comprueban a mano o con un test. La aplicación no mide uso, así
que si el paginado ayuda en la práctica lo juzga el owner.

## 13. Dependencies & stakeholders

### 13.1 Dependencies

- **Services / vendors:** ninguno nuevo. Firestore, en el documento
  `preferenciasOrden/{uid}` que ya existe.
- **Upstream specs / RFCs:** `001-organizacion-partidos` (el listado de
  partidos); `orden-por-columnas` (la preferencia por cuenta y su lectura al
  arrancar); `rol-en-el-token` (`contracts/firestore-rules.md`, la regla de
  `preferenciasOrden/{uid}`).
- **Downstream consumers:** un futuro paginado de Jugadores puede reutilizar
  el paginador y el lugar de guardado (§14).

### 13.2 Stakeholders

- **Owning team:** Lucas Manoukian (owner del producto).
- **Reviewing teams:** *pending*.
- **Customers / partners:** los jugadores del grupo y los administradores, que
  ven el listado paginado.

## 14. Out of scope / deferred

- **Paginar el listado de Jugadores.** — *deferred until* que se decida cómo
  convive con el arrastre manual (§9.1). La entrada de `Roadmap.md:89` se
  acota a Jugadores al crear este documento.

## 15. Open questions

| ID | Question | Owner | Target stage | Notes |
|---|---|---|---|---|
| OPEN-Q-01 | Al cambiar la cantidad por página, ¿a qué página se va? (p. ej. siempre a la 1, o a la que contiene el primer partido que se estaba viendo) | Lucas Manoukian | Spec | |
| OPEN-Q-02 | Al crear un partido, al borrar el último de una página, al cambiarle la fecha a uno (que lo reubica, `editar-fecha-partido` `FR-042`), o cuando otra cuenta cambia la cantidad de partidos, ¿qué página se muestra? En particular: tras editar la fecha y tocar "Volver a partidos", ¿se vuelve a la página guardada (`D-06`) aunque el partido ya no esté en ella? | Lucas Manoukian | Spec | §11 |
| OPEN-Q-03 | ¿Cómo se ve el paginador a 360 px y en la franja de tablet? (menos números, "Página 3 de 25", dos renglones…) | Lucas Manoukian | Spec | Principio responsive de `AGENTS.md` |
| OPEN-Q-04 | ¿Qué números se muestran y dónde va la elipsis? La referencia muestra "1 2 3 … 10" con la página 1 actual; falta el caso de una página del medio, p. ej. "1 … 4 5 6 … 10" | Lucas Manoukian | Spec | |
| OPEN-Q-05 | Si guardar la preferencia falla, ¿se avisa al usuario o se registra el error en la consola y nada más? | Lucas Manoukian | Spec | El orden de Jugadores hoy no traga el error (`index.html:1551`) |
| OPEN-Q-06 | ¿El paginador va sólo debajo del listado, o también arriba? ¿Y el texto "Mostrando…" arriba o abajo? | Lucas Manoukian | Spec | La referencia muestra un bloque único |
| OPEN-Q-07 | Nombres accesibles: "Página 3", "Página anterior", "Página siguiente", y cómo se anuncia la página actual | Lucas Manoukian | Spec | WCAG 4.1.2 (§6.5) |
| OPEN-Q-08 | Al cambiar de página o de cantidad: ¿dónde queda el foco (el listado se redibuja entero y el botón tocado puede desaparecer), a qué altura queda el scroll (si el paginador está abajo, la vista queda al pie de la página nueva) y se anuncia el cambio a un lector de pantalla? | Lucas Manoukian | Spec | Hallazgo 9 de la crítica independiente; distinto de `OPEN-Q-07` |

## 16. Handoff to the Spec

- **Settled (do not relitigate):** D-01, D-02, D-03, D-04, D-05, D-06, D-08,
  D-10, y de `D-07` la regla "sólo piezas del design system". La asignación
  control por control de `D-07` y el caso sin partidos de `D-09` son
  `[INFERRED]`: la Spec puede ajustarlos.
- **Decide in Spec:** OPEN-Q-01 a OPEN-Q-08.
- **Declaración de reemplazo (`AGENTS.md`):** no hay parte de un spec
  vigente que reemplazar. `001-organizacion-partidos` no fija cómo se muestra
  el listado, y `orden-por-columnas` deja libre la forma del documento de
  preferencia (§6.5). La Spec sí declara que **amplía**, de
  `orden-por-columnas`, lo que guarda `preferenciasOrden/{uid}`, y que
  respeta `TC-014`, `NFR-002` y `orden/TC-013` (todo dentro del bloque). Si la
  interfaz de `window.preferenciaDeOrden` (`TD-02` de su Plan) cambia, lo
  declara el Plan.
- **Para la Spec:** escenarios de que guardar una preferencia no borre la
  otra, en los dos órdenes y con la cantidad como primera escritura del
  documento (§11); de un documento viejo con sólo el orden, que da 10; de un
  valor guardado inválido (§5.2); de cambio de cuenta en la misma pestaña
  (`D-10`); de que el orden de Jugadores sigue igual después de guardar una
  cantidad (§11). En las reglas, un caso de `tests/reglas.test.js` que escriba
  el campo nuevo (§6.5).
- **Deuda de verificación heredada (`MD-26`):** ningún `[UNVERIFIED]` queda
  abierto. Quedan `[INFERRED]`: el paginador de tabla como patrón habitual
  (§6.5, sin consecuencia), que las reglas protejan el campo nuevo (§6.5, lo
  cierra el caso de reglas de arriba), la asignación de `D-07`, el caso sin
  partidos de `D-09` y `D-10`.
- **Must remain non-goals:** "Cambiar cómo se cargan los partidos."; "Buscar o
  filtrar partidos."; "Cambiar el orden del listado."; "Tocar el motor de
  generación de equipos."
- **Responsive:** la Spec declara el comportamiento del paginador desde
  360 px, en la franja de tablet y en desktop, con una y con muchas páginas.
  Un escenario de `tests/layout.test.js` por forma de layout.

## 17. Appendix

- Pedido del owner (2026-11-30): "armemos una feature en un branch nuevo para
  contar con un paginado de partidos en la solapa 'partidos'. La idea es que
  pagine 10 partidos por página por default y que ofrezca paginado
  configurable por 25, 50 y 100 resultados. Te paso un ejemplo, usá
  componentes del design system nuestro."
- Referencia visual del owner (descripción de la imagen, que no se versiona):
  un bloque con título; el texto "Mostrando 1–25 de 248 resultados"; una fila
  con un botón "Anterior" (deshabilitado), los números 1, 2, 3, "…", 10 en
  círculos, con el 1 en relleno negro, y un botón "Siguiente"; debajo, el
  rótulo "Resultados por página" y un desplegable en 25.
- Respuestas del owner (2026-11-30), primera ronda: alcance Partidos y
  Jugadores; recordar la cantidad por cuenta; volver del detalle a la misma
  página; con una sola página, sólo texto y selector.
- Segunda ronda: a las tres preguntas (arrastre en Jugadores, una cantidad o
  una por solapa, dónde guardar) respondió "solo paginado para partidos
  mejor". Se tomó como reducción de alcance a Partidos (`D-01`) y se mantuvo
  recordar por cuenta de la primera ronda. La pregunta de dónde guardar quedó
  sin respuesta directa; `D-04` toma la opción recomendada.
- Tercera ronda, después de la crítica independiente: con el costo de la
  interfaz y el de la pestaña vieja a la vista, eligió el documento existente
  (`D-04`). Eligió que recargar vuelva a la página 1 (`D-06` b). Sobre el
  color de la página actual: "el ejemplo lo tomé de uno que encontré, siempre
  respetar el design system" (`D-08`).

## 18. Change log

| Date | Author | Change |
|---|---|---|
| 2026-11-30 | Lucas Manoukian (claude-opus-5-5) | Initial draft. Self-critique: skipped (first-run baseline). |
| 2026-11-30 | Lucas Manoukian (claude-opus-5-5) | Autocrítica contra la rúbrica, mismo modelo que el autor. 🔴 resueltos: el `[UNVERIFIED]` de WCAG tenía un motivo no válido ("no se volvió a consultar"); se verificó en vivo contra w3.org (4.1.2 nivel A, 2.5.5 nivel AAA con 44 × 44 px). Tres citas de `index.html` corridas de línea, verificadas una por una y corregidas: `renderMatchList` 7581-7616, `matchResultSummaryHtml` 7619-7659, el arrastre 3012-3013; el marcado del listado acotado a 1333-1341. 🟡 resueltos: los dos "revisar" del handoff se resolvieron leyendo los specs (`001` no fija el listado; `orden-por-columnas` `TC-014` y línea 790 dejan libre la forma del documento, `NFR-002` se respeta), con citas nuevas en §6.5; la afirmación del "paginador habitual" no tenía fuente y queda `[INFERRED]`. 🔵 aceptado sin cambio: las señales de éxito de §12 son cualitativas, como en las demás features del repo, porque la app no mide uso. Self-critique: passed (2🔴 / 2🟡 / 1🔵). |
| 2026-11-30 | Lucas Manoukian (claude-opus-5-5) | Enmiendas desde la crítica independiente [`PAGINADO_PARTIDOS_CONCEPT_CRITIQUE_2026-11-30_sonnet-5-5.md`](./PAGINADO_PARTIDOS_CONCEPT_CRITIQUE_2026-11-30_sonnet-5-5.md) (CHANGES REQUESTED, 1🔴 / 4🟡 / 4🔵), cada hallazgo verificado contra el código antes de aplicarlo; los nueve se confirmaron. 🔴 hallazgo 7: `D-04` declara que amplía la interfaz `window.preferenciaDeOrden` (`orden-por-columnas` `TD-02`), que todo vive dentro del bloque por `orden/TC-013` (`tests/orden.test.js:338-346`) y que se acepta la pestaña vieja; §9.3 pesa los dos costos; §11 suma dos riesgos; §16 declara la modificación. 🟡 hallazgo 3: el owner confirmó `D-04`. 🟡 hallazgo 4: `D-06` partida en (a) y (b), confirmada (b) por el owner; la asignación de `D-07` queda `[INFERRED]`; `D-08` confirmada por el owner. 🟡 hallazgo 5: `D-10` nueva (cerrar sesión), con riesgo y escenario; variante del documento con un solo campo en §16. 🟡 hallazgo 6: `OPEN-Q-02` suma editar la fecha; `editar-fecha-partido` `FR-042`/`FR-050` en *Prior-art*; riesgo de los tests de `layout.test.js`, medido (5 partidos de ejemplo). 🔵 hallazgo 1: `7593`, `7581-7616` (en el resto del documento; la fila anterior de este registro también quedó con 7616 por un reemplazo en bloque: decía 7617), "casi diez años". 🔵 hallazgo 2: la cobertura de `tests/reglas.test.js` se describe como es (`570-590`, `S-20c`, `S-20f`) y la extensión a un campo nuevo queda `[INFERRED]`. 🔵 hallazgo 8: §12 con señales comprobables; la cita de `ocultar-puntajes` §9.3 corregida. 🔵 hallazgo 9: `OPEN-Q-08` (foco, scroll, anuncio). Además, el autor corrigió "no aparece nada" sobre la búsqueda en el design system: aparece "siguiente" en `readme.md:79`, ajeno. Self-critique: skipped (enmienda desde una crítica independiente ya hecha). |
| 2026-11-30 | Lucas Manoukian (claude-opus-5-5) | Enmienda al escribir la Spec ([`PAGINADO_PARTIDOS_SPEC.md`](./PAGINADO_PARTIDOS_SPEC.md)). `D-04` dejaba fijado que la interfaz `window.preferenciaDeOrden` se amplía; al leer cómo se guarda el orden (un paquete JSON en `value`, `index.html:2946-2948`, cuya lectura ignora claves desconocidas, `index.html:2874-2886`) se vio que hay un camino que no la toca. `D-04` pasa a fijar sólo la restricción (`orden/TC-013`) y deja el cómo al Plan. Los `OPEN-Q-01` a `OPEN-Q-08` se resuelven en la Spec con respuestas del owner del mismo día. Self-critique: skipped (enmienda puntual). |

---

*Next document: Spec. The Spec defines what the system shall do, how it shall
behave, and which solutions are admissible. Concrete implementation details
live in the Implementation Plan, not here and not in the Spec.*
