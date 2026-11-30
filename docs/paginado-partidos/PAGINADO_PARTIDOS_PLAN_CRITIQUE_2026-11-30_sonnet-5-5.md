# Critique — PAGINADO_PARTIDOS_IMPLEMENTATION_PLAN.md (per-doc)

> **Critic model:** claude-sonnet-5-5 (confirmado con el identificador de la sesión que corre esta crítica)
> **Author model:** claude-opus-5-5 (dato del owner; coincide con el Change log del Plan, §17)
> **Independence:** familias distintas, mismo proveedor (Opus autor, Sonnet crítico): nivel intermedio de la rúbrica. Comparten datos de entrenamiento, así que pueden compartir sesgos residuales.
> **Date:** 2026-11-30
> **Inputs:** `docs/paginado-partidos/PAGINADO_PARTIDOS_IMPLEMENTATION_PLAN.md` (681 líneas, sin commitear), leído entero. Fuente: `PAGINADO_PARTIDOS_SPEC.md` (799 líneas), leída entera. Código leído: `index.html`, `tests/fixtures-app.js`, `tests/layout.test.js` (cabecera, `abrirOtraPagina` y el runner), `tests/harness.js`, `tests/orden.test.js`, `tests/reglas.test.js`, el contrato de reglas y el design system.
> **Mode:** per-doc sobre el Plan. La Spec se usó como fuente de cobertura, no se critica.

## Verdict

**COMMENT.** Cero hallazgos 🔴, siete 🟡 y seis 🔵. Lo estructural está bien: cobertura completa (27 de 27 `AC-*`, todos los escenarios y variantes en §12.1, los ocho NFR con `OBS-*`), las citas de código coinciden con el código, los dos diagramas renderizan y se leen, y los gates de la rama 1 pasan. Lo que falta es operativo. Varias verificaciones de §12.9 no pueden fallar en la máquina del owner o no las corre ninguna tarea. Los ganchos de test que el Plan agrega al doble de Firestore no alcanzan para los escenarios que los piden (`S-04a`, `S-04`, `S-04c`). Hay pasos que sólo hace una persona dentro del checklist "agent-runnable". Un agente que ejecute el Plan tal cual tendría que preguntar o improvisar en esos puntos. Ninguno cambia el diseño.

*Caveat de independencia:* el crítico y el autor son de familias distintas del mismo proveedor, no de proveedores distintos.

## Cómo se verificó (evidencia, no memoria)

**Gates de la rama 1** (`T-1.D*`), corridos en `docs/paginado-partidos` sobre el árbol de trabajo (Plan sin commitear, Spec y Concept con cambios sin commitear). Salida vacía salvo donde se indica:

| Gate | Resultado |
|---|---|
| `T-1.D5` | vacío |
| `T-1.D8b` | vacío |
| `T-1.D10` | vacío |
| `T-1.D10b` | vacío |
| `T-1.D15` | 5 filas `IMP-*` (el gate pide ≥ 1) |
| `T-1.D16` | vacío |
| `T-1.D17` (a y b) | vacío |
| `T-1.D18` | vacío |
| `T-1.D18b` | vacío en los tres documentos |
| `T-1.D19` | vacío para `FR`, `NFR`, `TC`, `AC`, `S` y `D` |

Los demás gates, `T-1.D1`–`D4`, `D6`, `D7`, `D9`, `D11`–`D14` y `D20`, no producen salida mecánica o dependen de un commit que todavía no existe. `T-1.D11`: `main..HEAD` trae dos commits y ninguno pasa de 72 caracteres. `T-2.D*` no se puede correr: la rama de código no existe.

**Cobertura recalculada con `comm`:** los 27 `AC-*` definidos en la Spec están en §16. Los escenarios más las variantes de la Spec y las filas de §12.1 coinciden sin diferencias. Los ocho NFR de la Spec §8 aparecen en §11. Catorce `FR-*` no se nombran uno por uno (`FR-010b`, `012`, `012a`, `013`, `014`, `018`, `018a`, `019`, `031`, `032`, `061`–`064`), pero todos caen dentro de rangos que el Plan cita (`FR-010 a FR-021`, `FR-030 a FR-036`, `FR-060 a FR-065`).

**Citas de `index.html`:** las anclas del Plan coinciden con el código. Verifiqué:
- `1552-1566` (bloque de preferencia) y `1564` (`.set({ value: valor })`).
- `1340` (`#matchList`) y `1989` (`currentMatchId`).
- `2319-2322` (`pedirPreferenciaOrden`), `2351` (línea de la preferencia) y `2874` (`normalizarPreferenciaOrden`).
- `2950-2957` (`aplicarOrden`).
- `6939` (`ICON_CHEVRON`).
- `7581`, `7585-7591` y `7593` (`renderMatchList`, estado vacío, `sort` con copia).
- `7703` (`__openMatch`).
- `8476-8500` y `8484-8485` (`clearRenderedState`).
- `50`, `120`, `133` y `231` (CSS).

`index.html` y `tests/` no cambiaron entre `b3794c6` y `9fc5cf7`, como dice el encabezado del Plan.

**Citas de `tests/`:** coinciden `fixtures-app.js:440-466`, `:529-533`, `:229-280` y `:275`. También `layout.test.js:472-482` (con `:481` = `irAPestania(otra,'Jugadores')`), `:45`, `:3988-3992` y `:4187`. Lo mismo para `orden.test.js:325-331` y `:338-346`, y `reglas.test.js:261-282`. `firestore-rules.md:298-300` confirma `allow read, write` para el propio documento.

**Contrastes de TD-11:** recalculados con la fórmula WCAG. `--slate` sobre `--paper` da 9,41; `--pitch-deep` sobre `--pitch-pale`, 6,58; `--muted` sobre `--paper`, 4,41. Coinciden con el Plan. Los chevrons de `lucide-static@0.544.0` existen (HTTP 200 para `chevron-left.svg` y `chevron-right.svg`), y el repo ya usa esa versión para el ojo (`index.html:6915`).

**Diagramas:** los dos bloques Mermaid renderizan con `mermaid-cli` y miré los PNG. Son legibles, con ocho y tres nodos. El primero tiene una flecha larga de `loadAll` hacia el estado, pero se entiende. Sin hallazgo.

**Claims de comportamiento verificados contra el código:**
- TD-06: `__deleteMatch` (`index.html:7712-7722`) repinta con `renderMatchesTab`, así que `FR-052`/`FR-053` no necesitan código en el manejador.
- TD-02: `pedirPreferenciaOrden` es el único llamador de `leer()` (grep).
- Los `.filter-select` se usan sólo por `id`, así que el selector nuevo no choca.

**Lo que no pude verificar:** la ejecución real de `T-2.*`, porque la rama de código no existe. Todo lo que dice "se ve fallar" lo evalué leyendo el código y el runner, no corriéndolo.

## Findings

### Per-doc — Accuracy

### 5. Las salidas rojas que promete §7.3.6 no son las que el texto afirma

- **Dimension:** Accuracy
- **Where:** `PAGINADO_PARTIDOS_IMPLEMENTATION_PLAN.md` §7.3.6, filas de `S-10a`/`S-10b`, `S-02c`, `S-09a` (líneas 310, 313, 324) y `T-2.4`
- **What:** tres de las fallas descritas no ocurren como se dice.
- **Why it matters:** `TC-030` y §7.3.7 exigen "ver fallar" cada test y pegar la salida en el PR. Si la falla es otra, la salida pegada no prueba que el test detecta lo que dice detectar.
- **Evidence:**
  - Fila `S-10a`: "falla porque `guardar` reemplaza el documento y borra `partidosPorPagina`". En `T-2.4` el código es el de `T-2.C2`, donde `guardarPartidosPorPagina` todavía no existe (se crea en `T-2.5`). El test tira `guardarPartidosPorPagina is not a function` antes de llegar a la aserción del reemplazo.
  - Fila `S-02c`: "cambiar a mano `n - prev === 2` por `=== 1`". `n` y `prev` son nombres del cuerpo de `numerosDePagina`, que el Plan no escribe (§7.3.5 sólo da la firma). Quien implemente con otros nombres no puede hacer esa inyección.
  - Fila `S-09a` (cada cuenta escribe y lee su propia cantidad): la celda sólo da inyección para `S-09` y `S-09b`. Contra las reglas de hoy, `S-09a` pasa sin código nuevo, y no hay forma descrita de verlo fallar.
- **Confidence:** High (lectura de §7.3.5/§7.3.6; `S-09a` además por las reglas vigentes)
- **Severity:** 🟡 Should fix
- **Suggested fix:**
  - `S-10a`: hacer que la falla roja sea la del reemplazo. Sembrar `partidosPorPagina` en el almacén falso y llamar a `guardar` viejo, o agregar el método primero como stub en `T-2.4`.
  - `S-02c`: describir la inyección por comportamiento ("cambiar el criterio de hueco de una página y ver que `S-02c` falla en la página 4") y no por nombres de variables.
  - `S-09a`: declarar cómo se ve fallar (apuntar la lectura a otro `uid`) o decir explícitamente que pasa desde el principio.

### 13. TD-11 describe el ghost con una medida ambigua

- **Dimension:** Accuracy
- **Where:** §3.1 TD-11, "mide 13,5 px"
- **What:** 13,5 px es el `font-size` de `.btn-ghost` (`index.html:133`), no su alto. El razonamiento es válido (no tiene la geometría de 48 px / 16 px del `Button`), pero la frase se lee como si midiera 13,5 px de alto.
- **Why it matters:** menor. Un revisor puede creer que hay un dato de alto medido.
- **Evidence:** `.btn-ghost{ … font-size: 13.5px; padding: 9px 14px; … }`.
- **Confidence:** High
- **Severity:** 🔵 Suggestion
- **Suggested fix:** "tiene letra de 13,5 px y padding de 9 px, no la geometría fija de `Button` (48 px de alto, letra de 16 px)".

### Per-doc — Consistency

### 2. `AC-19` pide un test de comportamiento y el Plan lo cubre con un test de texto

- **Dimension:** Consistency (Plan vs Spec `AC-19`)
- **Where:** §7.3.6 fila `'paginado/TC-012: …'`; §12.9 `TC-012`; §16 `AC-19`
- **What:** la Spec `AC-19` dice "un test que verifica que `matches` no cambia de contenido ni de orden después de cambiar de página y de cantidad". El Plan lo reemplaza por un test sobre el texto de `index.html` (que `renderMatchList` conserve `[...matches].sort`) más "las funciones reciben números".
- **Why it matters:** un test de texto no detecta una mutación hecha por otro camino. Por ejemplo, un `matches.reverse()` en un manejador nuevo pasa el test y viola `TC-012`. El AC queda marcado como cubierto sin que se mida lo que pide.
- **Evidence:** §7.3.6, fila `TC-012`: "comprueba además que `renderMatchList` sigue copiando antes de ordenar (`[...matches].sort`)". `matches` es una variable del IIFE, inaccesible desde los tests.
- **Confidence:** Medium
- **Severity:** 🟡 Should fix
- **Suggested fix:** que `paginado-pasar` (layout) recorra todas las páginas y cambie la cantidad, y después compare el orden de los `id` de las tarjetas contra el esperado. Eso detecta una mutación observable. Dejar el chequeo de texto como complemento, o declarar la sustitución en §12.9 como desvío de `AC-19`.

### 8. Commit de la rama 1 y scope

- **Dimension:** Consistency (`AGENTS.md` § Commits)
- **Where:** `T-1.C1` (§7.2.9) y §5 `Commits`
- **What:** (a) `T-1.C1` es un solo commit `docs(paginado): agrega el implementation plan`. Va a incluir el Plan nuevo, la corrección de `NFR-001` en la Spec y los enlaces en la Concept Note, que `git status` muestra como modificados sin commitear. Son al menos dos cambios lógicos. (b) El scope pasa de `paginado-partidos` (`b3794c6`, `9fc5cf7`) a `paginado`, con la justificación "forma corta" que `AGENTS.md` reserva para cuando no entran los 72 caracteres.
- **Why it matters:** `AGENTS.md` pide "un cambio lógico por commit" y scopes estables para `git log --grep`. Mezclar la enmienda de la Spec con el Plan oculta en el historial la corrección de `NFR-001`.
- **Evidence:** `git status` al inicio de la sesión (` M …CONCEPT.md`, ` M …SPEC.md`, `?? …IMPLEMENTATION_PLAN.md`). Los seis asuntos de commit del Plan miden entre 45 y 65 caracteres, así que no hace falta acortar el scope.
- **Confidence:** High
- **Severity:** 🔵 Suggestion
- **Suggested fix:** partir `T-1.C1` en `docs(paginado-partidos): corrige los anchos de NFR-001` y `docs(paginado-partidos): agrega el implementation plan`. Usar el scope largo en todos los commits de la feature.

### Per-doc — Completeness

### 1. Las verificaciones de §12.9 no las corre ninguna tarea, y tres no pueden fallar en la máquina del owner

- **Dimension:** Completeness / Methodology-invariants (§6 DoD verificable, `MD-15`)
- **Where:** §12.9 filas `TC-001`, `TC-002`, `TC-003`, `TC-013`, `TC-031`; §7.3.9 `T-2.D*`
- **What:** (a) Las filas `TC-001`, `TC-002` y `TC-031` escriben `\|` dentro de `grep -E`. Es el escape de la tabla Markdown. Pegado tal cual en la terminal del owner (macOS, `grep` BSD), `\|` es una barra literal y el comando nunca encuentra nada. (b) Ninguna tarea `T-2.*` ejecuta esos comandos ni el `node -e` de `TC-013`: `T-2.D10` y `T-2.D10b` sólo comprueban que el ID figure en §12, y `T-2.D10c` sólo cubre seis TC con test. Quedan en manos de `T-2.D7`, "revisión independiente".
- **Why it matters:** el diff de `index.html` es donde `TC-002` (no usar `localStorage`/colección nueva), `TC-001` (sin `<script>`/`<link>` nuevos) y `TC-031` (sin colores hexadecimales) se pueden violar sin que ningún test lo vea. Hoy el comando que los vigila no puede fallar en esta máquina, y nadie tiene la tarea de correrlo.
- **Evidence:** reproducido en esta máquina. `echo '+ localStorage.x' | grep -E "localStorage\|sessionStorage"` termina con código 1 (no encuentra). Sin escapar, código 0. Lo mismo con `<(script\|link)` y con `#[0-9a-fA-F]{3,6}\b\|rgba?\(`. En la tabla de DoD (§7.3.9) la única mención de §12.9 es `T-2.D10c`.
- **Confidence:** High (reproducido)
- **Severity:** 🟡 Should fix
- **Suggested fix:** sacar las verificaciones mecánicas de la tabla y ponerlas como tareas `T-2.D*` propias, con el comando sin escape (por ejemplo en un bloque de código, o con `grep -E -e A -e B`) y su salida esperada. Incluir `TC-013` y el `grep` del diff de CSS. Dejar en la tabla sólo la referencia.

### 3. El runner de layout y los anchos: sólo `paginado-angosto-*` declara `anchos`, y `comprobar` corre una sola vez

- **Dimension:** Completeness
- **Where:** §7.3.6 (tabla y párrafo final); §3.1 TD-16; §11 `OBS-*`
- **What:** (a) El runner (`layout.test.js:5270` y `:5340`) ejecuta `comprobar` una sola vez, en el primer ancho de `caso.anchos || ANCHOS`. `ANCHOS` empieza en 360 y tiene 17 valores; los de `NFR-001` (391, 480, 901) no están en esa lista. Los escenarios que no declaran `anchos` corren a los 17 de siempre, y su `comprobar` se ejecuta a 360. (b) El Plan sólo declara `anchos` para `paginado-angosto-*` (13 valores). `S-01`, `S-02` y `S-08` se describen a 1200 px ("vista ancha") en la Spec, y `S-03`/`S-04`/`S-05` no dicen ancho. Sin `anchos`, su `comprobar` caería en la vista angosta, donde los números no existen. (c) `S-07a`, `S-07e` y `OBS-02`/`OBS-03` comparan dos anchos o giran la pantalla dentro de un escenario, y eso sólo se puede con `page.setViewportSize` dentro de `comprobar`. El Plan no lo dice.
- **Why it matters:** un agente puede escribir `paginado-primera` sin `anchos`, verlo pasar a 360 px, y no haber comprobado nunca la vista ancha. El runner ya documenta ese salteo silencioso (`layout.test.js:5336-5339`).
- **Evidence:** `layout.test.js:5270` (`for (const w of (caso.anchos || ANCHOS))`) y `:5340` (`caso.comprobar && w === (caso.anchos || ANCHOS)[0]`). Los 17 valores de `ANCHOS` están en `layout.test.js:45`. Las tareas `T-2.6`/`T-2.7` no mencionan `anchos` por escenario.
- **Confidence:** High
- **Severity:** 🟡 Should fix
- **Suggested fix:** agregar a §7.3.6 una columna "anchos y quién mide": qué escenarios fijan `anchos: [1200]` o `[360, 1200]`, cuáles usan `invariante` (corre en cada ancho) y cuáles `comprobar` con `setViewportSize`. Decir que `OBS-01` es "trece anchos" sólo en los `paginado-angosto-*`, y qué hacen los otros escenarios.

### 4. TD-13: los ganchos del doble no alcanzan para `S-04`, `S-04a` ni `S-04c`

- **Dimension:** Completeness
- **Where:** §3.1 TD-13; §7.3.6 filas `paginado-recordar` y `paginado-cuenta`; §12.1 filas `S-04a`, `S-04c`
- **What:** (a) `S-04a` pide que la lectura de la preferencia falle **al arrancar**. TD-13 lo resuelve con `window.__fallarLecturasDe = '<colección>'`, una variable global que el escenario fija desde `preparar`, es decir, después de que la aplicación ya leyó. Los demás gatillos de fallo del doble (`escrituraFalla`, `lecturaDemora`, `refrescoFalla`) son argumentos de `fakeFirebase` que viajan por `caso.doble`, y esos sí están instalados antes del arranque. Sólo `S-06b` (la lectura de B falla después de cerrar sesión) funciona con la variable global. (b) `S-04` y `S-04c` parten de "una cuenta que eligió 50" y recargan o abren otro dispositivo. El doble se reinstala por página con los datos originales, así que el 50 guardado en la primera página no existe en la segunda. El Plan no dice cómo llega el valor (por ejemplo, pasar `__ultimosCampos` a `abrirOtraPagina` como `campos:preferenciasOrden/u-test`).
- **Why it matters:** `S-04a` es una variante `[failure]` obligatoria (`AC-50`). Con el diseño de TD-13 sólo se puede probar si el agente inventa un camino que el Plan no define.
- **Evidence:** firma de `fakeFirebase` (`fixtures-app.js`, parámetros `claimAusente`, `refrescoTrae`, `refrescoFalla`, `lecturaDemora`, `escrituraFalla`, `uid`); la lectura de `caso.doble` en el runner (`layout.test.js`, `Object.assign({ datos, rol: caso.rol }, caso.doble || {})`); `abrirOtraPagina` recibe `datos` y `doble` y vuelve a llamar a `addInitScript`.
- **Confidence:** High para (a), Medium para (b) (puede haber un camino que no vi)
- **Severity:** 🟡 Should fix
- **Suggested fix:** declarar `fallarLecturasDe` como parámetro de `fakeFirebase` (más una variable global opcional para `S-06b`). Escribir en `paginado-recordar` el paso que lleva `__ultimosCampos` al `datos` de `abrirOtraPagina`, o decir que los escenarios siembran `campos:` directamente.

### 6. TD-08: el código del anuncio está elidido y no tiene de dónde sacar el texto

- **Dimension:** Clarity / Completeness
- **Where:** §3.1 TD-08 (`el('matchPaginadorAnuncio').textContent = …`)
- **What:** el `…` está en el código de la decisión. La prosa dice que el texto es el de `textoMostrando`, pero `trasCambiarPagina()` no recibe ni calcula `r`, y `textoMostrando(desde, hasta, total)` necesita los tres números. Además, `aria-live="polite"` no repite un mensaje cuando el texto no cambia. Ejemplo: con 48 partidos, pasar de 50 a 100 por página da "Mostrando 1–48 de 48 partidos" las dos veces, y no se anuncia nada. `FR-035` exige anunciar el texto nuevo.
- **Why it matters:** es la única parte de la rama que depende del lector de pantalla, y queda sin implementación escrita.
- **Evidence:** TD-08, línea del `trasCambiarPagina`; TD-07 define `textoMostrando`. La Spec `FR-035` y `S-02` ("un lector de pantalla anuncia…").
- **Confidence:** High
- **Severity:** 🟡 Should fix
- **Suggested fix:** escribir la línea completa: `trasCambiarPagina()` recalcula con `rangoDePagina(matches.length, partidosPorPagina, paginaPartidos)` y arma el texto con `textoMostrando`. Para el caso de texto repetido, vaciar el nodo y asignar en el cuadro siguiente (o agregar un espacio final alternado). Probarlo en `paginado-pasar`.

### 7. Pasos humanos o de otra sesión dentro del checklist "agent-runnable"

- **Dimension:** Completeness (el Plan debe poder ejecutarse sin preguntar)
- **Where:** `T-2.9`, `T-2.11`, `T-2.12`, `T-2.D6`, `T-2.D7`, `T-2.D14` (§7.3.9)
- **What:** (a) `T-2.11` pide "en un teléfono real, girar la pantalla en la página 3". Un agente no puede. (b) `T-2.12` termina en "para que el owner las apruebe". `T-2.D13` depende de las dos. (c) `T-2.D6` y `T-2.D7` piden "un agente nuevo de otra familia de modelo sin la conversación de la rama". El Plan no dice quién lo lanza ni con qué prompt. (d) `T-2.9` y `T-2.11` necesitan las credenciales de staging y dicen sólo "fuera del repositorio", sin decir dónde están ni quién las provee. (e) `T-2.D14` ofrece "merge directo a pedido del owner" sin marcar que es una acción hacia afuera que requiere confirmación.
- **Why it matters:** un agente que ejecute en orden llega a `T-2.11` y no puede avanzar sin preguntar. Cada una es una pregunta que el Plan podría contestar.
- **Evidence:** los textos citados de `T-2.9`, `T-2.11`, `T-2.12`, `T-2.D6`, `T-2.D7`.
- **Confidence:** High
- **Severity:** 🟡 Should fix
- **Suggested fix:** marcar esas tareas con una etiqueta (`[HUMANO]`, `[OTRA SESIÓN]`) y listar en un solo lugar qué le toca al owner. Dar el prompt de `T-2.D6`/`T-2.D7`. Para la rotación del teléfono, aceptar como sustituto el escenario `S-07e` de `paginado-angosto-5` más una prueba manual del owner.

### 11. NFR-005 menciona el almacenamiento del navegador y `OBS-05` no lo mide

- **Dimension:** Completeness
- **Where:** §11 `OBS-05`; §12.8
- **What:** la Spec `NFR-005` dice "0 lecturas y 0 escrituras en Firestore **y en el almacenamiento del navegador**". `OBS-05` cuenta `window.__escrituras` y `window.__lecturas`, que sólo registra el doble de Firestore. Lo del navegador queda cubierto sólo por el `grep` de `TC-002`/`TC-003` sobre el diff (que, por el hallazgo 1, hoy no funciona en la máquina del owner).
- **Why it matters:** un `localStorage.setItem` de la página actual pasaría el escenario. Es bajo, porque `TC-003` lo prohíbe y hay revisión.
- **Evidence:** §11, fila `OBS-05`: "Lecturas y escrituras durante 10 cambios de página y 1 de cantidad … (`window.__escrituras`, `window.__lecturas`)".
- **Confidence:** High
- **Severity:** 🔵 Suggestion
- **Suggested fix:** en `paginado-cantidad`, comparar `localStorage.length` y `sessionStorage.length` antes y después de los diez cambios.

### Per-doc — Clarity

### 9. 759 px: `max-width: 759px` deja un intervalo sin cubrir

- **Dimension:** Clarity (diseño)
- **Where:** §3.1 TD-11, "`@media (max-width: 759px)`"
- **What:** el resto de la aplicación usa mobile-first con `@media (min-width: 760px)` (`index.html:231`). Una ventana de 759,5 px (zoom del navegador, pantallas con escalado fraccional) no cumple ni `max-width: 759px` ni `min-width: 760px`. Con la regla del Plan queda en la vista ancha, que `NFR-003` mide a partir de 760 px y que aún no entra por unos píxeles.
- **Why it matters:** bajo, pero es justo el borde que `NFR-001`/`S-07a` quiere vigilar.
- **Evidence:** `index.html:231` (`@media (min-width: 760px)`). Los anchos medidos son enteros (759 y 760).
- **Confidence:** Medium
- **Severity:** 🔵 Suggestion
- **Suggested fix:** definir la vista angosta como base y la ancha dentro de `@media (min-width: 760px)`, igual que el resto del archivo. Así no hay intervalo.

### 10. El selector de cantidad y el foco; el estilo del botón deshabilitado

- **Dimension:** Clarity (diseño)
- **Where:** §3.1 TD-07/TD-08/TD-11; Spec `FR-034`, `FR-036`
- **What:** (a) `window.__cambiarPartidosPorPagina` corre con `onchange` y `trasCambiarPagina()` mueve el foco al listado. En varios navegadores de escritorio, con el desplegable cerrado y el foco en él, cada flecha del teclado dispara `change` (no probé en un navegador, es una inferencia): la persona que quiere pasar de 10 a 100 con el teclado pierde el foco después de la primera flecha. Es consecuencia de `FR-034`, que es de la Spec, pero el Plan podría anotarlo como riesgo (§14). (b) `.paginador-paso:disabled` usa `--paper-line` y `--muted`. El `Button` del design system atenúa con `opacity: 0.4` (`Button.jsx`, línea `opacity: disabled ? 0.4 : 1`). Es una combinación de tokens existentes, permitida por el paso 2 de `AGENTS.md`, pero se aparta del componente que el Plan dice copiar.
- **Why it matters:** bajo. (a) es una trampa de teclado probable; (b) es una diferencia visual menor y puede confundir `NFR-008`, que mide "cada texto del paginador" y el texto deshabilitado no llega a 4,5:1 sobre `--paper` (4,41). Sobre `--chalk` da 4,83, pero el Plan no dice sobre qué fondo se dibuja el botón.
- **Evidence:** `Button.jsx` (líneas 55-70); contrastes recalculados arriba.
- **Confidence:** Low para (a), Medium para (b)
- **Severity:** 🔵 Suggestion
- **Suggested fix:** (a) agregar un `R-08` "el foco salta al listado con cada flecha del selector" con detección manual y decisión del owner. (b) en `TD-11`, usar `opacity: 0.4` como el design system, o declarar la excepción; y decir que `OBS-08` mide los cuatro textos de `FR-011b` y no el rótulo del botón deshabilitado.

### Per-doc — Methodology-invariants

Sin hallazgos 🔴. Revisé contra `critic-rubric.md` §5.0 y §5.3:

| Invariante | Resultado |
|---|---|
| IDs estables (`MD-05`) y unicidad (`T-N.D18b`) | ✓ |
| Separación de tres documentos (`MD-01`) | ✓ |
| Arco (`MD-27`): `Custom arc: 2 branches` con razón legítima citando `AGENTS.md` § Ramas | ✓ (el tracker tiene dos filas y el grafo dos nodos de rama) |
| Modelo de ramas (`MD-33`): `trunk-based` con `basis: fallback`; confirmado por el owner (`OPEN-Q-02`) | ✓ |
| `Base branch` = `main` | ✓ |
| `Supply-chain: none — <razón>` en §5 | ✓ |
| `Tests` y `Binding` en §5 (variante con prefijo `paginado/`) | ✓ |
| §12.1 con los 44 escenarios y variantes y `Level` | ✓ (ver la nota de abajo) |
| `T-N.D8`, `D8b`, `D9`, `D10`, `D10b`, `D15`–`D20`, `T-N.C*` | ✓ en las dos ramas |
| Diagramas `MD-24`: §3 y §7.1 presentes; §8.2 y §9.2.1 omitidos con razón | ✓ |
| `MD-25`/`MD-26`: citas de código verificadas arriba | ✓ |
| Seguridad `MD-31` | no aplica al Plan salvo el token de supply-chain, presente |
| Sin ratio de pirámide declarado | ✓ |

**Nota sobre `Level` en §12.1:** hay filas razonables (las `[boundary]` de `S-07*` son e2e porque miden un navegador real). `S-01d` está bien como `property`. `S-10a`/`S-10b` como `unit` contra un almacén falso (TD-15) es defendible, y el Plan explica por qué no puede ser e2e (hallazgo en TD-14, verificado: `abrirOtraPagina` serializa `datos` por página).

### 12. Debilidades de los gates (no bloqueantes)

- **Dimension:** Methodology-invariants (calidad del gate)
- **Where:** `T-2.D8`, `T-2.D9`, `T-2.D10c`, `T-1.D17`
- **What:** (a) `T-2.D8`/`T-2.D9`/`T-2.D10c` buscan `paginado/S-NN` con `grep -r` sobre todo `tests/`. `AGENTS.md` prohíbe el ID en comentarios, pero el gate no distingue: un comentario `// paginado/S-04c` lo satisface. (b) `T-1.D17` (a) sólo exige que la columna de mitigación no esté vacía; un `—` pasa. (c) `T-2.D10c` hardcodea los seis TC en un `printf`; un TC agregado o quitado en la Spec no lo actualiza.
- **Why it matters:** son los mismos límites que tienen los gates de las features anteriores. El Plan los declara como mecánicos, pero cada uno deja un hueco que se cubre con revisión.
- **Evidence:** los comandos citados en §7.2.9 y §7.3.9.
- **Confidence:** High
- **Severity:** 🔵 Suggestion
- **Suggested fix:** para (a), limitar el `grep` a líneas con `spec:` o con `prueba(`. Para (b), rechazar `—`. Para (c), derivar la lista de la sección 12.9 en lugar de repetirla. Nada de esto bloquea.

## Resumen por dimensión

- **Accuracy:** 2 hallazgos (#5 🟡, #13 🔵).
- **Consistency:** 2 hallazgos (#2 🟡, #8 🔵).
- **Completeness:** 5 hallazgos (#1, #3, #4, #7 🟡; #11 🔵).
- **Clarity:** 3 hallazgos (#6 🟡; #9, #10 🔵).
- **Methodology-invariants:** 1 hallazgo, #12 🔵 (calidad del gate; ninguna violación de invariante).

## Summary

- Blocking: 0
- Should fix: 7 (#1, #2, #3, #4, #5, #6, #7)
- Suggestions: 6 (#8, #9, #10, #11, #12, #13)
- Methodology-invariants violated: ninguno

Orden de lectura recomendado: #1 y #3 (alteran qué verifica el DoD), después #4 y #7 (un agente se frena ahí), después el resto.
