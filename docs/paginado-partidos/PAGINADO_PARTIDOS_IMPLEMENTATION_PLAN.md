# Paginado del listado de partidos — Implementation Plan

> **Status:** Draft · **Date:** 2026-11-30 · **Owner:** Lucas Manoukian
>
> **Reviewers:** *pending*
>
> **Spec:** [PAGINADO_PARTIDOS_SPEC.md](./PAGINADO_PARTIDOS_SPEC.md)
>
> **Concept note:** [PAGINADO_PARTIDOS_CONCEPT.md](./PAGINADO_PARTIDOS_CONCEPT.md)

> **Grounding evidence (`MD-25`).** Este Plan se apoya en el ledger §6.5 del Concept Note y
> en las citas en línea de la Spec. Donde una tarea `T-N.*`, una decisión `TD-*` o una
> elección de módulo se apoya en una ubicación de código que ninguno de los dos cubre, la
> cita va en línea acá. Las líneas de `index.html` y de `tests/` se leyeron el 2026-11-30
> sobre `docs/paginado-partidos` en `9fc5cf7`; ni `index.html` ni `tests/` cambiaron desde
> `b3794c6`, el commit de las anclas de la Spec.

## 1. Summary

El listado de la solapa Partidos pasa a dibujar sólo una página. Tres funciones puras nuevas
calculan el rango, los números de página y el texto "Mostrando…"; `renderMatchList` las usa
para cortar la copia ordenada que ya arma y para dibujar el paginador en un contenedor nuevo
debajo de `#matchList`. La página actual y la cantidad por página son dos `let` del IIFE,
junto a `currentMatchId`. La cantidad se guarda como un **campo propio**,
`partidosPorPagina`, en el mismo documento `preferenciasOrden/{uid}`, con escrituras que
no reemplazan el resto del documento; para eso `window.preferenciaDeOrden` suma un método y
cambia lo que devuelve `leer()`, sin salir de su bloque (`TC-011`). La vista angosta es CSS
puro por debajo de 760 px. Lo único no obvio antes de leer el resto: hoy `guardar` del
orden reemplaza el documento entero ([index.html:1564](../../index.html#L1564)), así que
pasa a escribir con `merge`, y el doble de Firestore de los tests, que sólo conoce el campo
`value` ([tests/fixtures-app.js:440-466](../../tests/fixtures-app.js#L440-L466)), aprende a
guardar más de un campo. La entrega sigue `AGENTS.md` § Ramas: esta rama de documentos
primero, la de código después.

## 2. Goals & non-goals

- **Technical goal 1** — Lo que decide qué se ve (rango, números, texto) vive en funciones
  puras que se prueban en `node`, sin navegador (`NFR-007`, `S-01d`, `S-02c`).
- **Technical goal 2** — Guardar el orden y guardar la cantidad no se pisan nunca, ni entre
  pestañas de la misma cuenta (`FR-043`, `FR-044`), sin leer antes de escribir.
- **Technical goal 3** — Cero cambios en el motor, en las reglas de Firestore, en
  `data/partidos` y en el listado de Jugadores (`TC-002`, `TC-013`, `FR-070`).

**Non-goals:**

- No se reescribe `renderMatchList` más allá del corte y la llamada al paginador.
- No se renombra `preferenciasOrden` ni `window.preferenciaDeOrden` (`D-04`).
- No se agregan transiciones al cambiar de página: el desplazamiento es instantáneo, que
  además respeta a quien pide menos movimiento sin código propio.

## 3. Architecture overview

```mermaid
flowchart LR
  Pref[preferenciasOrden/uid] -->|leer| Carga[loadAll]
  Carga -->|normalizarPartidosPorPagina| Estado[paginaPartidos y partidosPorPagina]
  Salir[clearRenderedState] --> Estado
  Estado --> Lista[renderMatchList]
  Puras[rangoDePagina, numerosDePagina, textoMostrando] --> Lista
  Lista --> Pag[renderPaginadorPartidos]
  Pag -->|toques| Man[manejadores del paginador]
  Man --> Estado
  Man -->|guardarPartidosPorPagina| Pref
```

La cantidad entra por la lectura de arranque y sale por un método nuevo del bloque de
preferencia; la página nunca toca Firestore. Capas (`AGENTS.md`, Arquitectura desacoplada):
las funciones puras y el paginador son de la interfaz; la persistencia sigue detrás de
`window.preferenciaDeOrden`, el único lugar que conoce la colección y la cuenta (`TC-011`);
el motor no participa (`TC-013`).

### 3.1 Key design decisions

| ID | Decision | Spec ref | Rationale |
|---|---|---|---|
| TD-01 | Sin feature flag: la rama sin mergear es la red de seguridad, como en `ocultar-puntajes` (su `TD-01`) | — (convención del proyecto: `AGENTS.md` § Ramas y Simplicidad ante todo) | El proyecto publica por merge a `main` después de probar contra staging |
| TD-02 | La cantidad es un campo propio, `partidosPorPagina` (número), del documento `preferenciasOrden/{uid}`. En `window.preferenciaDeOrden` ([index.html:1552-1566](../../index.html#L1552-L1566)): `leer()` devuelve `{ value, partidosPorPagina }` con lo que haya, o `null` sin documento o ante un error; `guardar(valor)` pasa de `.set({ value: valor })` a `.set({ value: valor }, { merge: true })`; y se suma `guardarPartidosPorPagina(n)`, que hace `.set({ partidosPorPagina: n }, { merge: true })` y, como `guardar`, no traga el error | FR-040, FR-043, FR-044, TC-002, TC-010, TC-011. Resuelve Spec `OPEN-Q-01` | Con `merge`, cada escritura toca sólo su campo, así que `FR-044` se cumple también entre pestañas sin leer antes de escribir. Dentro de `value`, cumplirlo habría exigido una lectura previa en cada guardado del orden, o una transacción (Spec `OPEN-Q-01`). Con el orden, `merge` sobre un documento que sólo tiene `value` deja lo mismo que el `set` de hoy, así que el orden de Jugadores no cambia de comportamiento. La regla vigente (`allow read, write`) cubre la escritura con `merge`, que es un `update`. **Modifica la interfaz de `orden-por-columnas` `TD-02`:** `leer()` deja de devolver el texto de `value` y pasa a devolver el objeto; su único llamador es `pedirPreferenciaOrden` ([index.html:2319-2322](../../index.html#L2319-L2322)) y se adapta en `TD-09` |
| TD-03 | `let paginaPartidos = 1;` y `let partidosPorPagina = 10;`, declarados junto a `currentMatchId` ([index.html:1989](../../index.html#L1989)). Los escriben sólo `loadAll` (la cantidad, `TD-09`), `renderMatchList` (la página, al acotarla, `TD-06`), los dos manejadores (`TD-08`) y `clearRenderedState` (`TD-10`) | FR-003, FR-050, FR-051, FR-052, TC-003 | Un `let` del IIFE sobrevive a abrir un partido y volver, porque eso sólo cambia `currentMatchId` y repinta (Concept Note §6.5), y muere al recargar (`FR-050`) |
| TD-04 | `const OPCIONES_POR_PAGINA = [10, 25, 50, 100];` y `function normalizarPartidosPorPagina(crudo){ return OPCIONES_POR_PAGINA.includes(crudo) ? crudo : 10; }`, junto a `normalizarPreferenciaOrden` ([index.html:2874](../../index.html#L2874)) | FR-003, FR-004, FR-042, FR-046, TC-040, TC-041 | `includes` compara con `===`: `"25"`, `25.5`, `100000`, `null` y un texto con marcado dan 10. Lo que no es una de las cuatro cantidades nunca llega a un texto ni a un atributo (`TC-041`) |
| TD-05 | Tres funciones puras, declaradas con `function` junto a `renderMatchList` ([index.html:7581](../../index.html#L7581)) para que `extraer` de `tests/harness.js` las recorte: `rangoDePagina(total, porPagina, pagina)` → `{ pagina, paginas, desde, hasta }`, con `paginas = máx(1, ⌈total / porPagina⌉)`, la página acotada a `[1, paginas]` y `desde`/`hasta` en base 1 (0 y 0 sin partidos); `numerosDePagina(pagina, paginas)` → arreglo de números y `'…'` según `FR-015`, `FR-016b` y `FR-016c`; `textoMostrando(desde, hasta, total)` → el texto de `FR-011` o de `FR-011a` | FR-002, FR-011, FR-011a, FR-015, FR-016b, FR-016c, FR-053, NFR-007 | Se prueban en `node` con todas las combinaciones (`S-01d`), y el acotamiento de `FR-053` cae de `rangoDePagina` sin código aparte. No leen ni escriben estado (`TC-012`) |
| TD-06 | En `renderMatchList`, después del `sort` ([index.html:7593](../../index.html#L7593)): `const r = rangoDePagina(sorted.length, partidosPorPagina, paginaPartidos); paginaPartidos = r.pagina;` y se dibujan sólo `sorted.slice(r.desde - 1, r.hasta)`. Al final, `el('matchPaginador').innerHTML = renderPaginadorPartidos(r, sorted.length)`. Con `matches.length === 0` se vacía `#matchPaginador` antes del `return` del estado vacío ([index.html:7585-7591](../../index.html#L7585-L7591)) | FR-001, FR-002, FR-020, FR-052, FR-053, TC-012 | Es el único lugar que dibuja el listado; crear, borrar y cambiar la fecha ya repintan por `renderMatchesTab`, así que `FR-052` y `FR-053` no necesitan código en esos manejadores |
| TD-07 | `renderPaginadorPartidos(r, total)` devuelve `''` si `total === 0`; si no, `<nav class="paginador" aria-label="Paginación">` con: `<p class="paginador-texto">` (`textoMostrando`); si `r.paginas > 1`, una `.paginador-fila` con el botón Anterior (`<button type="button" class="paginador-paso" aria-label="Página anterior" onclick="window.__irAPaginaPartidos(p − 1)">`, `disabled` en la página 1, con `<span class="paginador-paso-texto">Anterior</span>` y `ICON_CHEVRON_IZQ`), `<span class="paginador-numeros">` con un `<button class="paginador-num" aria-label="Página N">` por número (`aria-current="page"` en el actual) y `<span class="paginador-elipsis" aria-hidden="true">…</span>` por cada `'…'`, `<span class="paginador-compacto">Página p de P</span>`, y el botón Siguiente simétrico con `ICON_CHEVRON_DER`; y siempre una `.paginador-tamano` con `<label for="partidosPorPagina">Resultados por página</label>` y `<select id="partidosPorPagina" class="filter-select paginador-select" onchange="window.__cambiarPartidosPorPagina(this.value)">` con las cuatro opciones. `ICON_CHEVRON_IZQ` e `ICON_CHEVRON_DER` se declaran junto a `ICON_CHEVRON` ([index.html:6939](../../index.html#L6939)), con los trazos copiados de `https://unpkg.com/lucide-static@0.544.0/icons/chevron-left.svg` y `…/chevron-right.svg` en `T-2.7`, no escritos de memoria | FR-010 a FR-021, FR-060 a FR-065, TC-020, TC-041 | El HTML sólo lleva números calculados y literales fijos (`TC-041`). Anterior y Siguiente llevan a la vez el texto y la flecha, y el CSS de `TD-11` muestra uno u otro: así la vista cambia en vivo al girar el teléfono (`S-07e`) sin repintar. Los dos números de `onclick` son enteros que salen de `r`, nunca de lo leído |
| TD-08 | `window.__irAPaginaPartidos = function(n){ const destino = rangoDePagina(partidosEnLista(), partidosPorPagina, n).pagina; if(destino === paginaPartidos) return; paginaPartidos = destino; renderMatchList(); trasCambiarPagina(); };`, con `partidosEnLista()` = `matches.length` y `window.__cambiarPartidosPorPagina = function(crudo){ const n = normalizarPartidosPorPagina(Number(crudo)); if(n === partidosPorPagina) return; partidosPorPagina = n; paginaPartidos = 1; renderMatchList(); trasCambiarPagina(); window.preferenciaDeOrden.guardarPartidosPorPagina(n).catch(err => console.error('No se pudo guardar la cantidad por página:', err)); };`, con `function trasCambiarPagina(){ const lista = el('matchList'); lista.scrollIntoView({ block: 'start' }); lista.focus({ preventScroll: true }); const r = rangoDePagina(partidosEnLista(), partidosPorPagina, paginaPartidos); const anuncio = el('matchPaginadorAnuncio'); anuncio.textContent = ''; requestAnimationFrame(() => { anuncio.textContent = textoMostrando(r.desde, r.hasta, partidosEnLista()); }); }`. Se declaran junto a `window.__openMatch` ([index.html:7703](../../index.html#L7703)) | FR-030 a FR-036, FR-040, FR-045, FR-045b, FR-045c | El destino se acota antes de comparar: tocar la página actual, o pedir una que no existe, no repinta ni mueve la vista (`S-02b`). Repintar antes de guardar, y no avisar si falla, es lo que hace hoy el orden ([index.html:2950-2957](../../index.html#L2950-L2957)). El anuncio se escribe en una región aparte, fuera del `nav` que se reemplaza, para que el lector de pantalla lo lea (`FR-035`); su texto es el mismo de `textoMostrando`. Se vacía y se escribe en el cuadro siguiente porque una región `aria-live` no repite un texto que no cambió: con 48 partidos, pasar de 50 a 100 da "Mostrando 1–48 de 48 partidos" las dos veces. `paginado-cantidad` lo prueba con un `MutationObserver` sobre la región |
| TD-09 | En `loadAll`, la línea de la preferencia ([index.html:2351](../../index.html#L2351)) pasa a leer `crudo.preferenciaOrden && crudo.preferenciaOrden.value` para el orden, y suma `partidosPorPagina = normalizarPartidosPorPagina(crudo.preferenciaOrden && crudo.preferenciaOrden.partidosPorPagina);` antes del primer pintado | FR-041, FR-042, FR-046, TC-010 | Es la misma lectura de arranque que ya trae el orden (`TC-010`, `NFR-006`): cero lecturas nuevas. Si `leer()` falla devuelve `null` ([index.html:1553-1560](../../index.html#L1553-L1560)), y `null` da 10 (`FR-046`) |
| TD-10 | `clearRenderedState` ([index.html:8476-8500](../../index.html#L8476-L8500)) suma `paginaPartidos = 1; partidosPorPagina = 10;` junto a `currentMatchId = null;`, y `'matchPaginador'` a su lista de contenedores que se vacían ([index.html:8484-8485](../../index.html#L8484-L8485)) | FR-054, FR-055, FR-055a | Es donde ya se reinicia todo el estado de pantalla ligado a la cuenta, como el ojo de `ocultar-puntajes` (su `TD-13`). La cuenta que entra después pasa por `loadAll`, que lee la suya (`TD-09`) |
| TD-11 | CSS nuevo, sólo con variables existentes más `--touch-target-min: 48px`, que se suma al `:root` de la aplicación junto a `--radius-pill` ([index.html:50](../../index.html#L50)) copiado tal cual de `tokens/spacing.css:26`. `.paginador` (columna con `gap: 14px`, `margin-top: 18px`, sin fondo ni borde); `.paginador-texto` y el rótulo (14 px, `--slate`); `.paginador-fila` (`display: flex; justify-content: space-between; align-items: center; gap: 8px`); `.paginador-paso` (`min-height: var(--touch-target-min)`, `padding: 12px 24px`, `border: 1px solid var(--ink)`, `background: var(--chalk)`, `border-radius: var(--radius-card)`, `font: 600 16px/24px var(--font-body)`, los valores de `Button.jsx:60-66`; `:disabled` con `opacity: 0.4`, como el `Button` del design system, `Button.jsx:69`); `.paginador-num` (48 × 48, redondo, borde `--ink`, `font-variant-numeric: tabular-nums`; `[aria-current="page"]` con fondo `--pitch-pale`, borde `--pitch-pale` y texto `--pitch-deep`); `.paginador-select` (`min-height: var(--touch-target-min)`); `.solo-lector` (la región del anuncio, fuera de la vista). Mobile-first, como el resto del archivo: la regla base es la vista angosta (`.paginador-numeros` oculto, `.paginador-compacto` visible, `.paginador-paso` de 48 × 48 redondo sin `padding`, `.paginador-paso-texto` oculto y el chevron visible) y `@media (min-width: 760px)` la cambia por la ancha. Así no queda ningún ancho fraccional entre las dos (por ejemplo, 759,5 px con zoom) | FR-010, FR-010a a FR-010c, FR-011b, FR-011c, FR-012b, FR-012c, FR-016, FR-016a, FR-017, FR-018b, FR-021, NFR-002 a NFR-004, NFR-008, TC-021, TC-031 | No se reutiliza `.btn-ghost` ([index.html:133](../../index.html#L133)): tiene letra de 13,5 px y `padding` de 9 px, no la geometría fija del `Button` del design system (48 px de alto, letra de 16 px). El corte es el `min-width: 760px` que la aplicación ya usa ([index.html:231](../../index.html#L231)). El texto de un botón deshabilitado no entra en `NFR-008`: WCAG 1.4.3 exceptúa los componentes inactivos, y `OBS-08` mide sólo los textos de `FR-011b`. `--slate` sobre `--paper` da 9,41:1 y `--pitch-deep` sobre `--pitch-pale`, 6,58:1 (calculados el 2026-11-30 con la fórmula de luminancia relativa de WCAG; `--muted` sobre `--paper` da 4,41:1, el valor que señaló la crítica de la Spec) |
| TD-12 | El marcado de la solapa suma, después de `#matchList` ([index.html:1340](../../index.html#L1340)), `<div id="matchPaginador"></div>` y `<p id="matchPaginadorAnuncio" class="solo-lector" aria-live="polite"></p>`; `#matchList` suma `tabindex="-1"` | FR-010, FR-034, FR-035 | `tabindex="-1"` deja que el listado reciba el foco por código sin sumarlo al orden de Tab |
| TD-13 | El doble de Firestore ([tests/fixtures-app.js:440-466](../../tests/fixtures-app.js#L440-L466)) aprende tres cosas. (a) Campos además de `value`: un mapa `campos[clave]` que se siembra con `datos['campos:<colección>/<clave>']`; `get` devuelve `exists: true` si hay `value` o algún campo, y `data()` = `{ value, ...campos }`; `set(obj, opciones)` con `opciones.merge` actualiza sólo lo que trae `obj`, y sin `merge` reemplaza todo, como el SDK; `window.__ultimosDocs[clave]` sigue siendo el `value` y un `window.__ultimosCampos[clave]` nuevo guarda el resto. (b) un parámetro nuevo de `fakeFirebase`, `fallarLecturasDe: '<colección>'`, que viaja por `caso.doble` como `escrituraFalla` ([tests/layout.test.js:5285](../../tests/layout.test.js#L5285)) y por eso rige desde el arranque, hace que los `get` de esa colección tiren; para fallar recién después de un cambio de cuenta (`S-06b`) existe además la variable `window.__fallarLecturasDe`, que el doble consulta en cada `get`. (c) `window.__entrarComo(rol, uid)` acepta un `uid` distinto para la cuenta que entra | S-03c, S-04a, S-04b, S-06, S-06a, S-06b, S-10a | Hoy `set` guarda sólo `obj.value`: una escritura con `merge` y sin `value` borraría el orden sembrado. Mantener `__ultimosDocs` con el `value` deja intactos los escenarios que lo leen como texto ([tests/layout.test.js:3988-3992](../../tests/layout.test.js#L3988-L3992), [4187](../../tests/layout.test.js#L4187)). Hoy `__entrarComo` reusa el `uid` ([tests/fixtures-app.js:529-533](../../tests/fixtures-app.js#L529-L533)), y `S-06` necesita una cuenta con otro documento |
| TD-14 | Tests: un archivo nuevo, `tests/paginado.test.js`, para las funciones puras y el bloque de preferencia, y escenarios `paginado-*` en `tests/layout.test.js`; los casos de reglas van en `tests/reglas.test.js`. Prefijo `paginado/` en todo binding | TC-030, AC-50 | Lo que se ve, se prueba con la aplicación real; lo que se calcula, en `node`. `S-10a` y `S-10b` hablan de dos pestañas sobre un mismo documento, y el doble del navegador da a cada página su propia copia de los datos ([tests/layout.test.js:472-482](../../tests/layout.test.js#L472-L482)), así que van en unidad, contra un almacén falso compartido |
| TD-15 | `tests/paginado.test.js` prueba el bloque de preferencia recortándolo de `index.html` como lo hace `bloqueDePreferencia` ([tests/orden.test.js:325-331](../../tests/orden.test.js#L325-L331)) y evaluándolo con un `db` y un `auth` falsos que comparten un almacén con semántica de `merge` | S-10a, S-10b, FR-043, FR-044 | `extraer` sólo reconoce `function`, `const` y `let`; el bloque es una asignación a `window`. Evaluar el texto real evita probar una copia |
| TD-16 | Un generador de datos de prueba en `tests/layout.test.js`, `conPartidos(n, campos)`: devuelve una `transformarDatos` que reemplaza `partidos` por `n` partidos semanales hacia atrás desde el 2026-11-26 (ids `m-pag-001`…, copia de la forma de `m-sin-equipos`, [tests/fixtures-app.js:275](../../tests/fixtures-app.js#L275)) y, si se pasa, siembra `campos:preferenciasOrden/u-test` | S-01 a S-08 | Los datos de prueba traen 7 partidos ([tests/fixtures-app.js:229-280](../../tests/fixtures-app.js#L229-L280)), una sola página; los escenarios necesitan 10, 11, 41, 48 y 500 |

## 4. Module map

| Module / package | Role | Status |
|---|---|---|
| `index.html` — `window.preferenciaDeOrden` ([index.html:1552-1566](../../index.html#L1552-L1566)) | `leer()` devuelve el objeto; `guardar` con `merge`; `guardarPartidosPorPagina` nuevo (`TD-02`) | modified |
| `index.html` — `paginaPartidos`, `partidosPorPagina` (nuevas, junto a `currentMatchId`) | Estado (`TD-03`) | new |
| `index.html` — `OPCIONES_POR_PAGINA`, `normalizarPartidosPorPagina` (nuevas, junto a `normalizarPreferenciaOrden`) | Validación (`TD-04`) | new |
| `index.html` — `rangoDePagina`, `numerosDePagina`, `textoMostrando` (nuevas) | Cálculo puro (`TD-05`) | new |
| `index.html` — `renderMatchList` ([index.html:7581-7616](../../index.html#L7581-L7616)) | Corte y llamada al paginador (`TD-06`) | modified |
| `index.html` — `renderPaginadorPartidos`, `ICON_CHEVRON_IZQ`, `ICON_CHEVRON_DER` (nuevas) | El paginador (`TD-07`) | new |
| `index.html` — `window.__irAPaginaPartidos`, `window.__cambiarPartidosPorPagina`, `trasCambiarPagina`, `partidosEnLista` (nuevas) | Manejadores (`TD-08`) | new |
| `index.html` — `loadAll` ([index.html:2351](../../index.html#L2351)) | Lee la cantidad (`TD-09`) | modified |
| `index.html` — `clearRenderedState` ([index.html:8476-8500](../../index.html#L8476-L8500)) | Reinicia página y cantidad (`TD-10`) | modified |
| CSS de `index.html` | `--touch-target-min` y clases `.paginador*`, `.solo-lector` (`TD-11`) | modified |
| Marcado de `#panelPartidos` ([index.html:1333-1341](../../index.html#L1333-L1341)) | `#matchPaginador`, `#matchPaginadorAnuncio`, `tabindex` (`TD-12`) | modified |
| `index.html` — motor, `renderPlayersTab`, `normalizarPreferenciaOrden`, `guardarPreferenciaOrden` | Sin cambios | untouched (`TC-013`, `FR-070`) |
| `tests/fixtures-app.js` — `fakeFirebase` | Campos, fallas de lectura, `uid` al entrar (`TD-13`) | modified |
| `tests/paginado.test.js` | Funciones puras y bloque de preferencia (`TD-14`, `TD-15`) | new |
| `tests/layout.test.js` | `conPartidos` (`TD-16`) y escenarios `paginado-*` | modified |
| `tests/reglas.test.js` | Casos `paginado/S-09*` | modified |
| `AGENTS.md` § Tests, `tests/README.md` | La línea de `node tests/paginado.test.js` | modified |

## 5. Engineering rules / project conventions reference

Restatadas de [`AGENTS.md`](../../AGENTS.md).

| Rule | Summary |
|---|---|
| Estructura | Toda la aplicación en `index.html`, dentro de un IIFE. Sin build, bundler ni framework. |
| Imports | No aplica: no hay módulos. |
| Typing | No aplica: JavaScript sin anotaciones ni type-checker. |
| Logging | El único camino de error nuevo, guardar la cantidad, va a `console.error`, como el orden (`FR-045c`). |
| Estilo | Interfaz por plantillas de cadena e `innerHTML`. El paginador inserta sólo números calculados y literales fijos (`TC-041`). |
| Tests | `tests/*.test.js`, con `node`, devuelven 1 sólo ante regresión. `extraer` de `tests/harness.js` recorta por nombre: las tres funciones puras se declaran con `function`. Un escenario nuevo de `tests/layout.test.js` se ve fallar antes de darlo por bueno (`TC-030`, §7.3.6). El archivo nuevo se suma a la lista de `AGENTS.md` § Tests y a `tests/README.md`. |
| Binding | `variant-a` — el ID va en forma canónica con guion dentro de un string literal, con el prefijo `paginado/`: el campo `spec: ['paginado/S-01', …]` de cada escenario de `tests/layout.test.js` y el título de cada caso de `tests/paginado.test.js` y `tests/reglas.test.js`. Nunca en comentarios. Un requisito partido (`FR-NNN`, `FR-NNNb`) tiene su propia aserción, cuyo mensaje nombra el ID (Spec §11.5). |
| Supply-chain | `none — el repositorio no versiona ningún lockfile y la aplicación no tiene dependencias instaladas (Firebase por CDN; Playwright y mermaid-cli son dev-only externos, AGENTS.md § Dependencias)` |
| Lint / type-check | `none — el repositorio no tiene linter ni type-checker configurados`. `T-N.D3`/`T-N.D4` pasan de forma vacua y se declaran como tales. |
| Constants | `OPCIONES_POR_PAGINA` (`TD-04`); los textos son literales de la Spec; `--touch-target-min` sale del design system. |
| Commits | Conventional Commits con asunto en español: `tipo(scope): asunto (IDs de la Spec)`, la línea entera ≤ 72 caracteres, un cambio lógico por commit, cada commit pasa los tests. Scope `paginado-partidos`, el de los commits anteriores de la feature (`b3794c6`, `9fc5cf7`). Si los IDs no entran en los 72 caracteres, van al cuerpo. El prefijo de los IDs en los tests es otra cosa y sigue siendo `paginado/`. Nunca `chore: bump version`. La versión la sube el workflow (`AGENTS.md` § Versionado). |
| Backwards compat | Requerida en los datos: un documento de preferencia sin `partidosPorPagina` da 10 (`S-04b`), y uno con el campo lo lee sin romperse una pestaña con la versión anterior, que ignora lo que no conoce (Spec `A-03`). Esa pestaña sí borra el campo si guarda el orden: riesgo aceptado (`D-04`, `S-10b`, `R-02`). |

## 6. Definition of Done (every branch)

- [ ] La implementación sigue §5
- [ ] Cada FR/TC de la Spec asignado a la rama está implementado
- [ ] Cada escenario y variante tiene un test ejecutable (`AC-50`; `T-N.D8`, `T-N.D8b`)
- [ ] Cada NFR cuantificado tiene un test de medición (`AC-51`; `T-N.D9`)
- [ ] Cada `TC-*` de la Spec §4 tiene entrada en §12 de este Plan (`AC-52`; `T-N.D10`, `T-N.D10b`)
- [ ] §12.2 tiene una fila `IMP-*` por alcance afectado (`AC-53`; `T-N.D15`)
- [ ] Cada NFR cuantificado tiene una fila `OBS-*` en §11 (`AC-54`; `T-N.D16`)
- [ ] Supply-chain: `none` declarado en §5 (`AC-55`; `T-N.D20`, pasa de forma vacua)
- [ ] Cada `R-*` de §14 registra una vía de mitigación (`T-N.D17`)
- [ ] Auto-consistencia (`T-N.D18`) y unicidad de definiciones (`T-N.D18b`)
- [ ] Consistencia cruzada con Spec y Concept Note (`T-N.D19`)
- [ ] Tests nuevos y existentes pasan
- [ ] Linter y type-checker: no aplican (§5), declarado
- [ ] Sin `TODO`/`FIXME`/`HACK`
- [ ] Historial de commits limpio, formato §5 (`T-N.D11`)
- [ ] Descripción del PR con resumen, referencias a la Spec y decisiones (`T-N.D12`)
- [ ] **Gate propio del proyecto:** el listado se miró en un navegador real contra staging a 360 y a 1200 px, con `admin` y con `jugador` (`T-N.D13`)
- [ ] PR abierto contra `main` (`T-N.D14`)

## 7. Branch / phase plan

### 7.0 Branch strategy — model (`MD-33`) + sizing (`MD-27`)

```
Branching model: trunk-based — detected by <skill-dir>/scripts/detect-branching-model.sh el 2026-11-30 (basis: fallback; default branch main, sin develop/release/hotfix ni ramas de entorno). Confirmado por el owner el 2026-11-30 (OPEN-Q-02 de §15.1): las ramas salen de main y vuelven a main, como en ocultar-puntajes; AGENTS.md § Ramas coincide
Long-lived branches: none
```

```
Custom arc: 2 branches — AGENTS.md § Ramas fija dos ramas por entrega: docs/<slug> con Concept Note, Spec y Plan, que se mergea primero, y feature/<slug> con el código. Una sola rama de código: la cantidad, el corte y el paginador se prueban juntos en cada escenario de la Spec, y partirlos dejaría una rama con un paginador que no recuerda nada.
```

### 7.1 Branch tracker

| # | Git branch | Base branch | Status | PR | Tests | Notes |
|---|---|---|---|---|---|---|
| 1 | `docs/paginado-partidos` | `main` | In progress | — | — | Concept Note y su crítica (`b3794c6`), Spec y su crítica (`9fc5cf7`) commiteados; falta este Plan, su crítica y el merge |
| 2 | `feature/paginado-partidos` | `main` | Not started | — | — | Sale de `main` una vez mergeada la rama 1 |

```mermaid
flowchart LR
  main[main]
  B1[docs/paginado-partidos]
  B2[feature/paginado-partidos]
  main --> B1
  B1 -->|se mergea antes| B2
  main -.->|based off| B2
```

Flechas continuas = orden de merge. Línea punteada = base en git: la rama 2 sale de `main`
una vez mergeada la 1, no de la rama 1.

---

### 7.2 Branch 1 — `docs/paginado-partidos`

**Goal:** dejar mergeados en `main` los tres documentos de la feature y sus críticas. Sin
cambios de código.

**Spec coverage:** ninguna obligación de código. La Declaración de ampliación de la Spec no
marca partes de otras specs, porque no reemplaza nada.

#### 7.2.7 Verification

- [ ] Los enlaces cruzados de los tres documentos resuelven (`T-1.D19`)
- [ ] Los dos diagramas de este Plan se renderizaron con mermaid-cli y se miró el PNG
  (`AGENTS.md` § Validar los diagramas Mermaid)

#### 7.2.8 Files inventory

**New files:**
```
docs/paginado-partidos/PAGINADO_PARTIDOS_IMPLEMENTATION_PLAN.md
```

**Modified files** (desde `9fc5cf7`):
```
docs/paginado-partidos/PAGINADO_PARTIDOS_SPEC.md      (NFR-001, Change log, enlace al Plan)
docs/paginado-partidos/PAGINADO_PARTIDOS_CONCEPT.md   (enlace al Plan en la cabecera)
```

#### 7.2.9 Task checklist (agent-runnable)

- [x] T-1.1 Corregir los anchos de `NFR-001` de la Spec (los dos lados de cada `max-width`)
  y registrarlo en su Change log. Hecho el 2026-11-30 al derivar este Plan
- [x] T-1.C1 Commit — `docs(paginado-partidos): corrige los anchos de NFR-001`, sólo la Spec
  (`NFR-001`, las filas "Concept OPEN-Q-NN" de §3.3 y su Change log)
- [x] T-1.2 Escribir este Plan y enlazarlo desde la cabecera de la Spec y de la Concept Note
- [x] T-1.3 Renderizar los dos diagramas con
  `npx -y @mermaid-js/mermaid-cli@latest -i <archivo>.mmd -o <archivo>.png -s 2 -b white` y mirar
  el PNG
- [x] T-1.C2 Commit — `docs(paginado-partidos): agrega el implementation plan`, con el Plan,
  su crítica y los enlaces de cabecera

DoD verification (§6):

- [ ] T-1.D1 Tests nuevos: no aplica, rama de documentos — declarado
- [ ] T-1.D2 Tests existentes: no aplica, no se toca código — declarado
- [ ] T-1.D3 Linter: no aplica (§5), declarado
- [ ] T-1.D4 Type-checker: no aplica (§5), declarado
- [ ] T-1.D5 Sin `TODO`/`FIXME`/`HACK` — `git grep -nE "TODO|FIXME|HACK" -- docs/paginado-partidos/ ':!docs/paginado-partidos/PAGINADO_PARTIDOS_IMPLEMENTATION_PLAN.md' ':!docs/paginado-partidos/*_CRITIQUE_*'` vacío. El Plan se excluye porque nombra las tres palabras en este mismo gate y en §6; los reportes de crítica, porque no se editan nunca (`AGENTS.md`)
- [ ] T-1.D6 Documentos revisados contra §5 (formato de commits): lo cubre la medición de `T-1.D11`
- [ ] T-1.D7 Declaración de ampliación: no hay partes de otras specs que marcar — declarado
- [ ] T-1.D8 Binding de escenarios: vacío en esta rama (no hay tests); el gate real corre en `T-2.D8`
- [ ] T-1.D8b Cada `Scenario S-NN` de la Spec tiene `Variants:` o `Variants: none` — ``awk 'BEGIN{in_fence=0} /^```/{in_fence=!in_fence; next} in_fence{next} /^#{2,5} +Scenario +S-[0-9]+([^a-z0-9]|$)/ {if(current!="" && !found) print "MISSING Variants block: " current; current=$0; found=0; next} /^[ \t]*\*\*Variants:\*\*/ || /^[ \t]*Variants: *none/ {found=1} END{if(current!="" && !found) print "MISSING Variants block: " current}' docs/paginado-partidos/PAGINADO_PARTIDOS_SPEC.md`` vacío
- [ ] T-1.D9 NFRs: vacío en esta rama; el gate real corre en `T-2.D9`
- [ ] T-1.D10 Cada `TC-*` **definido** en la Spec §4 aparece en §12 de este Plan — `comm -23 <(grep -oE '^- \*\*TC-[0-9]+' docs/paginado-partidos/PAGINADO_PARTIDOS_SPEC.md | grep -oE "TC-[0-9]+" | sort -u) <(sed -n '/^## 12\./,/^## 13\./p' docs/paginado-partidos/PAGINADO_PARTIDOS_IMPLEMENTATION_PLAN.md | grep -oE "TC-[0-9]+" | sort -u)` vacío. Se toman las definiciones y no toda mención, porque la sección 4 de la Spec nombra también `TC-014` y `TC-015` de `orden-por-columnas`
- [ ] T-1.D10b Cada `TC-*` definido en la Spec §4 tiene chequeo en su §11.3 — `comm -23 <(grep -oE '^- \*\*TC-[0-9]+' docs/paginado-partidos/PAGINADO_PARTIDOS_SPEC.md | grep -oE "TC-[0-9]+" | sort -u) <(sed -nE '/^#{2,4} +11\.3/,/^#{2,4} +11\.4/p' docs/paginado-partidos/PAGINADO_PARTIDOS_SPEC.md | grep -oE "TC-[0-9]+" | sort -u)` vacío, por el mismo motivo que `T-1.D10`
- [ ] T-1.D11 Historial limpio — `git log --oneline main..HEAD`, y la línea entera ≤ 72 caracteres: `git log --format=%s main..HEAD | awk 'length > 72'` vacío
- [ ] T-1.D12 Descripción del PR con resumen de los tres documentos y sus críticas
- [ ] T-1.D13 Gate propio: no aplica a una rama de documentos — declarado
- [ ] T-1.D14 [HUMANO: confirma] PR abierto contra `main` (o merge directo a pedido del owner); el agente lo hace sólo con su confirmación explícita
- [ ] T-1.D15 §12.2 no vacía — `sed -n '/^### 12\.2/,/^### 12\.3/p' docs/paginado-partidos/PAGINADO_PARTIDOS_IMPLEMENTATION_PLAN.md | grep -cE "^\| *IMP-[0-9]+"` ≥ 1
- [ ] T-1.D16 Cada NFR de la Spec §8 tiene fila `OBS-*` — `comm -23 <(sed -n '/^## 8\./,/^## 9\./p' docs/paginado-partidos/PAGINADO_PARTIDOS_SPEC.md | grep -oE "NFR-[0-9]+" | sort -u) <(sed -n '/^## 11\./,/^## 12\./p' docs/paginado-partidos/PAGINADO_PARTIDOS_IMPLEMENTATION_PLAN.md | grep -oE "NFR-[0-9]+" | sort -u)` vacío
- [ ] T-1.D17 Cada `R-*` de §14 tiene vía de mitigación, y cada `T-N.*` citado en §14 está definido en un checklist — (a) `sed -n '/^## 14\./,/^## 15\./p' docs/paginado-partidos/PAGINADO_PARTIDOS_IMPLEMENTATION_PLAN.md | awk -F'|' '/^\| *R-[0-9]+/ { g=$7; gsub(/ /,"",g); if (g=="" || g=="—") print $2 }'` vacío; (b) `comm -23 <(sed -n '/^## 14\./,/^## 15\./p' docs/paginado-partidos/PAGINADO_PARTIDOS_IMPLEMENTATION_PLAN.md | grep -oE "T-[0-9]+\.[A-Z]?[0-9]+[a-z]?" | sort -u) <(grep -oE "^- \[[ x]\] T-[0-9]+\.[A-Z]?[0-9]+[a-z]?" docs/paginado-partidos/PAGINADO_PARTIDOS_IMPLEMENTATION_PLAN.md | grep -oE "T-[0-9]+\.[A-Z]?[0-9]+[a-z]?" | sort -u)` vacío
- [ ] T-1.D18 Auto-consistencia del Plan: toda referencia a un ID propio resuelve a una definición en el Plan — ``P=docs/paginado-partidos/PAGINADO_PARTIDOS_IMPLEMENTATION_PLAN.md; for p in TD OBS IMP R; do comm -23 <(sed '/^## 17\./,$d' $P | grep -oE "(^|[^A-Za-z-])${p}-[0-9]+" | sed -E 's/^[^A-Z]//' | sort -u) <(grep -oE "^\| *${p}-[0-9]+" $P | grep -oE "${p}-[0-9]+" | sort -u); done; comm -23 <(sed '/^## 17\./,$d' $P | grep -oE "T-[0-9]+\.[A-Z]?[0-9]+[a-z]?" | sort -u) <(grep -oE "^- \[[ x]\] T-[0-9]+\.[A-Z]?[0-9]+[a-z]?" $P | grep -oE "T-[0-9]+\.[A-Z]?[0-9]+[a-z]?" | sort -u)`` vacío. Los IDs de otras features que se citan (`TD-01`, `TD-02`, `TD-13` de `orden-por-columnas` y de `ocultar-puntajes`) van junto al nombre de esa feature y existen también en este Plan, así que el gate no los marca
- [ ] T-1.D18b Unicidad de definiciones — por cada documento por separado: ``for f in docs/paginado-partidos/PAGINADO_PARTIDOS_CONCEPT.md docs/paginado-partidos/PAGINADO_PARTIDOS_SPEC.md docs/paginado-partidos/PAGINADO_PARTIDOS_IMPLEMENTATION_PLAN.md; do { for p in D FR NFR TC AC TD OBS IMP R A US OPEN-Q; do { grep -ohE "^- \*\*${p}-[0-9]+[a-z]*\*\*" "$f"; grep -ohE "^\| *${p}-[0-9]+[a-z]* *\|" "$f"; } | grep -ohE "${p}-[0-9]+[a-z]*"; done; grep -ohE "^#### +Scenario +S-[0-9]+" "$f" | grep -oE "S-[0-9]+"; grep -ohE '^- `S-[0-9]+[a-z]* \[' "$f" | grep -oE "S-[0-9]+[a-z]*"; } | sort | uniq -d; done`` vacío en los tres
- [ ] T-1.D19 Consistencia cruzada, por familia, con left-anchor: `for p in FR NFR TC AC S; do comm -23 <(sed '/^## 17\./,$d' docs/paginado-partidos/PAGINADO_PARTIDOS_IMPLEMENTATION_PLAN.md | grep -oE "(^|[^A-Za-z])${p}-[0-9]+[a-z]*" | sed -E 's/^[^A-Za-z]//' | sort -u) <(grep -oE "(^|[^A-Za-z])${p}-[0-9]+[a-z]*" docs/paginado-partidos/PAGINADO_PARTIDOS_SPEC.md | sed -E 's/^[^A-Za-z]//' | sort -u); done` vacío, y lo mismo con `D` entre el Plan y la Concept Note
- [ ] T-1.D20 Supply-chain: `none` declarado en §5, pasa de forma vacua

---

### 7.3 Branch 2 — `feature/paginado-partidos`

**Goal:** el listado de Partidos paginado para las dos cuentas, con la cantidad recordada,
todos los escenarios de la Spec cubiertos por tests, probado contra staging.

**Spec coverage:** FR-001 a FR-071 (incluidos los `a`, `b`, `c`), NFR-001 a NFR-008,
TC-001 a TC-041, AC-01 a AC-55, S-01 a S-10 y sus variantes.

#### 7.3.1 Design decisions specific to this branch

`TD-02` a `TD-16` (§3.1). El orden de las tareas pone cada test antes del código que
verifica, para verlo fallar (`TC-030`), sin commitear el estado rojo: primero el doble
(`T-2.1`), después las funciones puras (`T-2.2`, `T-2.3`), después la preferencia (`T-2.4`,
`T-2.5`), después el paginador (`T-2.6`, `T-2.7`) y al final las reglas (`T-2.9`).

#### 7.3.5 New / modified interfaces

File: `index.html`

```js
// TD-02 — dentro del bloque window.preferenciaDeOrden
leer: async () => { /* … */ return doc.exists ? { value: d.value, partidosPorPagina: d.partidosPorPagina } : null; },
guardar: async (valor) => { /* … */ await ref.set({ value: valor }, { merge: true }); },
guardarPartidosPorPagina: async (n) => { /* … */ await ref.set({ partidosPorPagina: n }, { merge: true }); },

// TD-03
let paginaPartidos = 1;
let partidosPorPagina = 10;

// TD-04
const OPCIONES_POR_PAGINA = [10, 25, 50, 100];
function normalizarPartidosPorPagina(crudo) { /* → 10 | 25 | 50 | 100 */ }

// TD-05
function rangoDePagina(total, porPagina, pagina) { /* → { pagina, paginas, desde, hasta } */ }
function numerosDePagina(pagina, paginas) { /* → Array<number | '…'> */ }
function textoMostrando(desde, hasta, total) { /* → string */ }

// TD-07, TD-08
function renderPaginadorPartidos(r, total) { /* → string HTML */ }
function trasCambiarPagina() { /* scroll, foco, anuncio */ }
function partidosEnLista() { /* → matches.length */ }
window.__irAPaginaPartidos = function (n) { /* … */ };
window.__cambiarPartidosPorPagina = function (crudo) { /* … */ };
```

File: `tests/fixtures-app.js` (`TD-13`): `fakeFirebase` acepta `datos['campos:<col>/<clave>']`;
`set(obj, { merge })`; `window.__ultimosCampos`; el parámetro `fallarLecturasDe` y la variable `window.__fallarLecturasDe`;
`window.__entrarComo(rol, uid)`.

#### 7.3.6 Tests

| Test | Archivo | Spec | Cómo se ve fallar |
|---|---|---|---|
| `'paginado/S-01d: …'`, `'paginado/NFR-007: …'` | `tests/paginado.test.js` | S-01d, NFR-007 | Antes de `T-2.3`: las funciones no existen y `extraer` tira |
| `'paginado/S-02c: …'`, `'paginado/S-02d: …'` | `tests/paginado.test.js` | S-02c, S-02d, FR-015, FR-016b, FR-016c | Ídem; además, cambiar a mano el criterio de `FR-016b` para que un hueco de una sola página muestre "…" en vez del número, y ver que `S-02c` falla en la página 4 ("1 … 3 4 5 … 25") |
| `'paginado/S-01e: …'`, `'paginado/TC-040: …'`, `'paginado/TC-041: …'` | `tests/paginado.test.js` | S-01e, TC-040, TC-041, FR-042 | Ídem; además, cambiar `includes(crudo)` por `includes(Number(crudo))` y ver que `"25"` deja de dar 10 |
| `'paginado/TC-012: …'` | `tests/paginado.test.js` | TC-012 | Complemento de texto: `renderMatchList` sigue copiando antes de ordenar (`[...matches].sort`); se ve fallar borrando la copia a mano. La verificación de comportamiento de `TC-012` es la de `paginado-pasar` |
| `'paginado/S-10a: …'`, `'paginado/S-10b: …'` | `tests/paginado.test.js` | S-10a, S-10b, FR-043, FR-044 | Antes de `T-2.5`, `S-10a` arranca con el almacén falso sembrado con `value` y `partidosPorPagina: 50`, como lo dejaría otra pestaña, y llama al `guardar` de hoy: falla en la aserción de que `partidosPorPagina` sigue en 50, porque hoy `guardar` reemplaza el documento. La parte que usa `guardarPartidosPorPagina` va después de esa aserción, así que la falla roja es la del reemplazo y no un método inexistente |
| `paginado-primera` | `tests/layout.test.js` | S-01, S-01a, S-01b, S-01c, S-01f, S-01g, FR-010a a FR-021, NFR-008, TC-021, TC-031 | Antes de `T-2.7`: no hay `nav.paginador` |
| `paginado-valor-invalido` | `tests/layout.test.js` | S-01e, TC-040, TC-041 | Ídem |
| `paginado-pasar` | `tests/layout.test.js` | S-02, S-02a, S-02b, S-02e, FR-033, FR-034, FR-035, TC-012 | Ídem. Con `'paginado/TC-012'`: recorre las cinco páginas, pasa a 25 y vuelve a 10, y compara la secuencia de `id` de las tarjetas, página por página, contra el orden esperado de `conPartidos(48)`; una mutación de `matches` la cambia. Se ve fallar agregando a mano un `matches.reverse()` en `__irAPaginaPartidos` y se revierte |
| `paginado-cantidad` | `tests/layout.test.js` | S-03, S-03a, S-03b, S-03c, NFR-005 | Ídem |
| `paginado-recordar` | `tests/layout.test.js` | S-04, S-04b, S-04c, NFR-006, TC-010 | Ídem. `S-04` siembra `campos:preferenciasOrden/u-test` con `{ partidosPorPagina: 50 }` (que la cantidad elegida se escribe lo prueba `S-03`); `S-04c` elige 50 en la página, lee `window.__ultimosCampos` y se lo pasa a `abrirOtraPagina` como `campos:preferenciasOrden/u-test` en sus `datos`, porque cada página arranca con su copia. `S-04c` usa `abrirOtraPagina`, que deja la página nueva en la solapa Jugadores ([tests/layout.test.js:481](../../tests/layout.test.js#L481)): el escenario vuelve a Partidos antes de mirar |
| `paginado-recordar-falla` | `tests/layout.test.js` | S-04a | Ídem; con `doble: { fallarLecturasDe: 'preferenciasOrden' }` |
| `paginado-volver` | `tests/layout.test.js` | S-05, S-05a, S-05b, S-05c, S-05d | Ídem |
| `paginado-cuenta` | `tests/layout.test.js` | S-06, S-06a, S-06b | Ídem; además, sacar a mano el reinicio de `TD-10` y ver que `S-06a` falla con 25 |
| `paginado-angosto-1`, `-5`, `-50` | `tests/layout.test.js` | S-07, S-07a, S-07b, S-07c, S-07d, S-07e, NFR-001 a NFR-004 | Ídem; además, cambiar a mano el corte a 600 px y ver que `S-07a` falla a 759 |
| `paginado-lector` | `tests/layout.test.js` | S-08, S-08a, FR-060 a FR-065 | Ídem |
| `paginado-jugadores` | `tests/layout.test.js` | S-10, FR-070 | Pasa sobre el código de hoy: se ve fallar insertando a mano un `nav.paginador` en `#roster` y se revierte |
| `'paginado/S-09: …'`, `'paginado/S-09a: …'`, `'paginado/S-09b: …'` | `tests/reglas.test.js` | S-09, S-09a, S-09b | Contra staging, con `REGLAS_STRICT=1`. `S-09` y `S-09b` esperan un rechazo: se ven fallar apuntando a mano la escritura a la propia cuenta y se revierte. `S-09a` espera un permiso y pasa con las reglas de hoy: se ve fallar apuntando a mano la lectura al `uid` de la otra cuenta, que se rechaza, y se revierte |

**Anchos y quién mide.** El runner corre `invariante` en cada ancho y `comprobar` una sola vez, en el primero de `caso.anchos || ANCHOS` ([tests/layout.test.js:5270](../../tests/layout.test.js#L5270), [5340](../../tests/layout.test.js#L5340)). Por eso: `paginado-primera`, `-valor-invalido`, `-pasar`, `-cantidad`, `-recordar`, `-recordar-falla`, `-volver`, `-cuenta`, `-lector` y `-jugadores` declaran `anchos: [1200]` y hacen todo en `comprobar`, en la vista ancha; `paginado-lector` cambia además a 360 con `page.setViewportSize` para `S-08a`. `paginado-angosto-1`, `-5` y `-50` declaran los trece anchos de `NFR-001`: su `invariante` mide en cada ancho el desborde (`NFR-001`), y en los anchos de `NFR-002` y `NFR-003` la alineación de la fila de paso (`OBS-02`, `OBS-03`); su `comprobar` corre a 360 y usa `page.setViewportSize` para los cruces de `S-07a` (759 → 760), `S-07c` (760 y 1200) y `S-07e` (390 → 844 → 390).

Cada escenario de layout lleva sus IDs en `spec: […]`. Las comprobaciones de estilo de
`paginado-primera` leen el estilo computado con una aserción por requisito (Spec `AC-23`) y
el contraste con la fórmula de luminancia relativa de WCAG (`NFR-008`, Spec `AC-14`).
`paginado-angosto-*` usan `anchos: [360, 390, 391, 480, 481, 759, 760, 768, 900, 901, 1099, 1100, 1200]`,
los de `NFR-001`.

#### 7.3.7 Verification

- [ ] `node tests/paginado.test.js` y `LAYOUT_STRICT=1 node tests/layout.test.js` pasan,
  incluidos los escenarios que ya existían
- [ ] `node tests/orden.test.js` y `node tests/sesion.test.js` pasan sin cambios (`TC-011`)
- [ ] `REGLAS_STRICT=1 node tests/reglas.test.js` pasa contra staging
- [ ] Cada test nuevo se vio fallar como dice la tabla de §7.3.6, con la salida en el PR
  (`TC-030`)
- [ ] Probado contra staging en navegador real a 360 y 1200 px (`T-2.11`)

#### 7.3.8 Files inventory

**New files:**
```
tests/paginado.test.js
```

**Modified files:**
```
index.html
tests/fixtures-app.js
tests/layout.test.js
tests/reglas.test.js
tests/README.md
AGENTS.md
```

#### 7.3.9 Task checklist (agent-runnable)

Implementation tasks (grouped into atomic commits):

- [ ] T-2.1 Ampliar `fakeFirebase` (`TD-13`) y correr `LAYOUT_STRICT=1 node tests/layout.test.js`:
  ningún escenario cambia
- [ ] T-2.C1 Commit — `test(paginado-partidos): el doble de Firestore guarda más de un campo`

- [ ] T-2.2 Escribir `tests/paginado.test.js` con los casos de funciones puras de §7.3.6 y
  **correrlo sobre el código de hoy**: tiene que fallar. Guardar la salida para el PR. No se
  commitea todavía
- [ ] T-2.3 Declarar `OPCIONES_POR_PAGINA`, `normalizarPartidosPorPagina`, `rangoDePagina`,
  `numerosDePagina` y `textoMostrando` (`TD-04`, `TD-05`); ver pasar el archivo y ver
  fallar cada regresión de §7.3.6; sumar `node tests/paginado.test.js` a `AGENTS.md` § Tests
  y a `tests/README.md`
- [ ] T-2.C2 Commit — `feat(paginado-partidos): calcula el rango y los números de página`,
  incluye `T-2.2` y `T-2.3`; el cuerpo lista `FR-002`, `FR-015`, `FR-016b`, `FR-016c`, `FR-042`

- [ ] T-2.4 Sumar a `tests/paginado.test.js` `S-10a` y `S-10b` (`TD-15`) y correrlos: `S-10a`
  falla. Guardar la salida. No se commitea todavía
- [ ] T-2.5 Aplicar `TD-02`, `TD-03` y `TD-09`; ver pasar `S-10a`/`S-10b`, `node tests/orden.test.js`,
  `node tests/sesion.test.js` y los escenarios `orden-*` de la suite de layout
- [ ] T-2.C3 Commit — `feat(paginado-partidos): guarda la cantidad sin pisar el orden (FR-044)`,
  incluye `T-2.4` y `T-2.5`; el cuerpo lista `FR-040`, `FR-041`, `FR-043`, `FR-046` y
  declara el cambio de interfaz de `orden-por-columnas` `TD-02`

- [ ] T-2.6 Escribir `conPartidos` (`TD-16`) y los escenarios `paginado-*` de §7.3.6, y
  **correrlos sobre el código de `T-2.C3`**: fallan por falta del paginador, salvo
  `paginado-jugadores`, que se hace fallar con la regresión de §7.3.6 y se revierte. Guardar
  cada salida. No se commitea todavía
- [ ] T-2.7 Copiar los trazos de `chevron-left.svg` y `chevron-right.svg` de
  `lucide-static@0.544.0` desde unpkg; aplicar `TD-06`, `TD-07`, `TD-08`, `TD-10`, `TD-11` y
  `TD-12`; ver pasar los escenarios de `T-2.6` y ver fallar las regresiones de §7.3.6
- [ ] T-2.8 Correr la suite de layout completa: los escenarios que ya existían siguen verdes
  con el paginador de una página debajo de los 7 partidos de prueba
- [ ] T-2.C4 Commit — `feat(paginado-partidos): pagina el listado de partidos (FR-001)`,
  incluye `T-2.6` a `T-2.8`; el cuerpo lista `FR-010` a `FR-036`, `FR-050` a `FR-065`

- [ ] T-2.9 [HUMANO: credenciales] Sumar a `tests/reglas.test.js` los casos `paginado/S-09`, `S-09a` y `S-09b`, que
  escriben `partidosPorPagina` con `PATCH` y `updateMask.fieldPaths=partidosPorPagina`
  (como `puedeEscribir`, [tests/reglas.test.js:265-281](../../tests/reglas.test.js#L265-L281)),
  restauran el documento al terminar, y correrlos con `REGLAS_STRICT=1` contra staging. Las
  credenciales de staging no están en el repositorio: las provee el owner en la sesión, como
  pide `tests/reglas.test.js`, y nunca se escriben en un archivo versionado; verlos fallar como dice §7.3.6
- [ ] T-2.C5 Commit — `test(paginado-partidos): las reglas protegen la cantidad de cada cuenta`

- [ ] T-2.10 Correr el gate de binding (`T-2.D8`) y cerrar cualquier hueco antes de seguir
- [ ] T-2.11 [HUMANO: credenciales] Abrir `index.html` localmente contra staging (un agente lo
  puede hacer con Playwright si el owner le da las credenciales): como `jugador`, elegir 25, ordenar
  Jugadores por Goles, recargar y ver las dos preferencias conservadas (`A-01`); pasar de página, entrar a un partido y volver; como `admin`, borrar el último
  partido de la última página; cerrar sesión y entrar con la otra cuenta
- [ ] T-2.11b [HUMANO] En un teléfono real, girar la pantalla en la página 3. Es lo único de
  `T-2.11` que un agente no puede hacer; `S-07e` lo cubre en el navegador
- [ ] T-2.12 [P] Capturas a 360 y 1200 px con una página, con cinco y con muchas
- [ ] T-2.12b [HUMANO] El owner aprueba las capturas de `T-2.12`

DoD verification (§6). Todo arreglo hecho durante la verificación va en un commit propio,
con un número de `T-2.C*` nuevo y tipo `fix(...)`:

- [ ] T-2.D1 Tests nuevos pasan — `node tests/paginado.test.js && LAYOUT_STRICT=1 node tests/layout.test.js && REGLAS_STRICT=1 node tests/reglas.test.js`
- [ ] T-2.D2 Tests existentes pasan — `node tests/motor.test.js && node tests/cancha.test.js && node tests/panel.test.js && node tests/finalizado.test.js && node tests/eventos.test.js && node tests/toque.test.js && node tests/escapado.test.js && node tests/colores.test.js && node tests/fecha.test.js && node tests/puestos.test.js && node tests/orden.test.js && node tests/intercambio.test.js && node tests/sesion.test.js && node tests/rol-script.test.js`
- [ ] T-2.D3 Linter: no aplica (§5), declarado
- [ ] T-2.D4 Type-checker: no aplica (§5), declarado
- [ ] T-2.D5 Sin `TODO`/`FIXME`/`HACK` — `git diff main -- index.html tests/ | grep -E "^\+.*(TODO|FIXME|HACK)"` vacío
- [ ] T-2.D6 [OTRA SESIÓN] Implementación revisada contra §5 — como el proyecto tiene una sola persona, la hace un agente nuevo de otra familia de modelo sin la conversación de la rama, que el owner abre con el prompt de §7.3.10, y el autor verifica cada hallazgo contra el código. La descripción del PR lista las filas de §5 con su resultado
- [ ] T-2.D7 [OTRA SESIÓN] Cada FR/NFR/TC de la Spec está implementado — misma revisión independiente que `T-2.D6`; la descripción del PR copia la tabla de §7.3.5 con un tilde por símbolo
- [ ] T-2.D8 Binding de escenarios y variantes — ``comm -23 <({ grep -oE "^#### +Scenario +S-[0-9]+" docs/paginado-partidos/PAGINADO_PARTIDOS_SPEC.md | grep -oE "S-[0-9]+"; grep -oE '^- `S-[0-9]+[a-z]* \[' docs/paginado-partidos/PAGINADO_PARTIDOS_SPEC.md | grep -oE "S-[0-9]+[a-z]*"; } | sort -u) <(grep -rhE "(spec:|prueba\()" tests/ | grep -oE "paginado/S-[0-9]+[a-z]*" | sed 's#paginado/##' | sort -u)`` vacío
- [ ] T-2.D8b Bloques `Variants:` presentes — mismo `awk` que `T-1.D8b`, vacío
- [ ] T-2.D9 Binding de NFRs — `comm -23 <(sed -n '/^## 8\./,/^## 9\./p' docs/paginado-partidos/PAGINADO_PARTIDOS_SPEC.md | grep -oE "NFR-[0-9]+" | sort -u) <(grep -rhE "(spec:|prueba\()" tests/ | grep -oE "paginado/NFR-[0-9]+" | sed 's#paginado/##' | sort -u)` vacío. La sección 8 de la Spec nombra también `NFR-002` de `orden-por-columnas`, que es el mismo número que el `NFR-002` propio: el gate lo cubre con el propio
- [ ] T-2.D10 Mismo comando que `T-1.D10`, vacío
- [ ] T-2.D10b Mismo comando que `T-1.D10b`, vacío
- [ ] T-2.D10c Cada TC que §12.9 verifica con un test lleva su etiqueta en `tests/` — `comm -23 <(printf 'TC-010\nTC-012\nTC-021\nTC-031\nTC-040\nTC-041\n') <(grep -rhE "(spec:|prueba\()" tests/ | grep -oE "paginado/TC-[0-9]+" | sed 's#paginado/##' | sort -u)` vacío
- [ ] T-2.D10d Corre el bloque de comandos de §12.9 (`TC-001`, `TC-002`, `TC-013`, `TC-031`): cada uno imprime lo que dice su comentario
- [ ] T-2.D11 Historial limpio — `git log --oneline main..HEAD`, cada commit con formato §5 y la línea entera ≤ 72 caracteres: `git log --format=%s main..HEAD | awk 'length > 72'` vacío
- [ ] T-2.D12 Descripción del PR: resumen, IDs de la Spec, `TD-*` tomadas, las salidas rojas de §7.3.6, el cambio de interfaz de `orden-por-columnas` `TD-02`, las revisiones de `T-2.D6` y `T-2.D7`
- [ ] T-2.D13 Gate propio: `T-2.11`, `T-2.11b`, `T-2.12` y `T-2.12b` hechos
- [ ] T-2.D14 [HUMANO: confirma] PR abierto contra `main` (o merge directo a pedido del owner, con el contenido de `T-2.D12` en el commit de merge). Abrir el PR y mergear publican: el agente lo hace sólo con la confirmación explícita del owner en esa sesión
- [ ] T-2.D15 Mismo comando que `T-1.D15`, ≥ 1
- [ ] T-2.D16 Mismo comando que `T-1.D16`, vacío
- [ ] T-2.D17 Mismo comando que `T-1.D17`, vacío
- [ ] T-2.D18 Mismo comando que `T-1.D18`, vacío
- [ ] T-2.D18b Mismo comando que `T-1.D18b`, vacío en los tres documentos
- [ ] T-2.D19 Mismo comando que `T-1.D19`, vacío
- [ ] T-2.D20 Supply-chain: `none` declarado en §5, pasa de forma vacua

#### 7.3.10 Lo que le toca al owner y el prompt de la revisión de código

Tareas marcadas `[HUMANO]` u `[OTRA SESIÓN]`: `T-2.9` y `T-2.11` (credenciales de staging),
`T-2.11b` (teléfono real), `T-2.12b` (aprobar capturas), `T-2.D6` y `T-2.D7` (abrir la
sesión de revisión), `T-2.D14` y `T-1.D14` (confirmar el PR o el merge).

Prompt de `T-2.D6`/`T-2.D7`, para una sesión nueva con un modelo de otra familia:

```
Revisá la rama feature/paginado-partidos contra main, sin editar nada.
Fuentes: docs/paginado-partidos/PAGINADO_PARTIDOS_SPEC.md y
docs/paginado-partidos/PAGINADO_PARTIDOS_IMPLEMENTATION_PLAN.md, y AGENTS.md.
1. Para cada fila de §5 del Plan, decí si el diff la cumple, con archivo:línea.
2. Para cada símbolo de §7.3.5, decí si existe con esa firma y hace lo que dice su TD.
3. Para cada FR, NFR y TC de la Spec, decí dónde está implementado o que falta.
Respondé en el chat con una tabla por punto; no escribas archivos.
```

## 8. Data model & migrations

Un campo nuevo, `partidosPorPagina` (número entero), en los documentos existentes de
`preferenciasOrden/{uid}`. Sin migración: un documento sin el campo da 10 (`FR-003`,
`S-04b`), y el campo se crea con la primera elección de cada cuenta. No hay fases de
expandir / migrar / contraer, así que no corresponde diagrama §8.2.

## 9. API & contract changes

Sin endpoints. El contrato interno de `window.preferenciaDeOrden` cambia (`TD-02`): `leer()`
devuelve `{ value, partidosPorPagina }` en lugar del texto de `value`, `guardar` escribe con
`merge` y se suma `guardarPartidosPorPagina`. No hay pares productor/consumidor nuevos entre
servicios, así que no corresponde diagrama §9.2.1.

## 10. Configuration & feature flags

No aplica — `TD-01`. Sin flag, el kill-switch es revertir el merge. Revertir deja el campo
`partidosPorPagina` en los documentos de quienes lo eligieron; la versión anterior lo ignora
(Spec `A-03`) y lo borra la primera vez que esa cuenta guarda un orden.

## 11. Observability

> El proyecto no tiene telemetría de producción (riesgo aceptado, `R-01`). Como fija la
> Spec (`AC-54`), cada `OBS-*` es un *automated check*: el test que mide el NFR, con su
> umbral de falla, que corre en cada PR.

| ID | Signal | Type | Source | Binds to | Threshold / use |
|---|---|---|---|---|---|
| OBS-01 | `scrollWidth === clientWidth` y ningún borde derecho fuera del viewport, en los trece anchos de `NFR-001` | automated check | `paginado-angosto-1`, `-5`, `-50` | NFR-001, R-05 | Falla ante cualquier desborde |
| OBS-02 | Las dos flechas y "Página 50 de 50" con el mismo centro vertical, a 360 y 759 px | automated check | `paginado-angosto-50` | NFR-002, R-05 | Falla si un centro se aparta 12 px o más |
| OBS-03 | Anterior, seis números, "…" y Siguiente con el mismo centro vertical, a 760 y 1200 px | automated check | `paginado-angosto-50` | NFR-003, R-05 | Ídem |
| OBS-04 | Alto y ancho de cada control | automated check | `paginado-lector`, `paginado-angosto-*` | NFR-004 | Falla ante un control de menos de 48 px |
| OBS-05 | Lecturas y escrituras durante 10 cambios de página y 1 de cantidad, en Firestore y en el navegador | automated check | `paginado-cantidad` (`window.__escrituras`, `window.__lecturas`, y `localStorage.length` y `sessionStorage.length` antes y después) | NFR-005 | Falla ante una lectura o escritura de más |
| OBS-06 | Lecturas de `preferenciasOrden` en el arranque | automated check | `paginado-recordar` | NFR-006 | Falla si no es exactamente 1 |
| OBS-07 | Cada partido una vez y en orden al recorrer todas las páginas | automated check | `'paginado/NFR-007: …'` | NFR-007 | Falla ante un repetido, un faltante o un desorden |
| OBS-08 | Contraste de cada texto del paginador contra su fondo | automated check | `paginado-primera` | NFR-008 | Falla por debajo de 4,5:1 |

**Dashboards:** ninguno — no aplica a este proyecto.

## 12. Test plan

### 12.1 Scenario Traceability Matrix

| Spec scenario | Test | Level | Branch |
|---|---|---|---|
| S-01 | `tests/layout.test.js` `paginado-primera` | e2e | Branch 2 |
| S-01a `[boundary]` | `tests/layout.test.js` `paginado-primera` | e2e | Branch 2 |
| S-01b `[boundary]` | `tests/layout.test.js` `paginado-primera` | e2e | Branch 2 |
| S-01c `[boundary]` | `tests/layout.test.js` `paginado-primera` | e2e | Branch 2 |
| S-01d `[property]` | `tests/paginado.test.js` `'paginado/S-01d: …'` | property | Branch 2 |
| S-01e `[failure]` | `tests/paginado.test.js` `'paginado/S-01e: …'` + `tests/layout.test.js` `paginado-valor-invalido` | unit, e2e | Branch 2 |
| S-01f `[boundary]` | `tests/layout.test.js` `paginado-primera` (con `admin`) | e2e | Branch 2 |
| S-01g `[boundary]` | `tests/layout.test.js` `paginado-primera` | e2e | Branch 2 |
| S-02 | `tests/layout.test.js` `paginado-pasar` | e2e | Branch 2 |
| S-02a `[boundary]` | `tests/layout.test.js` `paginado-pasar` | e2e | Branch 2 |
| S-02b `[boundary]` | `tests/layout.test.js` `paginado-pasar` | e2e | Branch 2 |
| S-02c `[boundary]` | `tests/paginado.test.js` `'paginado/S-02c: …'` | unit | Branch 2 |
| S-02d `[boundary]` | `tests/paginado.test.js` `'paginado/S-02d: …'` | unit | Branch 2 |
| S-02e `[boundary]` | `tests/layout.test.js` `paginado-pasar` | e2e | Branch 2 |
| S-03 | `tests/layout.test.js` `paginado-cantidad` | e2e | Branch 2 |
| S-03a `[boundary]` | `tests/layout.test.js` `paginado-cantidad` | e2e | Branch 2 |
| S-03b `[failure]` | `tests/layout.test.js` `paginado-cantidad` (`escrituraFalla`) | e2e | Branch 2 |
| S-03c `[boundary]` | `tests/layout.test.js` `paginado-cantidad` | e2e | Branch 2 |
| S-04 | `tests/layout.test.js` `paginado-recordar` | e2e | Branch 2 |
| S-04a `[failure]` | `tests/layout.test.js` `paginado-recordar-falla` (`doble: { fallarLecturasDe: 'preferenciasOrden' }`) | e2e | Branch 2 |
| S-04b `[boundary]` | `tests/layout.test.js` `paginado-recordar` | e2e | Branch 2 |
| S-04c `[boundary]` | `tests/layout.test.js` `paginado-recordar` (`abrirOtraPagina`) | e2e | Branch 2 |
| S-05 | `tests/layout.test.js` `paginado-volver` | e2e | Branch 2 |
| S-05a `[boundary]` | `tests/layout.test.js` `paginado-volver` | e2e | Branch 2 |
| S-05b `[boundary]` | `tests/layout.test.js` `paginado-volver` | e2e | Branch 2 |
| S-05c `[boundary]` | `tests/layout.test.js` `paginado-volver` | e2e | Branch 2 |
| S-05d `[boundary]` | `tests/layout.test.js` `paginado-volver` | e2e | Branch 2 |
| S-06 | `tests/layout.test.js` `paginado-cuenta` | e2e | Branch 2 |
| S-06a `[boundary]` | `tests/layout.test.js` `paginado-cuenta` | e2e | Branch 2 |
| S-06b `[failure]` | `tests/layout.test.js` `paginado-cuenta` | e2e | Branch 2 |
| S-07 | `tests/layout.test.js` `paginado-angosto-5` | e2e | Branch 2 |
| S-07a `[boundary]` | `tests/layout.test.js` `paginado-angosto-5` | e2e | Branch 2 |
| S-07b `[boundary]` | `tests/layout.test.js` `paginado-angosto-50` | e2e | Branch 2 |
| S-07c `[boundary]` | `tests/layout.test.js` `paginado-angosto-50` | e2e | Branch 2 |
| S-07d `[boundary]` | `tests/layout.test.js` `paginado-angosto-1`, `-5`, `-50` | e2e | Branch 2 |
| S-07e `[boundary]` | `tests/layout.test.js` `paginado-angosto-5` | e2e | Branch 2 |
| S-08 | `tests/layout.test.js` `paginado-lector` | e2e | Branch 2 |
| S-08a `[boundary]` | `tests/layout.test.js` `paginado-lector` | e2e | Branch 2 |
| S-09 | `tests/reglas.test.js` `'paginado/S-09: …'` | integration | Branch 2 |
| S-09a `[boundary]` | `tests/reglas.test.js` `'paginado/S-09a: …'` | integration | Branch 2 |
| S-09b `[failure]` | `tests/reglas.test.js` `'paginado/S-09b: …'` | integration | Branch 2 |
| S-10 | `tests/layout.test.js` `paginado-jugadores` | e2e | Branch 2 |
| S-10a `[concurrency]` | `tests/paginado.test.js` `'paginado/S-10a: …'` | unit | Branch 2 |
| S-10b `[concurrency]` | `tests/paginado.test.js` `'paginado/S-10b: …'` | unit | Branch 2 |

### 12.2 Impact Traceability

| ID | Scope | Description | Triggered by | Risk | OBS | Mitigation task |
|---|---|---|---|---|---|---|
| IMP-01 | code | `renderMatchList` corta el listado y dibuja el paginador; tres funciones puras, dos manejadores y dos estados nuevos | FR-001, FR-010, FR-030, TC-012 | R-05 | OBS-01, OBS-07 | `T-2.3`, `T-2.7` |
| IMP-02 | code | La interfaz `window.preferenciaDeOrden` de `orden-por-columnas` cambia: `leer()` devuelve un objeto y `guardar` escribe con `merge` | FR-043, FR-044, TC-011 | R-03 | OBS-06 | `T-2.5` |
| IMP-03 | system | Los documentos `preferenciasOrden/{uid}` ganan el campo `partidosPorPagina`; las reglas no cambian | FR-040, TC-002, S-09 | R-02, R-06 | OBS-05 | `T-2.5`, `T-2.9` |
| IMP-04 | business | Todas las cuentas ven, desde el merge, 10 partidos por página en lugar de todos | FR-001, FR-003, US-01 | R-01 | OBS-07 | `T-2.11` |
| IMP-05 | code | El doble de Firestore de los tests aprende campos, fallas de lectura y cuentas con otro `uid` | S-03c, S-04a, S-06 | R-04 | — | `T-2.1` |

Alcance `external`: sin filas. La aplicación no tiene consumidores fuera del repositorio.

### 12.3 Unit tests

- `tests/paginado.test.js`: funciones puras (`S-01d`, `S-01e`, `S-02c`, `S-02d`, `NFR-007`,
  `TC-012`, `TC-040`, `TC-041`) y el bloque de preferencia contra un almacén falso (`S-10a`,
  `S-10b`).
- `node tests/orden.test.js` y `node tests/sesion.test.js` sin cambios (`TC-011`).

### 12.4 Integration tests

- `tests/reglas.test.js`, casos `paginado/S-09*`, contra las reglas de staging.

### 12.5 Contract tests

*No aplica* — sin pares productor/consumidor.

### 12.6 End-to-end / smoke tests

- `tests/layout.test.js` con `LAYOUT_STRICT=1`, escenarios `paginado-*` (§7.3.6).
- Prueba contra staging en navegador real (`T-2.11`).

### 12.7 Manual QA

- `T-2.11`: el flujo completo con las dos cuentas de staging y el giro del teléfono.
- `T-2.12`: capturas para el owner.

### 12.8 Performance / load tests

Ningún NFR de la Spec es de tiempo. Las mediciones de los ocho NFR (`AC-51`):

- `NFR-001`: `paginado-angosto-*`, trece anchos (`OBS-01`).
- `NFR-002`, `NFR-003`: `paginado-angosto-50` (`OBS-02`, `OBS-03`).
- `NFR-004`: `paginado-lector` y `paginado-angosto-*` (`OBS-04`).
- `NFR-005`: `paginado-cantidad` (`OBS-05`).
- `NFR-006`: `paginado-recordar` (`OBS-06`).
- `NFR-007`: `'paginado/NFR-007: …'` (`OBS-07`).
- `NFR-008`: `paginado-primera` (`OBS-08`).

### 12.9 Technical constraint verification (`AC-52`)

| TC | Verification |
|---|---|
| TC-001 | Bloque de comandos de abajo, `TC-001` (`AC-15`); lo corre `T-2.D10d` |
| TC-002 | Bloque de comandos de abajo, `TC-002` (`AC-16`). Se excluye `collection('preferenciasOrden')` porque `guardarPartidosPorPagina` (`TD-02`) la nombra legítimamente: lo que la Spec prohíbe es una colección **nueva**. Además, `paginado/S-09` contra staging; lo corre `T-2.D10d` |
| TC-003 | El comando de `TC-002`, y `paginado-cantidad` con `paginado/NFR-005` (`OBS-05`): diez cambios de página no leen ni escriben nada, en Firestore ni en el navegador |
| TC-010 | `paginado-recordar` con `'paginado/TC-010'`: una sola lectura de `preferenciasOrden` (`AC-17`), como pide `orden-por-columnas` `NFR-002`; junto a `TC-014` y `TC-015` de esa feature, que esta rama respeta sin cambiarlos |
| TC-011 | `node tests/orden.test.js` pasa sin cambios: `orden/TC-013` (`AC-18`) |
| TC-012 | `paginado-pasar` con `'paginado/TC-012'`, que compara el orden de las tarjetas después de recorrer páginas y cambiar la cantidad (`AC-19`); complemento de texto en `'paginado/TC-012: …'` de `tests/paginado.test.js` |
| TC-013 | Bloque de comandos de abajo, `TC-013`: compara con `extraer` las funciones del motor entre `main` y la rama; `node tests/motor.test.js` pasa (`AC-20`); lo corre `T-2.D10d` |
| TC-020 | `paginado-lector` (`AC-21`) |
| TC-021 | `paginado-primera` con `'paginado/TC-021'` (`AC-14`) |
| TC-030 | `T-2.D8`, `T-2.D9` y las salidas rojas de §7.3.6 en el PR (`AC-22`) |
| TC-031 | `paginado-primera` con `'paginado/TC-031'` (estilo computado, Spec `AC-23`); revisión del diff de CSS contra `.claude/skills/football-app-design/`; bloque de comandos de abajo, `TC-031` (ningún color literal nuevo; los íconos usan `currentColor`, como `ICON_CHEVRON`); lo corre `T-2.D10d` |
| TC-040 | `'paginado/TC-040: …'` y `paginado-valor-invalido` con `'paginado/TC-040'` (`AC-25`) |
| TC-041 | `'paginado/TC-041: …'` y `paginado-valor-invalido` con `'paginado/TC-041'`: una cantidad con marcado sembrada en la preferencia no aparece en el HTML (`AC-26`) |

Comandos de las filas de arriba. Se escriben acá y no en la tabla porque dentro de una tabla
Markdown el `|` se escapa como `\|`, y pegado así en una terminal `grep -E` lo toma como una
barra literal: el comando nunca encuentra nada y nunca falla. Cada uno, corrido desde la raíz
del repositorio en la rama 2, imprime lo indicado:

```bash
# TC-001 — sólo index.html entre los archivos de la aplicación; ningún <script> ni <link> nuevo
git diff --name-status main -- . ':!tests' ':!docs' ':!AGENTS.md'      # una línea: M index.html
git diff main -- index.html | grep -E '^\+.*<(script|link)'            # vacío

# TC-002 — ninguna persistencia en el navegador ni colección nueva (sin contar comentarios)
git diff -U0 main -- index.html | grep -E '^\+' | grep -vE '^\+\s*(//|/\*|\*)' \
  | grep -E 'localStorage|sessionStorage|indexedDB|collection\(' \
  | grep -v "collection('preferenciasOrden')"                             # vacío

# TC-031 — ningún color literal nuevo
git diff main -- index.html | grep -E '^\+.*(#[0-9a-fA-F]{3,6}\b|rgba?\()'  # vacío

# TC-013 — las funciones del motor no cambian
node -e '
const { execSync } = require("child_process"); const fs = require("fs");
const { extraer } = require("./tests/harness");
const antes = execSync("git show main:index.html").toString(), ahora = fs.readFileSync("index.html", "utf8");
const nombres = ["generarEquiposEstrategia1", "generarEquiposEstrategia2", "generarEquiposEstrategia3",
  "generarEquiposEstrategia4", "resolverArqueros", "explicacionesDelArmado"];
const cambian = nombres.filter(n => extraer(antes, n) !== extraer(ahora, n));
if (cambian.length) { console.log("cambian: " + cambian.join(", ")); process.exit(1); }'  # vacío, sale con 0
```

Cada `grep` se ve fallar una vez antes de darlo por bueno: con `echo '+ localStorage.x' | grep -E 'localStorage|sessionStorage'`
tiene que imprimir la línea (comprobado el 2026-11-30 que la forma con `\|` no la imprime).

## 13. Rollout plan

1. Mergear la rama 1 (`docs/paginado-partidos`) a `main`.
2. Crear la rama 2 desde `main`, completar su checklist y su DoD.
3. Probar contra staging (`T-2.11`, `T-2.12`).
4. Mergear a `main`: GitHub Pages publica contra la base real y el workflow sube la versión.
5. No hay flag que retirar (`TD-01`) ni reglas que publicar (`TC-002`).

## 14. Risks & rollback

| ID | Risk | Likelihood | Severity | Detection signal | Mitigation task | Rollback procedure |
|---|---|---|---|---|---|---|
| R-01 | Sin telemetría, un problema que los tests no atrapen se descubre cuando alguien del grupo lo cuenta | med | low | manual — reporte del grupo | accepted (rationale: telemetría para un paginador sería infraestructura anticipada, prohibida por Simplicidad ante todo) | Revertir el merge |
| R-02 | Una pestaña abierta con la versión anterior guarda el orden y borra `partidosPorPagina` | low | low | `S-10b` | accepted (rationale: riesgo aceptado por el owner, Concept Note `D-04`; en el peor caso la cuenta vuelve a 10 y elige otra vez) | — |
| R-03 | El cambio de `leer()` rompe el orden de Jugadores | low | med | `node tests/orden.test.js`, escenarios `orden-*` | `T-2.5` | Revertir el commit de `T-2.C3` |
| R-04 | El cambio del doble de Firestore altera algún escenario existente | low | low | `T-2.1` (suite completa) | `T-2.1` | Revertir el commit de `T-2.C1` |
| R-05 | El corte de 760 px no alcanza para la fila ancha, o la angosta no entra a 360 px | low | med | `OBS-01`, `OBS-02`, `OBS-03` | `T-2.7` | Mover el corte en una revisión de la Spec (§15 de la Spec) |
| R-06 | La escritura con `merge` es rechazada por las reglas de producción | low | high | `paginado/S-09a` contra staging; `T-2.11` | `T-2.9` | Revertir el merge. Las reglas de los dos proyectos se publicaron con el mismo texto el 2026-10-02 ([`firestore-rules.md`](../rol-en-el-token/contracts/firestore-rules.md):37-40) |
| R-07 | Los escenarios de layout existentes cambian con el paginador de una página debajo del listado | med | low | `T-2.8` (suite completa) | `T-2.8` | Ajustar el escenario afectado en el mismo commit |
| R-08 | En algunos navegadores de escritorio, cada flecha del teclado sobre el desplegable cerrado dispara `change`, y `FR-034` manda el foco al listado: quien quiere pasar de 10 a 100 con el teclado pierde el foco en la primera flecha `[INFERRED — no probado en un navegador]` | med | low | manual — `T-2.11` | accepted (rationale: es consecuencia de `FR-034`, elegido por el owner; si `T-2.11` lo confirma, se vuelve a la Spec para que el foco no se mueva al cambiar la cantidad) | — |

**Worst-case blast radius:** el listado de partidos se dibuja mal o la cantidad no se
recuerda. Ningún partido se modifica, porque la feature sólo escribe un campo de la
preferencia de cada cuenta; revertir el merge devuelve el listado completo de antes.

## 15. Open questions & assumptions

### 15.1 Open questions

| ID | Question | Owner | Resolution by branch | Notes |
|---|---|---|---|---|
| OPEN-Q-01 | (Spec §16) ¿Cómo se guarda la cantidad dentro del documento? | Lucas Manoukian | Resuelta en este Plan | **Campo propio con `merge`** (`TD-02`): cumple `FR-044` entre pestañas sin leer antes de escribir |
| OPEN-Q-02 | ¿El owner confirma `trunk-based` con una sola rama de código (§7.0)? | Lucas Manoukian | Resuelta en este Plan | **Sí**, confirmado el 2026-11-30 |

### 15.2 Assumptions

| ID | Assumption | Owner | If false |
|---|---|---|---|
| A-01 | `set(…, { merge: true })` del SDK de Firestore que carga la aplicación por CDN escribe sólo los campos que recibe y deja los demás. Los casos de `tests/reglas.test.js` escriben por REST y no por el SDK, así que no lo prueban: lo comprueba `T-2.11` en staging (elegir 25, ordenar Jugadores, recargar: se conservan las dos) | Lucas Manoukian | `S-10a` falla en staging y la cantidad tendría que viajar dentro de `value`, con lectura previa (Spec `OPEN-Q-01`) |
| A-02 | La regla de `preferenciasOrden/{uid}` permite la escritura con `merge`, que el servidor trata como `update` (`allow read, write` la incluye). `paginado/S-09a` lo comprueba | Lucas Manoukian | `R-06`: habría que publicar una regla, lo que contradice `TC-002`; se vuelve a la Spec |

## 16. Acceptance criteria coverage

| Spec AC | Satisfied by | Test |
|---|---|---|
| AC-01 | Branch 2 | `paginado-primera`, `paginado-valor-invalido`, `paginado-pasar`, `paginado-cantidad`, `paginado-recordar`, `paginado-volver` y los casos de `tests/paginado.test.js` — `S-01` a `S-05` (§12.1) |
| AC-02 | Branch 2 | `paginado-cuenta` — `S-06` |
| AC-03 | Branch 2 | `paginado-lector` — `S-08` |
| AC-04 | Branch 2 | `paginado-jugadores`, `'paginado/S-10a: …'`, `'paginado/S-10b: …'` — `S-10` |
| AC-10 | Branch 2 | `paginado-angosto-*` (`NFR-001` a `NFR-003`) + salidas rojas de §7.3.6 |
| AC-11 | Branch 2 | `paginado-lector` (`NFR-004`) |
| AC-12 | Branch 2 | `paginado-cantidad`, `paginado-recordar` (`NFR-005`, `NFR-006`) |
| AC-13 | Branch 2 | `'paginado/NFR-007: …'` |
| AC-14 | Branch 2 | `paginado-primera` (`NFR-008`, `TC-021`) |
| AC-15 | Branch 2 | §12.9 `TC-001` |
| AC-16 | Branch 2 | §12.9 `TC-002`, `TC-003` |
| AC-17 | Branch 2 | §12.9 `TC-010` |
| AC-18 | Branch 2 | §12.9 `TC-011` |
| AC-19 | Branch 2 | §12.9 `TC-012` |
| AC-20 | Branch 2 | §12.9 `TC-013` |
| AC-21 | Branch 2 | §12.9 `TC-020` |
| AC-22 | Branch 2 | §12.9 `TC-030` |
| AC-23 | Branch 2 | §12.9 `TC-031` |
| AC-25 | Branch 2 | §12.9 `TC-040` |
| AC-26 | Branch 2 | §12.9 `TC-041` |
| AC-30 | Branch 2 | `paginado/S-09*` con `REGLAS_STRICT=1` |
| AC-50 | Branch 2 | meta-gate — §12.1 completa; `T-2.D8` y `T-2.D8b` vacíos |
| AC-51 | Branch 2 | meta-gate — §12.8 y `T-2.D9` |
| AC-52 | Branch 1 y 2 | meta-gate — §12.9, `T-N.D10` y `T-N.D10b` |
| AC-53 | Branch 1 y 2 | meta-gate — §12.2, `T-N.D15` |
| AC-54 | Branch 1 y 2 | meta-gate — §11, `T-N.D16` |
| AC-55 | Branch 1 y 2 | meta-gate — `Supply-chain: none` en §5, `T-N.D20` |

## 17. Change log

| Date | Author | Change |
|---|---|---|
| 2026-11-30 | Lucas Manoukian (claude-opus-5-5) | Initial draft desde la Spec (`9fc5cf7`). Hueco encontrado al derivar y corregido en la Spec (`T-1.1`): `NFR-001` medía un solo lado de los cortes `max-width`. Resuelve la Spec `OPEN-Q-01` con un campo propio y escrituras con `merge` (`TD-02`), que cambia la interfaz de `orden-por-columnas` `TD-02`. Hallazgos al leer el código: el doble de Firestore sólo conoce `value` y `__entrarComo` reusa el `uid` (`TD-13`); los tests de dos pestañas no se pueden hacer en el navegador, porque cada página tiene su copia de los datos (`TD-14`); los datos de prueba traen 7 partidos (`TD-16`). Los dos diagramas se renderizaron con mermaid-cli y se revisó el PNG. Gates `T-1.D5`, `T-1.D8b`, `T-1.D10`, `T-1.D10b`, `T-1.D15` a `T-1.D19` corridos sobre este borrador: vacíos (`T-1.D15`, 5 filas). Al correrlos, `T-1.D10b` tomaba el `TC-015` de `orden-por-columnas` y `T-1.D18b` leía como definiciones duplicadas las filas de la tabla de resolución de la Spec §3.3; los dos gates pasan a tomar sólo definiciones y esas filas a decir "Concept OPEN-Q-NN". `T-1.D11` todavía no, porque no había commit del Plan. Self-critique: skipped (pendiente de decisión del owner). |
| 2026-11-30 | Lucas Manoukian (claude-opus-5-5) | El owner confirma `trunk-based` con una sola rama de código (`OPEN-Q-02`, §7.0). Autocrítica contra la rúbrica (per-doc y cross-doc contra la Spec), mismo modelo que el autor. 🔴 resuelto: el gate de `TC-002` en §12.9 marcaba cualquier `collection(` agregado, y `guardarPartidosPorPagina` necesita nombrar `preferenciasOrden`: habría fallado con el código correcto; ahora excluye esa colección. 🟡 resueltos: `A-01` decía que `paginado/S-09a` prueba el `merge` del SDK, pero esos casos escriben por REST; lo comprueba `T-2.11`, que suma el paso. `TC-003` y `OBS-05` medían `NFR-005` en escenarios distintos; los dos en `paginado-cantidad`. `abrirOtraPagina` deja la página en Jugadores (`tests/layout.test.js:481`) y `S-04c` mira Partidos: se anota. `TD-08` comparaba el destino sin acotarlo: pedir una página inexistente habría movido la vista sin cambiar nada. 🔵 resueltos: `TD-13` dice cuándo el doble devuelve `exists`; la fila de `TC-031` hablaba de una excepción que no existe; `R-06` cita el texto que dice que las reglas de los dos proyectos son iguales. Comprobado: los seis asuntos de commit de §7 miden 72 caracteres o menos. Self-critique: passed (1🔴 / 4🟡 / 3🔵). |
| 2026-11-30 | Lucas Manoukian (claude-opus-5-5) | Enmiendas desde la crítica independiente [`PAGINADO_PARTIDOS_PLAN_CRITIQUE_2026-11-30_sonnet-5-5.md`](./PAGINADO_PARTIDOS_PLAN_CRITIQUE_2026-11-30_sonnet-5-5.md) (COMMENT, 0🔴 / 7🟡 / 6🔵), cada hallazgo verificado contra el código antes de aplicarlo; se aplicaron los trece. 🟡 1: los comandos de §12.9 escribían `\\|` dentro de `grep -E` (reproducido: no encuentran nada); pasan a un bloque de código bajo la tabla, y `T-2.D10d` los corre. 🟡 2: `TC-012` se verifica por comportamiento en `paginado-pasar` (orden de las tarjetas tras recorrer páginas y cambiar la cantidad). 🟡 3: el runner corre `comprobar` sólo en el primer ancho (`tests/layout.test.js:5340`); §7.3.6 dice qué `anchos` declara cada escenario y quién mide qué. 🟡 4: `fallarLecturasDe` pasa a parámetro de `fakeFirebase` (rige desde el arranque) y `S-04a` a su propio escenario; §7.3.6 dice cómo llega el 50 a `S-04` y `S-04c`. 🟡 5: las salidas rojas de `S-10a`, `S-02c` y `S-09a` se describen como ocurren. 🟡 6: `trasCambiarPagina` escrito entero, y el anuncio se vacía y se escribe en el cuadro siguiente para que se repita aunque el texto no cambie. 🟡 7: tareas `[HUMANO]` y `[OTRA SESIÓN]` marcadas, §7.3.10 con la lista del owner y el prompt de la revisión de código, `T-2.11b` y `T-2.12b` nuevas. 🔵 8: `T-1.C1` se parte en dos commits y el scope vuelve a `paginado-partidos`, el de los commits anteriores. 🔵 9: CSS mobile-first, sin hueco entre 759 y 760. 🔵 10: deshabilitado con `opacity: 0.4` como `Button.jsx:69`, y `R-08` para el foco con las flechas del selector. 🔵 11: `OBS-05` mide también el almacenamiento del navegador. 🔵 12: los gates de binding miran sólo líneas con `spec:` o `prueba(`, y `T-N.D17` rechaza un `—`; la lista fija de `T-2.D10c` se deja como está. 🔵 13: la frase sobre `.btn-ghost`. Self-critique: skipped (enmienda desde una crítica independiente ya hecha). |
| 2026-11-30 | Lucas Manoukian (claude-opus-5-5) | Por el arreglo de `orden-por-columnas` `FR-059`: en `TD-02`, `leer()` deja de devolver `null` ante un error y lo propaga; `pedirPreferenciaOrden` lo convierte en `{ fallo: true }`, sin `partidosPorPagina`, así que la cantidad sigue valiendo 10 (`FR-046` no cambia). El caso `paginado/S-04a` de `tests/paginado.test.js` pasa a afirmar que `leer()` propaga el error. |

---

*This Implementation Plan is the contract a coding agent (human or AI) executes. Behavioural
questions belong in [PAGINADO_PARTIDOS_SPEC.md](./PAGINADO_PARTIDOS_SPEC.md).
Motivation and decision rationale belong in
[PAGINADO_PARTIDOS_CONCEPT.md](./PAGINADO_PARTIDOS_CONCEPT.md).*
