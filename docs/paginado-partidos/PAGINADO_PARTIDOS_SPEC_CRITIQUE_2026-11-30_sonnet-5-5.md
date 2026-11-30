# Critique — PAGINADO_PARTIDOS_SPEC.md (per-doc)

> **Critic model:** `claude-sonnet-5-5` (confirmado por el propio critic al correr la sesión)
> **Author model:** `claude-opus-5-5` (dato del pedido de crítica y del Change log §18 de la Spec, dos filas)
> **Model-independence gate (Step 7.0):** familias distintas (`sonnet` ≠ `opus`), mismo proveedor (Anthropic). Pasa con la salvedad de la rúbrica: independencia del nivel medio. Los sesgos de entrenamiento compartidos pueden quedar sin ver.
> **Date:** 2026-11-30
> **Inputs:** `docs/paginado-partidos/PAGINADO_PARTIDOS_SPEC.md` (documento criticado). Fuente leída para verificar las decisiones heredadas: `docs/paginado-partidos/PAGINADO_PARTIDOS_CONCEPT.md`. Además `AGENTS.md`, `index.html`, `tests/`, el design system y los specs vecinos citados (ver §"Qué se verificó").

## Verdict

**CHANGES REQUESTED.** Hay 2 hallazgos 🔴. El primero es una cita a otro spec (`007-permisos-por-usuario`, `FR-003`/`FR-004`) cuyo contenido no es el que la Spec dice (`MD-26`). El segundo es que el conjunto de requisitos de la vista angosta no se puede cumplir: con la geometría de `Button` del design system, la fila de `NFR-002` mide 344 px de contenido y a 360 px hay 328 disponibles (medido, hallazgo 5). El resto del documento está bien armado y es riguroso en lo que más suele fallar. Los ejemplos numéricos de páginas y rangos son todos correctos (los recalculé a mano). Las citas de `index.html` y de los tests coinciden con el código. Cada decisión `D-01` a `D-10` del Concept Note llegó a la Spec. Los 11 hallazgos 🟡 son de corrección barata, pero varios tocan la misma raíz: la geometría del paginador no está decidida y los números de `NFR-001` a `NFR-004` todavía no cierran entre sí. Mientras esa raíz siga abierta, el Plan no puede escribir los escenarios de `tests/layout.test.js` y verlos pasar.

*Critic y autor son de familias distintas del mismo proveedor: la independencia es la del nivel medio de la rúbrica, no la de un proveedor distinto.*

## Qué se verificó (y qué no)

**Verificado contra la fuente, sin hallazgo** (hecho: lo leí o lo medí en esta sesión):

- Todas las citas `index.html:LN` de la Spec: 2307, 2347, 7593, 2310-2321, 1552-1566, 7581-7616, 120, 7585-7591, 1553-1560, 2950-2956, 850-852, 899, 1561-1565, 2874-2886, 8276-8281, 2946-2948, 8476-8496. Todas apuntan a lo que la Spec dice que pinean. Dos rangos cortan antes de la llave de cierre (hallazgo 4, 🔵).
- `tests/orden.test.js:338-346` es `orden/TC-013`, tal como se describe. `firestore-rules.md:298-300` es la regla de `preferenciasOrden/{uid}`. En `orden-por-columnas`: `TC-014` (línea 199), `TC-015` (203), `NFR-002` (441), `FR-046` (416) y el "libre para el Plan" (790) coinciden. En `editar-fecha-partido`: `FR-042` (339) y `FR-050` (359). En `ocultar-puntajes`: `FR-018` (346).
- `A-01`: `index.html` no tiene `onSnapshot` ni `setInterval` (grep, 0 coincidencias en cada uno).
- La lista CWE de §4.5: la página del 2025 que cita la Spec existe y contiene las 25 categorías que la Spec nombra (25 de 25 presentes, `curl` + grep). La fecha "actualizada el 2026-01-29" no la pude confirmar con mi grep.
- **Ejemplos numéricos contra `FR-015`/`FR-016b`/`FR-016c`**, a mano:
  - `S-01` (`P`=5, `p`=1): conjunto {1,2,3,5}, falta el 4 (un hueco), se muestra → "1 2 3 4 5" ✓.
  - `S-02c` (`P`=25): p=1 "1 2 3 … 25" ✓; p=12 "1 … 11 12 13 … 25" ✓; p=25 "1 … 23 24 25" ✓; p=3 "1 2 3 4 … 25" ✓; p=4 conjunto {1,3,4,5,25}, falta el 2 → "1 2 3 4 5 … 25" ✓.
  - `S-02d` (`P`=5, `p`=3): los cinco ✓.
  - `NFR-003` (`P`=50, `p`=4): seis números y un "…" ✓. Es el caso más ancho solo si "…" es más angosto que un botón (hallazgo 2).
  - Rangos "Mostrando X–Y": 11–20 de 48 ✓; 1–25 de 48 ✓; `S-01b` N=11 → "11–11" ✓; `S-05c` N=41 → `P`=5, borrar el único de la 5 → N=40, `P`=4, se ve la 4 ✓; `S-07b` N=500, n=10 → "Página 50 de 50" ✓.
- Las 8 `OPEN-Q` del Concept están resueltas en la tabla de §3.3 y cada una apunta a FR que existen. Las 10 `D-*` están en §3.3 y se encuentran en FR/TC (ver el hallazgo 13 por la única propagación parcial).
- Todo escenario de §9 tiene bloque `Variants:` con las cuatro etiquetas cerradas. §11.5 trae `AC-50` a `AC-55`. No hace falta diagrama ER (no hay entidad nueva).

**No verificado** (inferencia o límite, dicho en claro):

- La maqueta interactiva que la Spec usa como fuente de la ubicación del paginador es un artefacto privado del owner. No pude abrirla (hallazgo 9).
- Mis mediciones de ancho son de un armado aislado en Chromium (Playwright) con los tokens del design system y la fuente Inter cargada (`document.fonts.check` dio verdadero), **no** de `index.html` corriendo. Los scripts quedaron en el scratchpad de la sesión, no en el repo. Son una cota fuerte, no sustituyen al escenario real de `tests/layout.test.js`.
- Los textos de WCAG (4.1.2, 2.5.5) que la Spec cita vía el Concept §6.5 no los volví a consultar en w3.org. El criterio 1.4.3 que uso en el hallazgo 3 es conocimiento general mío, no una cita verificada hoy.

## Findings

### Per-doc — Accuracy

### 1. La cita a `007-permisos-por-usuario` `FR-003`/`FR-004` no dice lo que la Spec le atribuye

- **Dimension:** Accuracy (`MD-26`, `MD-10`)
- **Where:** `PAGINADO_PARTIDOS_SPEC.md` §13 (línea 640); apoya a §3.3 `D-10` y a `FR-054`/`FR-055`
- **What:** §13 dice "`007-permisos-por-usuario` (`FR-003`/`FR-004`: nada de una cuenta sobrevive al cierre de sesión)", pero esos dos FR no hablan de cerrar sesión.
- **Why it matters:** presenta como requisito vigente de otro spec lo que en el Concept es una inferencia (`D-10` está marcada `[INFERRED]`). Un lector que siga la cita no encuentra nada. Además `FR-054`/`FR-055` pasan a verse más sólidos de lo que son. La cadena de derivación hacia atrás se rompe.
- **Evidence:** (hecho) `docs/007-permisos-por-usuario/spec.md:95` `FR-003` = "Una cuenta con perfil 'jugador' MUST NOT poder crear, editar, eliminar o inhabilitar jugadores"; `:96` `FR-004` = "MUST NOT poder ver el puntaje de ningún jugador". `data-model.md:47` y `research.md:42` usan `FR-004` también para puntajes. Un grep de "cerrar sesión", "cierre de sesión", "logout" y "sobreviv" en `spec.md` no da coincidencias. (hecho) La frase sale del comentario de código `index.html:8470-8473`, que cita "007-permisos-por-usuario, FR-004/FR-003" como motivo del borrado, no como requisito del spec. (hecho) El anclaje que sí existe es `ocultar-puntajes` `FR-018` (`OCULTAR_PUNTAJES_SPEC.md:346`: "When se cierra la sesión, el sistema volverá el estado a 'visible'"), que la Spec no cita.
- **Confidence:** High
- **Severity:** 🔴 Blocking (por la fila `MD-26` de la rúbrica: una referencia cruzada cuyo contenido no coincide es una afirmación interna no verificada presentada como verificada. El impacto normativo es bajo porque `D-10` sostiene los FR por sí sola, y el arreglo es de una línea).
- **Suggested fix:** en §13 reemplazar la cita por `ocultar-puntajes` `FR-018` como precedente, y nombrar el comentario `index.html:8470-8473` como origen del criterio. Dejar dicho en §3.3 que `D-10` es una decisión confirmada o inferida (según corresponda), no un requisito de `007`. Si el owner confirmó `D-10`, anotarlo.

### 2. El corte de 600 px: procedencia contradictoria, sin etiqueta de inferencia, y medido no entra

- **Dimension:** Accuracy (`MD-10`)
- **Where:** §3.3 (fila `OPEN-Q-03`), §17 (Deuda de verificación), `FR-017`, `NFR-003`, `S-07a`, `S-07c`, §6 Glosario ("Vista ancha")
- **What:** el 600 se presenta primero como derivado "de la medida de la fila ancha (`NFR-003`)" y después como "una estimación de anchos hecha sobre la maqueta", y ninguna de las dos frases lleva `[INFERRED]`. Medido, la fila ancha del caso más ancho no entra a 600.
- **Why it matters:** `FR-017`, `NFR-001`, `NFR-003` y cinco escenarios dependen de un número que nadie calculó. El Plan va a descubrir el problema en el primer test de `layout.test.js`, que es lo que §17 prevé, pero sería más barato resolverlo en la Spec.
- **Evidence:** (hecho, §3.3) "El valor de 600 lo eligió el autor a partir de la medida de la fila ancha (`NFR-003`)". (hecho, §17) "sale de una estimación de anchos hecha sobre la maqueta" y "ningún `[UNVERIFIED]`". (medido) Anterior 113 px + números 336 px (seis botones de 44 px + un "…" de 24 px + 6 separaciones de 8 px) + Siguiente 123 px + 2 separaciones de 8 px = **588 px**; a 600 px de ventana hay 600 − 2×16 (padding de `body`, `index.html:66`) = **568 px**. Sobran 20 px. Con la geometría de `Button` del design system (ver hallazgo 5) la fila entra recién desde **620 px** (619 no entra, 620 sí). (inferencia) Con 4 px de separación entre números entraría a 600 por 4 px; la Spec no fija esa separación ni el ancho del "…", y de ellos depende que `p`=4 sea "el caso más ancho".
- **Confidence:** High en la medición; Medium en el valor mínimo exacto (depende de la separación y del ancho del "…" que la Spec no fija)
- **Severity:** 🟡 Should fix
- **Suggested fix:** marcar el 600 como `[INFERRED]` o reemplazarlo por un valor medido (≥620 con la geometría del design system y 8 px de separación). Fijar en la Spec la separación (`--space-sm`) y el ancho del "…". Propagar el nuevo corte a `FR-017`, §2, §6, `NFR-001` (599/600), `S-07a`, `S-07c`, `S-07d` y la fila de §15.

### 3. El texto "Mostrando X–Y de N partidos" en `--muted` sobre el fondo da 4,41:1

- **Dimension:** Accuracy
- **Where:** `FR-010`, `FR-011b`, §4.3 (`TC-020`)
- **What:** `FR-011b` pide el texto en `--muted` y `FR-010` lo pone directo sobre el fondo de la página. Esa combinación da 4,41:1, por debajo de 4,5:1.
- **Why it matters:** es el texto que dice dónde está la cuenta dentro del listado. La Spec trata accesibilidad solo con 4.1.2 y 2.5.5 y no tiene ningún requisito de contraste, así que nada lo detectaría.
- **Evidence:** (calculado) `--muted` `#6b7280` (`index.html:21`) sobre `--paper` `#f1f5f9` (`index.html:17`) = 4,41:1; sobre blanco (`--chalk`) = 4,83:1. (hecho) el propio repo ya trató ese valor como insuficiente: `index.html:130-132` dice "el texto gris daba 4.41:1, por debajo del mínimo para su tamaño". (inferencia, conocimiento general mío) WCAG 1.4.3 AA pide 4,5:1 para texto normal; el texto del paginador sería de unos 14 px sin negrita.
- **Confidence:** High en el cálculo; Medium en la aplicabilidad (depende del tamaño de fuente, que la Spec no fija)
- **Severity:** 🟡 Should fix
- **Suggested fix:** agregar un requisito de contraste (≥4,5:1 para el texto del paginador sobre su fondo) y elegir el token de texto secundario que lo cumpla sobre `--paper`, verificándolo antes de nombrarlo. Fijar también el tamaño de fuente del texto, que hoy no está.

### 4. Dos rangos de línea cortan antes de la llave de cierre

- **Dimension:** Accuracy
- **Where:** §3.2 y §4.4 (`index.html:2950-2956`), §17 (`index.html:8476-8496`)
- **What:** `aplicarOrden` termina en la línea 2957 y `clearRenderedState` en la 8500; los rangos citados dejan afuera las últimas líneas.
- **Why it matters:** casi nada. Para `clearRenderedState` las líneas omitidas (8497-8500) reponen el panel Partidos activo, que es justo lo que `FR-054` toca.
- **Evidence:** (hecho) `index.html:2957` es `}` de `aplicarOrden`; `:8497-8500` son las últimas instrucciones de `clearRenderedState`.
- **Confidence:** High
- **Severity:** 🔵 Suggestion
- **Suggested fix:** citar `2950-2957` y `8476-8500`.

### Per-doc — Consistency

### 5. `NFR-002` es imposible con la forma de `Button` que piden `FR-012b` y `TC-031`

- **Dimension:** Consistency
- **Where:** `NFR-002`, `FR-012b`, `FR-017`, `TC-031`, `S-07`/`S-07b`, riesgo de §15 ("La fila no entra a 360 px")
- **What:** `FR-012b` pide que Anterior y Siguiente tengan la forma del `Button` `tertiary`, `TC-031` dice que no hay excepciones al design system y `NFR-002` exige que Anterior, "Página 50 de 50" y Siguiente quepan en una fila a 360 px. Con la geometría fija del design system no caben.
- **Why it matters:** el requisito de vista angosta, que es el eje de la feature (piso de 360 px, `AGENTS.md`), no se puede cumplir tal como está escrito. No es un número que se afine: sobran píxeles incluso con separación cero. El escenario `S-07b` del Plan fallaría siempre.
- **Evidence:** (hecho) `Button.jsx` padding `var(--space-md) var(--space-xl)` (12/24), `font: var(--type-button-md)` = `600 16px/24px` (`tokens/typography.css:54`), alto mínimo `--touch-target-min` = 48 (`tokens/spacing.css:26`); `Button.prompt.md:10`: "Geometry is fixed … Never square a CTA off". (medido) Anterior 113 px, Siguiente 123 px, "Página 50 de 50" (14 px/400) 108 px = **344 px de contenido**; a 360 px hay 360 − 32 = **328 px**. Con 8 px de separación entre los tres: 360 > 328, sobran 32 px. La fila entra desde **392 px** (391 no), así que falla entre 360 y 391 px. (medido, alternativa) con botones compactos (14 px, padding 12/16, alto 44) la misma fila mide justo 328 a 360 px y entra a 375 px, pero eso es una excepción a la geometría del design system que `AGENTS.md` pide documentar en la Spec y que `TC-031` niega.
- **Confidence:** High (medición con Inter 600 16 px, tokens del design system; el resultado no depende de la separación)
- **Severity:** 🔴 Blocking
- **Suggested fix:** el owner elige y la Spec lo escribe, antes del Plan: (a) declarar la excepción (botones compactos de tamaño fijo) en §4.4 y quitar la frase "ninguna excepción" de `TC-031`; (b) permitir dos renglones en la vista angosta (el texto "Página p de P" arriba y los botones abajo) y relajar `NFR-002` a "sin scroll horizontal"; (c) mostrar Anterior/Siguiente solo con la flecha en la vista angosta (hay que ajustar `FR-012`, `FR-062` ya da el nombre accesible). Cualquiera de las tres cambia `NFR-002`, `FR-012b` y `S-07b`.

### 6. El tamaño táctil de `NFR-004` (44 px) no es de ningún componente del design system, y el `.filter-select` mide 36 px

- **Dimension:** Consistency
- **Where:** `NFR-004`, `FR-016`, `FR-018b`, `TC-031`
- **What:** `NFR-004` exige 44 × 44 px para los números y 44 px de alto para el desplegable. `FR-016` pide la forma de `IconButton` y `FR-018b` la de `.filter-select`, y ninguno de los dos mide 44.
- **Why it matters:** `TC-031` afirma que "ninguna excepción al design system queda declarada". `AGENTS.md` dice que, si ningún token ni componente alcanza, la excepción se documenta en la Spec. Hoy hay dos excepciones silenciosas y el Plan tiene que decidir entre 40, 44 y 48.
- **Evidence:** (hecho) `IconButton.prompt.md:10`: "Default 40px; use `size={48}` when it stands alone as a touch target"; `--touch-target-min: 48px`. (hecho) el 44 sale de `.panel-icono` (`index.html:899`), y el comentario `index.html:895-898` dice que esa clase **se aparta** del handoff del design system. (medido) `.filter-select` (`index.html:120`: padding 9 px + 9 px, texto 13,5 px, borde 1 px) mide **36 px** de alto, no 44. (inferencia) con `IconButton size={48}` el número de 44 pasa a 48, y la fila ancha crece 24 px más, lo que agrava el hallazgo 2.
- **Confidence:** High
- **Severity:** 🟡 Should fix
- **Suggested fix:** decidir 48 (design system, ajustando `NFR-004` y los anchos de `NFR-003`) o 44 (excepción documentada con el precedente de `.panel-icono`). Escribir que el desplegable del paginador lleva un alto propio sobre `.filter-select` (36 → ≥44) y declararlo como excepción o como combinación de tokens. Corregir `TC-031` para que no afirme "ninguna excepción" si queda alguna.

### 7. `NFR-001` mide solo 7 anchos y no justifica los breakpoints de CSS que omite

- **Dimension:** Consistency (contra `AGENTS.md` → Responsive por diseño)
- **Where:** `NFR-001`, `S-07d`
- **What:** `AGENTS.md` exige medir "cada breakpoint de CSS medido de los dos lados" y la franja de tablet. La Spec cubre 360, 599/600, 768 y 1099/1100/1200, y no dice por qué deja afuera los otros cortes de la página.
- **Why it matters:** la página tiene más cortes que el 1100. Si alguno cambia el ancho útil de la columna donde vive el paginador, el test los pasaría por alto. Es el tipo de hueco que `AGENTS.md` quiere evitar.
- **Evidence:** (hecho) `@media` en `index.html`: `max-width: 480px` (líneas 369, 409, 1161), `max-width: 390px` (762), `min-width: 760px` (231), `max-width: 900px` (997, 1077), `max-width: 1099px`/`min-width: 1100px` (393, 626, 829, 850, 868, 873, 942, 1083). (hecho) `.wrap{ max-width: 760px }` (`index.html:69`): el ancho útil deja de crecer a los 760 px. (hecho) `orden-por-columnas` `NFR-005` sí midió 759 y 760. (inferencia) la Spec no dice cuáles de esos cortes afectan al paginador.
- **Confidence:** Medium
- **Severity:** 🟡 Should fix
- **Suggested fix:** agregar 479/480, 759/760 y 899/900 a la lista de `NFR-001`, o escribir en la Spec por qué cada corte no afecta al paginador (el paginador vive en un contenedor que no cambia en ese corte). Como el 390 es un `max-width` que cae entre 360 y 392, conviene medir también 390.

### 8. La primera opción de `OPEN-Q-01` ya está excluida por `FR-044`

- **Dimension:** Consistency
- **Where:** §16 `OPEN-Q-01`, `FR-044`, `S-10a`, §17
- **What:** `OPEN-Q-01` ofrece "una clave más del paquete JSON de `value`" como opción abierta, pero `FR-044` y `S-10a` solo se pueden cumplir con ella si se lee antes de escribir.
- **Why it matters:** deja abierto algo cuya mitad ya está decidida, y el Plan puede perder tiempo reabriéndolo. También esconde dos consecuencias que el Plan debe saber.
- **Evidence:** (hecho) `guardarPreferenciaOrden` manda el JSON completo de `{modo, ordenManual}` (`index.html:2946-2948`) y `guardar` hace `.set({ value: valor })`, que reemplaza el documento entero (`:1564`); `leer()` devuelve solo `doc.data().value` (`:1558`). (inferencia) si la cantidad viaja dentro de `value`, una pestaña B que guarda el orden reenvía su cantidad vieja y pisa la que A guardó después; `FR-044` pide lo contrario. Con un campo propio hay que cambiar `guardar` a una escritura con merge y ampliar `leer()` dentro del bloque (`TC-011` lo permite).
- **Confidence:** Medium (no evalué una variante con lectura previa y transacción)
- **Severity:** 🔵 Suggestion
- **Suggested fix:** anotar en `OPEN-Q-01` que la opción "dentro de `value`" exige lectura previa para cumplir `FR-044`, y que la otra exige `guardar` con merge y ampliar `leer()`.

### Per-doc — Completeness

### 9. No se fija el orden ni la disposición de los tres bloques del paginador; la única fuente es una maqueta privada

- **Dimension:** Completeness (y Reverse-derivability)
- **Where:** §7.2 `FR-010` a `FR-019`; §3.3 fila `OPEN-Q-06`; §18 fila 1
- **What:** las FR dicen qué elementos hay y dónde van Anterior y Siguiente, pero no dicen cómo se apilan ni se alinean los tres bloques (texto, fila de navegación, selector) en cada vista.
- **Why it matters:** `FR-010` y `NFR-001` a `NFR-003` hablan de "una sola fila" sin que la Spec diga qué comparte fila con qué. El Plan y el test de layout no pueden afirmar una disposición que nadie escribió. Un lector futuro no puede reconstruirla.
- **Evidence:** (hecho, §3.3) `OPEN-Q-06`: "Todo debajo del listado, sobre el fondo de la página, sin tarjeta (elegido sobre una maqueta)". (hecho, §18) la maqueta es "un artefacto privado del owner". (hecho, §17 del Concept) la referencia "es una imagen que no se versiona". (inferencia) no hay ninguna FR de orden vertical (texto arriba o abajo de la fila), de alineación (izquierda, centro), ni de qué pasa con el rótulo "Resultados por página" y su desplegable a 360 px, donde `FR-018` dice "a su derecha" sin permitir que bajen.
- **Confidence:** High
- **Severity:** 🟡 Should fix
- **Suggested fix:** agregar una FR (o una frase en `FR-010`) con el orden vertical y la alineación en la vista ancha y en la angosta, y decir si el rótulo y el desplegable pueden bajar de renglón en la angosta. Es texto: no hace falta diagrama.

### 10. `OPEN-Q-02` y `S-09` debilitan lo que el Concept pidió para las reglas, y chocan con `AC-50`

- **Dimension:** Completeness
- **Where:** §16 `OPEN-Q-02`, `S-09`, `AC-16`, `AC-30`, §11.5 `AC-50`
- **What:** el Concept §16 pide "un caso de `tests/reglas.test.js` que escriba el campo nuevo". La Spec lo vuelve a preguntar ("¿alcanza con los `orden/S-20*` existentes?"), aunque `S-09` es un escenario obligatorio con su propio ID.
- **Why it matters:** `AC-50` exige un test por escenario con el ID `S-09` en un literal. Los casos existentes se llaman `orden/S-20…`, así que no pueden cumplir `S-09`. La única duda real es si el caso nuevo escribe un campo propio o `value`.
- **Evidence:** (hecho, Concept §16) "En las reglas, un caso de `tests/reglas.test.js` que escriba el campo nuevo". (hecho, Concept §6.5) los casos `orden/S-20`… escriben solo `value` y que protejan un campo nuevo es `[INFERRED]`. (hecho, `tests/reglas.test.js:573`) `prueba('"orden/S-20" una cuenta jugador que escribe la preferencia del admin…`. (hecho, Spec `OPEN-Q-02`) "Si viaja dentro de `value`, los casos existentes ya la cubren".
- **Confidence:** High
- **Severity:** 🟡 Should fix
- **Suggested fix:** cerrar `OPEN-Q-02` en la Spec: `S-09` y `S-09a`/`S-09b` requieren un caso nuevo en `reglas.test.js` con el ID del paginado, que escriba la cantidad tal como la guarde el Plan. Dejar al Plan solo el "cómo".

### 11. `S-06` no distingue "leyó la cantidad de B" de "usó el valor por defecto"

- **Dimension:** Completeness
- **Where:** `S-06`, `FR-055`
- **What:** la cuenta B guardó 10, que también es el valor por defecto, así que el escenario pasa aunque el sistema nunca lea el valor de B.
- **Why it matters:** `FR-055` dice que la cuenta siguiente "use la suya". Esa mitad de la obligación no está probada: solo está probado que no se hereda la de A.
- **Evidence:** (hecho, `S-06`) "cierra sesión y entra una cuenta B que guardó 10 … Then B ve la página 1 con 10 por página". (hecho, `FR-003`) el valor por defecto es 10.
- **Confidence:** High
- **Severity:** 🟡 Should fix
- **Suggested fix:** que B haya guardado un valor distinto del defecto y de A (por ejemplo 50) en el escenario principal, o agregar una variante con ese valor.

### 12. Cuatro FR de apariencia no tienen ninguna aserción, y las notaciones de rango ocultan FR con sufijo

- **Dimension:** Completeness (cobertura FR → verificación)
- **Where:** `FR-011b`, `FR-012b`, `FR-016`, `FR-018b`; `FR-071`; "covers" de `S-01`; `AC-01`; §5.2
- **What:** ninguna aserción de escenario ni AC verifica el texto tabular y atenuado, la forma `tertiary`, la forma `outline` circular ni la forma `.filter-select`. Además `AC-01` dice "covers `FR-001` a `FR-053`" y `S-01` dice "`FR-010` a `FR-016`", y un rango escrito así no incluye los FR con sufijo (`FR-016a`/`b`/`c`) para una búsqueda mecánica.
- **Why it matters:** §11.5 dice que cada FR partido se verifica "con su propia aserción", pero la Spec no dice cuál. `FR-071` (mismo paginador para `admin` y `jugador`) tampoco figura en ningún `covers` de AC, aunque `S-01f` lo ejerce. Las historias `US-01` a `US-04` no cubren `FR-054`/`FR-055`, `FR-060` a `FR-064` ni `FR-070`/`FR-071`.
- **Evidence:** (hecho) `S-01` "covers FR-001, FR-002, FR-003, FR-010 a FR-016, FR-018, FR-021, FR-041, FR-050". (hecho) `AC-23` verifica solo `--pitch` (`FR-021`/`TC-031`). (hecho) `AC-04` cubre `FR-070`, `FR-043`, `FR-044`, no `FR-071`. (inferencia) las apariencias `FR-011b`, `FR-012b`, `FR-016`, `FR-018b` caen en "revisión contra el design system" de `AC-23`, que es una revisión, no una prueba.
- **Confidence:** Medium
- **Severity:** 🟡 Should fix
- **Suggested fix:** nombrar en `AC-23` (o en un `AC` nuevo) qué se mide para cada una de las cuatro (por ejemplo el estilo computado), agregar `FR-071` a `AC-01` o `AC-04`, y escribir los rangos sin ambigüedad (`FR-016, FR-016a, FR-016b, FR-016c`). Opcional: sumar a las `US` los FR huérfanos.

### 13. `D-07` pide "números en dígitos tabulares" y la Spec lo aplica solo a un texto

- **Dimension:** Completeness (decisión heredada, propagación parcial)
- **Where:** §3.3 `D-07`; `FR-011b`, `FR-017`, `FR-016`
- **What:** `D-07` del Concept fija "Números en dígitos tabulares". `FR-011b` los exige en "Mostrando X–Y de N", pero no en los botones de número ni en "Página p de P".
- **Why it matters:** en "Página p de P" el ancho cambia con el valor ("Página 9 de 50" frente a "Página 10 de 50"). Con dígitos tabulares la fila no salta y el peor caso de `NFR-002` es más estable.
- **Evidence:** (hecho, Concept `D-07`) "Números en dígitos tabulares". (hecho, Concept §6.5) `readme.md:116`: tabulares "donde se comparan". (hecho, Spec `FR-011b`) solo el texto de `FR-011`.
- **Confidence:** Medium
- **Severity:** 🟡 Should fix
- **Suggested fix:** extender `FR-011b` a "Página p de P" y a los botones de número, o escribir en §3.3 que `D-07` se aplica solo al texto de `FR-011` y por qué.

### 14. Casos que faltan o que deberían quedar anotados

- **Dimension:** Completeness
- **Where:** `FR-011`, §9, §15
- **What:** tres casos sin cubrir. (a) El texto fijo de `FR-011` con `N`=1 da "Mostrando 1–1 de 1 partidos". (b) No hay variante para cruzar el corte de 600 px con la cuenta ya en una página (girar el teléfono). (c) §15 anota el riesgo de que, tras cambiar la fecha, el partido no esté en la página, pero no el análogo de crear: el partido nuevo, casi siempre el más reciente, cae en la página 1 mientras la cuenta vuelve a la página 3.
- **Why it matters:** (a) es una frase visible mal escrita que la Spec dicta literalmente. (b) es un caso realista en el celular que depende de cómo se implemente la vista angosta. (c) es una consecuencia de `FR-052` que el owner aceptó para fechas y conviene dejar escrita también para altas.
- **Evidence:** (hecho) `FR-011` fija el texto; `S-01b` cubre "11–11" pero no `N`=1. (hecho) `S-05b` cubre crear y volver, pero no menciona el riesgo. (inferencia) `FR-017` dice "While … en la vista angosta", sin decir si cambia en vivo al girar.
- **Confidence:** Medium
- **Severity:** 🔵 Suggestion
- **Suggested fix:** (a) agregar una variante `[boundary]` con `N`=1 y decidir el singular; (b) una variante `[boundary]` de girar de 390 a 844 px sin perder la página; (c) una fila en §15.

### Per-doc — Clarity

### 15. `FR-012`, `FR-018` y `FR-055` son compuestos

- **Dimension:** Clarity (y Methodology-invariants: EARS, una obligación por línea)
- **Where:** `FR-012`, `FR-018`, `FR-055`
- **What:** cada uno junta dos o más obligaciones en una sola línea, y el autor ya partió otros compuestos del mismo tipo en su autocrítica (§18, fila 2).
- **Why it matters:** `FR-012` fija dos botones y dos posiciones; `FR-018` fija un rótulo, un desplegable, su posición relativa y el valor mostrado; `FR-055` fija el descarte y tres casos de qué usa la cuenta siguiente. Cada pieza merece su propia aserción, que es lo que §11.5 pide.
- **Evidence:** (hecho) `FR-012`: "mostrar un botón 'Anterior' a la izquierda y un botón 'Siguiente' a la derecha". `FR-018`: "el rótulo 'Resultados por página' y, a su derecha, el desplegable de cantidades con la cantidad actual elegida". `FR-055`: "descartar la cantidad leída, de modo que la cuenta siguiente use la suya o, si no tiene o su lectura falla, 10".
- **Confidence:** High
- **Severity:** 🟡 Should fix (la rúbrica trata la violación de una obligación por línea casi siempre como 🔴; lo bajo porque cada compuesto tiene un solo disparador y un solo estado, y no hay ambigüedad que genere un test equivocado)
- **Suggested fix:** partir `FR-012` en Anterior y Siguiente, `FR-018` en rótulo y desplegable (y la posición y el valor mostrado en líneas propias), `FR-055` en descarte y en "la cuenta siguiente usa la suya o 10".

### 16. Detalles de estilo y de escenarios

- **Dimension:** Clarity
- **Where:** `FR-019`, `FR-021`, `FR-064`, §3.2; `S-04`; §9.2/§9.3
- **What:** (a) "shall no" en lugar del "shall not" de EARS. (b) `S-04` tiene dos caminos en un `When` ("recarga la página, o entra desde otro dispositivo"). (c) `S-10` (borde) aparece antes que `S-09` (falla) en el documento.
- **Why it matters:** (a) y (c) son de lectura. (b) va contra GWT (una ruta por escenario), aunque el resultado es el mismo.
- **Evidence:** (hecho) "`FR-019` … y no shall mostrar", "`FR-021` El paginador shall no usar", "`FR-064` El sistema shall no exponer".
- **Confidence:** High
- **Severity:** 🔵 Suggestion
- **Suggested fix:** "shall not"; partir `S-04` en una variante para el segundo camino; reordenar §9.2/§9.3 o numerar en orden de aparición.

### 17. `AC-16` no se puede cumplir con la redacción actual

- **Dimension:** Clarity
- **Where:** §11.3 `AC-16`
- **What:** pide "un test que recorre el código buscando localStorage, sessionStorage, IndexedDB y colecciones nuevas", y el código ya nombra `localStorage` en comentarios.
- **Why it matters:** un grep sobre todo `index.html` da dos coincidencias que ya existen, así que el test fallaría el día uno, o se escribe con una lista de excepciones frágil.
- **Evidence:** (hecho) `grep` de `localStorage|sessionStorage|indexedDB` en `index.html`: líneas 1580 y 2300, ambas en comentarios.
- **Confidence:** High
- **Severity:** 🔵 Suggestion
- **Suggested fix:** acotarlo al código nuevo (el diff de la rama) o a las líneas que no son comentarios, y decir cuál.

### Per-doc — Methodology-invariants

### 18. El binding de IDs de test no lleva el prefijo de feature, y los IDs de esta Spec ya existen en tests de otras features

- **Dimension:** Methodology-invariants (`MD-17`, `MD-22`)
- **Where:** §11.5 (párrafo "Convención de binding"), `AC-50`, `AC-52`
- **What:** la Spec pide el ID "en forma canónica con guion" (`S-09`), sin prefijo, pero el repo ya usa `feature/ID` y los IDs de esta Spec (`S-01` a `S-10`, `TC-0xx`) existen en otras features.
- **Why it matters:** el gate mecánico del Plan (`T-N.D8`, regex `S-[0-9]+[a-z]*`) pasa por falso positivo si cualquier test de otra feature ya contiene `S-09`, por ejemplo. Es justo el fallo que el binding por string literal quiere evitar.
- **Evidence:** (hecho) `tests/puestos.test.js:447`: `prueba('puestos/S-09: de arriba abajo…'`. `tests/layout.test.js:1654`: `spec: ['puestos/S-09', 'puestos/S-10', 'puestos/NFR-003']`. `tests/reglas.test.js:573`: `"orden/S-20"`. `tests/orden.test.js:338`: `orden/TC-013`. (hecho) la propia Spec cita `orden/TC-013` y `orden/S-20*` con ese prefijo.
- **Confidence:** High
- **Severity:** 🟡 Should fix
- **Suggested fix:** en §11.5, fijar el prefijo `paginado/` (`paginado/S-09`, `paginado/NFR-002`…) como el resto del repo, y pedir que el gate del Plan busque con ese prefijo.

### 19. La Spec no nombra la idea de `Roadmap.md` que encara

- **Dimension:** Methodology-invariants (`AGENTS.md` → Obligaciones al especificar)
- **Where:** §1 / §3
- **What:** `AGENTS.md` pide que Concept Note y Spec nombren la idea de `Roadmap.md` que encaran. El Concept lo hace y la Spec no menciona `Roadmap.md`.
- **Why it matters:** poco: `Roadmap.md` ya se acotó a Jugadores en el commit `b3794c6` (hecho: `git show --stat` lista `Roadmap.md | 2 +-`). Es solo la trazabilidad pedida.
- **Evidence:** (hecho) grep de "roadmap" en la Spec: 0 coincidencias. (hecho) `Roadmap.md:89`: "Paginado en el listado de jugadores…".
- **Confidence:** High
- **Severity:** 🔵 Suggestion
- **Suggested fix:** una línea en §1 o §3: la idea de `Roadmap.md:89` que se encara y que lo diferido (Jugadores) sigue allí.

### 20. Accesibilidad: sin punto de referencia de navegación, y el foco al listado cuesta tabs al `admin`

- **Dimension:** Methodology-invariants (`AGENTS.md`/WCAG, solo sugerencia)
- **Where:** §7.6, `FR-034`
- **What:** (a) la Spec nombra cada control pero no pide que el paginador sea un bloque de navegación con nombre ("Paginación"), lo habitual para que un lector de pantalla lo encuentre. (b) `FR-034` manda el foco al listado, y el paginador está debajo de él.
- **Why it matters:** (b) tras tocar "Siguiente" con el teclado, volver al paginador obliga a pasar por los controles del listado. Hoy las tarjetas son `div` con `onclick` y no se alcanzan con Tab (`index.html:7600`); el `admin` sí tiene un botón de borrar por tarjeta (`:7608`), hasta 100 por página.
- **Evidence:** (hecho) `index.html:7600` `<div class="match-card" onclick=…>`; `:7608` botón "Eliminar partido" solo si `isAdmin()`. (inferencia) el costo real depende de cómo se implemente el foco; `OPEN-Q-08` lo resolvió el owner.
- **Confidence:** Low a Medium
- **Severity:** 🔵 Suggestion
- **Suggested fix:** (a) agregar una FR de nombre accesible para el contenedor. (b) dejarlo anotado como riesgo aceptado, o mover el foco al texto "Mostrando…" en lugar del listado si el owner lo prefiere.

## Summary

- Blocking: 2 (hallazgos 1 y 5)
- Should fix: 11 (hallazgos 2, 3, 6, 7, 9, 10, 11, 12, 13, 15, 18)
- Suggestions: 7 (hallazgos 4, 8, 14, 16, 17, 19, 20)
- Methodology-invariants violated: `MD-26` (hallazgo 1); `MD-10` (1, 2); `MD-03` (15); `MD-17`/`MD-22` (18). Además dos reglas de `AGENTS.md`: Responsive por diseño (5, 7) y Design system como fuente de verdad (5, 6).
