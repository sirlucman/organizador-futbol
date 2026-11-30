# Critique — PAGINADO_PARTIDOS_CONCEPT.md (per-doc)

> **Critic model:** claude-sonnet-5-5 (confirmado por el propio modelo que corre la sesión)
> **Author model:** claude-opus-5-5 (según el Change log, §18, y lo declarado en el pedido)
> **Date:** 2026-11-30
> **Inputs:** `docs/paginado-partidos/PAGINADO_PARTIDOS_CONCEPT.md`
> **Independencia (Step 7.0):** familias distintas (Sonnet critica a Opus), mismo proveedor. Se procede con la salvedad de que un crítico del mismo proveedor puede compartir sesgos residuales de entrenamiento con el autor.

## Verdict

**CHANGES REQUESTED** — hay 1 hallazgo bloqueante. La Spec no podría escribirse sin esconder la decisión que más pesa (D-04, dónde se guarda la cantidad), porque el Concept la presenta como "tomada" sin que el owner la haya respondido y sin declarar que cambia una interfaz que `orden-por-columnas` fijó y que un test del repo fija a su vez. El resto del documento es sólido: las citas de código se verificaron una por una y casi todas son exactas, la separación elegido-por-el-owner vs. deducido-por-el-autor está mayormente bien marcada, y las preguntas abiertas son las correctas. Los demás hallazgos (4 🟡, 4 🔵) no bloquean.

## Cómo se verificó

- **Citas de `index.html`:** se abrió cada una (`1333-1345`, `1547-1566`, `2307`, `2310-2321`, `2347`, `3012-3013`, `7544-7547`, `7581-7617`, `7619-7659`, `7703-7710`, `8224-8227`, `120`, `300`, `899`, `1286-1294`). Resultado: todas apuntan a lo que el documento dice, salvo dos corridas de una línea (hallazgo 1).
- **Specs y contratos:** `firestore-rules.md` (líneas 19-20, 237, 298-300), `ORDEN_POR_COLUMNAS_SPEC.md` (`TC-014` línea 199, `NFR-002` línea 441, línea 790), `tests/reglas.test.js:570-591`, `OCULTAR_PUNTAJES_CONCEPT.md` §9.3, `EDITAR_FECHA_PARTIDO_SPEC.md` (`FR-042`, `FR-050`), `NAVEGACION_PARTIDOS_CONCEPT.md`.
- **Design system:** `readme.md:66, 116, 182`, `Button.prompt.md`, `IconButton.prompt.md`. La búsqueda de "pagin / Anterior / Siguiente" en la carpeta confirma que no hay componente de paginado (la única coincidencia es "disculpas" en `readme.md:79`, ajena).
- **Código que el documento no cita:** `clearRenderedState` (`index.html:8476`), `normalizarPreferenciaOrden` (`index.html:2874`), `guardarPreferenciaOrden` (`index.html:2946`), `tests/orden.test.js:325-345`.
- **No se ejecutó nada** (ni tests ni la app): todo es lectura. Lo que sólo una corrida podría confirmar se marca con confianza Media.

## Findings

### Per-doc — Accuracy

#### 1. Dos citas de línea corridas en una línea y una cifra aritmética errónea

- **Dimension:** Accuracy
- **Where:** §4 (non-goal "Cambiar el orden"), §6.5, §2 Pain 2
- **What:** (a) §4 cita `index.html:7592` para el orden por fecha, pero el `sort` está en `7593` (`const sorted = [...matches].sort(...)`). (b) §6.5 cita `renderMatchList` como `7581-7617`, pero la función cierra en `7616`; `7617` es una línea en blanco y `7618` es el comentario de la función siguiente. (c) §2 dice que 500 partidos "con un partido por semana, son más de diez años": 500 / 52 ≈ 9,6 años, menos de diez.
- **Why it matters:** el Change log (§18) afirma que las citas se verificaron "una por una". Son errores chicos, pero un lector que abre `7592` cae en la llave de cierre del `if`. La cifra de Pain 2 es la única cuantificación del problema y está marcada `[INFERRED]`, pero igual es incorrecta.
- **Evidence:** `grep -n "const sorted" index.html` → `7593`. `function matchResultSummaryHtml` está en `7619` con su comentario en `7618`.
- **Confidence:** High (a, c); Medium (b, deducida de la posición de la función siguiente)
- **Severity:** 🔵 Suggestion
- **Suggested fix:** `7593`; `7581-7616`; "casi diez años".

#### 2. La cobertura de `tests/reglas.test.js` se describe más amplia de lo que es

- **Dimension:** Accuracy
- **Where:** §6.5, última viñeta de *Codebase evidence*
- **What:** dice que `orden/S-20` a `orden/S-20c` prueban "que ninguna cuenta lee ni escribe la preferencia de otra" y que, como "cubren el documento entero", cubren también un campo nuevo. Pero `S-20c` es "una cuenta sin claim `rol` no lee ni escribe **su propia** preferencia", y el bloque no termina en `591` sino en `S-20f` (`:628`). Además, esos casos sólo escriben el campo `value`; la afirmación "cubren un campo nuevo" es una inferencia (razonable: la regla no mira campos) presentada como hecho.
- **Why it matters:** `D-04` apoya "no hay que publicar reglas nuevas" en que la seguridad ya está probada. La conclusión probablemente es correcta (la regla `:298-300` no restringe campos, verificado), pero el respaldo citado no dice exactamente eso.
- **Evidence:** `tests/reglas.test.js:570-590` (S-20, S-20a, S-20b: cruzadas), `:591` (S-20c: propia, sin claim), `:628` (S-20f: propia, con claim).
- **Confidence:** High
- **Severity:** 🔵 Suggestion
- **Suggested fix:** citar `570-590` para lo de "otra cuenta" y marcar la extensión a un campo nuevo como `[INFERRED — la regla no restringe campos; ningún caso escribe un campo distinto de value]`. La Spec debería pedir un caso que sí lo escriba.

### Per-doc — Consistency

#### 3. El TL;DR presenta D-04 como resuelta, y §16 la deja a medio camino

- **Dimension:** Consistency
- **Where:** §1, §10 (`D-04`), §16 *Settled*
- **What:** el TL;DR dice "se guarda en el documento de preferencias… Así no hay que publicar reglas de Firestore nuevas (`D-04`)", sin marca alguna. §10 en cambio reconoce que "el owner no la confirmó de forma explícita" y §16 la saca de *Settled* pero la deja como "tomada". Tres lugares, tres grados de firmeza.
- **Why it matters:** quien lee sólo el TL;DR (el resumen que el owner revisa) cree que la decisión está confirmada. §17 dice que "la pregunta de dónde guardar quedó sin respuesta directa".
- **Evidence:** §1 vs. §10 `D-04` ("El owner no la confirmó de forma explícita") vs. §17 segunda ronda.
- **Confidence:** High
- **Severity:** 🟡 Should fix
- **Suggested fix:** agregar al TL;DR una cláusula como "(recomendada, pendiente de confirmación del owner)" y convertirla en una `OPEN-Q-08` con destino "owner, antes de la Spec", en vez de dejarla sólo como nota dentro de la tabla de decisiones.

#### 4. Partes de D-06 y D-07 figuran como "Settled" sin que el owner las haya fijado

- **Dimension:** Consistency (decisión del owner vs. deducción del autor)
- **Where:** §10 `D-06`, `D-07`; §16 *Settled (do not relitigate)*; §17
- **What:** §17 registra que el owner pidió volver a "la misma página" y "usá componentes del design system". Eso respalda el *núcleo* de D-06 y D-07. Pero:
  - `D-06` agrega "Recargar vuelve a la 1" con la razón "Elegido por el owner el 2026-11-30". El owner no habló de recargar (§17). Es una deducción del autor sobre un caso distinto (y con la preferencia de tamaño sí persistida, es una asimetría que merece ser elegida, no supuesta). No está marcada `[INFERRED]`.
  - `D-07` fija qué pieza del design system es cada control (tertiary para Anterior/Siguiente, `IconButton outline` para los números, `.filter-select` para el desplegable, texto atenuado). Esa asignación es del autor. Se justifica como "paso 2 del orden de resolución", pero esos son "candidatos" en §6.5. Sin embargo §16 la lista como no relitigable.
- **Why it matters:** la instrucción de esta crítica era distinguir lo elegido por el owner de lo deducido. Estas dos filas mezclan ambos, y el handoff le prohíbe a la Spec reabrirlas.
- **Evidence:** §17: "volver del detalle a la misma página" (primera ronda); no hay mención de recargar ni de componentes concretos.
- **Confidence:** High
- **Severity:** 🟡 Should fix
- **Suggested fix:** partir `D-06` en (a) volver conserva la página — *owner*, y (b) recargar vuelve a la 1 — `[INFERRED]`, a confirmar. En `D-07`, marcar la asignación control-por-control como `[INFERRED — elegida al redactar]` y dejar como "Settled" sólo "usar piezas del design system sin inventar estilos".

### Per-doc — Completeness

#### 5. Faltan en la Spec los casos de cambio de cuenta y de documento con un solo campo

- **Dimension:** Completeness
- **Where:** §5.2, §8.2, §11, §15; contra `index.html:8476-8495` y `2351`
- **What:** el Concept no menciona dos casos que el código real obliga a decidir:
  1. **Cambio de cuenta en la misma pestaña.** `clearRenderedState` resetea a mano el estado en memoria (`currentMatchId`, `puntajesOcultos`, etc.) "para que el dato de la sesión anterior no sobreviva al logout" (`007-permisos-por-usuario` `FR-003`/`FR-004`). La página actual (§8.2: "en memoria") y la cantidad leída tienen que entrar en ese reseteo: si no, el jugador B entra viendo la página 3 que tenía A, o, si B no tiene documento o la lectura falla, hereda el tamaño de A en vez del 10 por defecto.
  2. **Documento con un solo campo.** Hoy `leer()` devuelve `doc.data().value` y `normalizarPreferenciaOrden(undefined)` cae a Manual (verificado, `index.html:2874-2886`), así que un documento que sólo tenga el tamaño no rompe el orden. El inverso (documento viejo con sólo `value`) tiene que dar 10. Es el escenario "guardar una preferencia no borra la otra" de §16, pero falta la variante "la primera escritura del documento es la del tamaño".
- **Why it matters:** son escenarios que el handoff (§16) no pide a la Spec. El de la sesión es una fuga entre cuentas, justo lo que `007` defendió.
- **Evidence:** `index.html:8476-8483` (`clearRenderedState`); `index.html:2351`.
- **Confidence:** High (caso 1: el patrón es explícito en el código); Medium (que hoy se pueda llegar a ver la página de A: depende de cómo se implemente)
- **Severity:** 🟡 Should fix
- **Suggested fix:** agregar a §11 un riesgo "el estado de paginado sobrevive al logout", a §16 el escenario "cerrar sesión y entrar con otra cuenta vuelve a la página 1 y al tamaño de esa cuenta", y la variante de documento con un solo campo.

#### 6. Faltan otros listados de efectos sobre la página (editar fecha, tests existentes)

- **Dimension:** Completeness
- **Where:** §15 `OPEN-Q-02`, §11, §6.5 *Prior-art*
- **What:**
  1. `OPEN-Q-02` cubre crear, borrar y "otra cuenta cambia la cantidad de partidos", pero no **editar la fecha** de un partido, que reubica su tarjeta (`editar-fecha-partido` `FR-042`: "la lista… lo ubica según la fecha nueva") y por lo tanto puede dejarlo en otra página, o hacer que "Volver a partidos" (D-06) no muestre el partido que se acaba de tocar. Esa feature tampoco aparece en *Prior-art*. Tampoco se menciona que el orden entre fechas iguales es "el orden en que están guardados" (`FR-050`): hay que decir que ese desempate ya existe y es estable, porque es lo que impide que un partido caiga en dos páginas o en ninguna.
  2. Los tests existentes asumen que el listado muestra todos los partidos: `tests/layout.test.js:1245` cuenta `matchList.children.length`, `:4584`/`:4590` cuentan `.match-card`, y `:5180` hace clic en una tarjeta por fecha. Con 10 por página, cualquiera de esos escenarios con más de 10 partidos sembrados deja de ver la tarjeta. No sé cuántos partidos siembran los fixtures (no lo verifiqué), así que es un riesgo a medir, no una falla confirmada.
- **Why it matters:** el primero cambia lo que el usuario ve tras una acción común; el segundo es una regresión silenciosa en un repo que gobierna con `node tests/layout.test.js`.
- **Evidence:** `EDITAR_FECHA_PARTIDO_SPEC.md:339-343` y `:357-362`; `tests/layout.test.js:1245, 4584, 4590, 5180`.
- **Confidence:** High (1); Medium (2)
- **Severity:** 🟡 Should fix
- **Suggested fix:** sumar "editar la fecha" a `OPEN-Q-02`; citar `editar-fecha-partido` `FR-042`/`FR-050` en *Prior-art*; agregar al §11 un riesgo "tests existentes que cuentan o buscan tarjetas" con "medir cuántos partidos siembran los fixtures" como mitigación.

#### 7. D-04 no declara que cambia la interfaz de `window.preferenciaDeOrden`, que un test fija

- **Dimension:** Methodology-invariants / Completeness
- **Where:** §10 `D-04`, §11 (fila 1), §6.5 (`1547-1566`), §16
- **What:** el Concept ve el problema de fondo (`guardar` hace `set({ value })` y reemplaza todo el documento) pero lo trata como un detalle de escritura que "la Spec fija". Hay más detrás, y está en el repo:
  - `orden-por-columnas` `TD-02` dejó `window.preferenciaDeOrden` como **la única** pieza que sabe de la colección y de la cuenta; el resto sólo conoce `leer()` / `guardar(valor)` (comentario en `index.html:1547-1551`). `leer()` devuelve únicamente `.value`. Guardar un tamaño por esa vía exige cambiar el contrato de `leer` y de `guardar`, o agregar métodos nuevos, y los llamadores son `2320`, `2334`, `2947`.
  - `tests/orden.test.js:338` (`orden/TC-013`) falla si `preferenciasOrden` o `currentUser` aparecen **fuera** de ese bloque. Es decir: el código nuevo del tamaño de página *debe* vivir dentro de `window.preferenciaDeOrden` o ese test se rompe. Eso es un límite de diseño que a la Spec le conviene conocer, y el Concept no lo nombra.
  - `D-04` marca la reversibilidad como "Medium" (migrar valores y publicar reglas). Con lo anterior, también hay que tocar una interfaz con un test que la fija.
  - Riesgo de transición no mencionado: una pestaña abierta con el código anterior que guarde el orden sigue haciendo `set({ value })` sin merge y **borra el tamaño recién guardado** hasta que esa pestaña se recargue (GitHub Pages sirve el cambio sin forzar recarga).
- **Why it matters:** la regla del repo es que un documento nuevo que "modifica comportamiento ya descripto en un spec existente DEBE declararlo". §16 declara que "amplía lo que guarda `preferenciasOrden/{uid}`", pero no que modifica la interfaz `TD-02` ni que choca con `TC-013` si se hace en otro lado. Es la decisión más cara de revertir del documento y la única sin confirmación del owner.
- **Evidence:** `index.html:1547-1566`; `tests/orden.test.js:338-346`; §16 "Declaración de reemplazo".
- **Confidence:** High
- **Severity:** 🔴 Blocking
- **Suggested fix:** (1) ampliar `D-04` y §11 con: la interfaz `TD-02` cambia, el código nuevo vive dentro de `window.preferenciaDeOrden` por `orden/TC-013`, y la escritura con pestañas viejas abiertas es un riesgo aceptado o mitigado; (2) ampliar la declaración de §16 para que nombre `TD-02` de `orden-por-columnas` y `orden/TC-013`, no sólo `TC-014`/`NFR-002`; (3) pedirle al owner la confirmación explícita de `D-04` antes de la Spec (ver hallazgo 3). Alternativa a evaluar en §9: un campo nuevo exige tocar esa interfaz; un documento nuevo exige publicar reglas a mano. La comparación de §9.3 sólo pesa lo segundo.

### Per-doc — Clarity

#### 8. Las señales de éxito no se pueden observar y la caracterización de `ocultar-puntajes` es imprecisa

- **Dimension:** Clarity
- **Where:** §12; §6.5 *Prior-art* (`ocultar-puntajes`)
- **What:** (a) "Nadie scrollea más de una pantalla para llegar a un partido reciente" no tiene número ni forma de verse: con 10 tarjetas altas (resultado y goleadores) en 360 px, 10 partidos pueden exceder una pantalla. El Concept ya declara que la app no mide uso, pero podría fijar al menos un criterio verificable ("la primera página carga 10 tarjetas", "el tamaño elegido se ve igual tras recargar"). (b) §6.5 dice que `ocultar-puntajes` "descartó recordar un estado de pantalla por cuenta por simplicidad". Su §9.3 dice **Deferred** y sus motivos son otros: una lectura y una escritura más en Firestore, y el riesgo de olvidarse de que los puntajes están ocultos. Aquí el segundo motivo no aplica (así lo dice §9.2) y el primero se evita reutilizando el documento, que es una razón más a favor de `D-04` que el Concept no usa.
- **Confidence:** High
- **Severity:** 🔵 Suggestion
- **Suggested fix:** reescribir la primera señal en términos observables; corregir la cita a "difirió (§9.3) por una lectura/escritura extra y por el riesgo de olvido".

### Per-doc — Methodology-invariants

#### 9. Un punto de dirección que la Spec va a necesitar y que ningún OPEN-Q recoge: accesibilidad del cambio de página y foco

- **Dimension:** Completeness
- **Where:** §15 `OPEN-Q-07`, §3 Goals
- **What:** `OPEN-Q-07` cubre nombres accesibles y "cómo se anuncia la página actual", pero no qué pasa con el **foco y el scroll** al cambiar de página. Con `innerHTML` el listado se reemplaza entero; el foco queda en un botón del paginador que puede haber desaparecido o, si el paginador está sólo abajo (`OPEN-Q-06`), la vista queda al pie de la página nueva. En 360 px es lo primero que se nota. Tampoco se pregunta si el cambio de página debe anunciarse (región `aria-live`) para lector de pantalla, un caso distinto de "cómo se anuncia la página actual".
- **Confidence:** Medium (es una necesidad de diseño que deduzco; el Concept no la contradice)
- **Severity:** 🔵 Suggestion
- **Suggested fix:** ampliar `OPEN-Q-07` o agregar `OPEN-Q-08` sobre foco, posición del scroll y anuncio al cambiar de página y de tamaño.

## Lo que se revisó y está bien

- **Principios de `AGENTS.md`:** el Concept no los contradice. Persistencia en Firestore (§9.4 rechaza localStorage con la razón correcta), responsive 360 px (declarado en §11, `OPEN-Q-03` y §16, con el escenario de `layout.test.js` exigido), design system (D-07/D-08, con la excepción documentada de que no hay componente de paginado y el orden de resolución explícito), motor ajeno (§4). La obligación "nombrá qué idea de `Roadmap.md` se encara y retirala" se cumplió: el diff de `Roadmap.md` acota la entrada a Jugadores y apunta a esta feature.
- **Seguridad (`MD-31`):** §5.2 está presente, con las tres líneas, y el riesgo concreto (valor alterado en el propio documento, `D-04`/§11) está bien identificado. La regla `preferenciasOrden/{uid}` no restringe campos y sólo permite al dueño con rol `admin`/`jugador` (verificado en `firestore-rules.md:298-300`).
- **Honestidad de marcas:** `[INFERRED]` aparece donde corresponde en `D-08`, en `D-09` (sin partidos) y en el paginador "habitual"; no hay `[UNVERIFIED]` con motivo ilegítimo. Las citas de WCAG 4.1.2 y 2.5.5 son coherentes con el texto real de WCAG 2.1 (no se volvió a abrir w3.org en esta crítica: se aceptan por la verificación que declara el autor el 2026-11-30, con confianza Media).
- **§3 vs §4 vs §14:** disjuntos. Cada alternativa de §9 trae su motivo de rechazo. §5.1 "No aplica" es correcto (no cruza dos fronteras de sistema). Las citas del design system (`readme.md:66, 116, 182`, `Button.prompt.md`, `IconButton.prompt.md`) coinciden con lo que se dice de ellas.

## Summary

- Blocking: 1 (hallazgo 7)
- Should fix: 4 (hallazgos 3, 4, 5, 6)
- Suggestions: 4 (hallazgos 1, 2, 8, 9)
- Methodology-invariants violated: `MD-01`/declaración de reemplazo de `AGENTS.md` (hallazgo 7: no se declara el cambio de la interfaz `TD-02`), `MD-10` (hallazgo 4: deducciones sin `[INFERRED]`)

*Critic / author comparten proveedor (Anthropic) pero no familia: el cruce de modelos está parcialmente logrado; el hueco de independencia entre proveedores sigue abierto.*
