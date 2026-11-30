# Paginado del listado de partidos — Spec

> **Status:** Draft · **Date:** 2026-11-30 · **Owner:** Lucas Manoukian
>
> **Reviewers:** *pending*
>
> **Concept note:** [PAGINADO_PARTIDOS_CONCEPT.md](./PAGINADO_PARTIDOS_CONCEPT.md)
>
> **Implementation plan:** [PAGINADO_PARTIDOS_IMPLEMENTATION_PLAN.md](./PAGINADO_PARTIDOS_IMPLEMENTATION_PLAN.md)

> **Grounding evidence (`MD-25`).** Esta Spec se apoya en el ledger §6.5 *Sources &
> Origins* del Concept Note. Donde un `FR-*`/`NFR-*`/`TC-*` se apoya en una ubicación de
> código o en una Spec vigente que el Concept Note no cubre, la cita va **en línea**. Las
> líneas de `index.html` citadas son las de la rama `docs/paginado-partidos` al
> 2026-11-30 (commit `b3794c6`).

> **Declaración de ampliación (gobernanza vigente en [`AGENTS.md`](../../AGENTS.md)).**
> Esta Spec no reemplaza ninguna parte de un spec vigente.
> [`001-organizacion-partidos/spec.md`](../001-organizacion-partidos/spec.md) no fija cómo
> se muestra el listado de partidos (Concept Note §6.5). **Amplía**
> [`ORDEN_POR_COLUMNAS_SPEC.md`](../orden-por-columnas/ORDEN_POR_COLUMNAS_SPEC.md) en un
> punto: el documento de preferencia de cada cuenta (`TC-014` de esa Spec) guarda, además
> del orden del listado de Jugadores, la cantidad de partidos por página. Esa Spec dejó
> "la forma del documento de preferencia" libre para el Plan (línea 790), así que ninguno
> de sus requisitos cambia de sentido. Esta Spec respeta sus `TC-014`, `TC-015` y
> `NFR-002`, y el test `orden/TC-013` de su Plan (`TC-011` de esta Spec). El `FR-046` de
> `orden-por-columnas` (guardar el orden falla sin aviso; no confundir con el `FR-046` de
> esta Spec) se toma como modelo de `FR-045`. Toda cita a un ID de otra Spec en este
> documento lleva el nombre de esa feature delante.

## 1. Purpose

Esta Spec define el comportamiento del paginado del listado de la solapa Partidos: qué
partidos se dibujan en cada página, cómo es y dónde está el paginador, cómo se navega,
cómo se recuerda la cantidad por página de cada cuenta, y cómo se ve desde 360 px de
ancho. No cubre el listado de Jugadores (Concept Note `D-01`) ni cómo se cargan o se
ordenan los partidos (`D-05`). El porqué vive en el Concept Note; los archivos,
funciones y orden de las ramas, en el Implementation Plan.

Encara la idea de [`Roadmap.md:89`](../../Roadmap.md) en su parte de Partidos; la parte
de Jugadores sigue allí, diferida (Concept Note §14).

## 2. Summary

Hoy la solapa Partidos dibuja una tarjeta por cada partido guardado, sin límite. Con
esta feature dibuja sólo los de una página: 10 de entrada, o 25, 50 o 100 si la cuenta
lo elige. Debajo del último partido, directamente sobre el fondo de la página, aparece
el paginador: el texto "Mostrando 11–20 de 48 partidos", los botones Anterior y
Siguiente, los números de página con "…" en los huecos y el selector "Resultados por
página". En pantallas angostas los números se reemplazan por "Página 2 de 5", y
Anterior y Siguiente pasan a ser botones redondos con flecha. La
cantidad elegida se recuerda por cuenta, en cualquier dispositivo; la página en la que
se está no se guarda, pero sobrevive a entrar a un partido y volver. La aplicación sigue
siendo el mismo organizador de partidos; lo que cambia es cuántos partidos se ven a la
vez.

## 3. Scope

### 3.1 In scope

- El corte del listado de la solapa Partidos en páginas.
- El paginador: texto, Anterior, Siguiente, números con "…", el texto compacto de las
  pantallas angostas y el selector de cantidad.
- La cantidad por página de cada cuenta: elegirla, guardarla, leerla al arrancar.
- La página actual: cómo cambia y qué la conserva.
- El comportamiento responsive del paginador desde 360 px.

### 3.2 Out of scope / non-goals

- El sistema shall not paginar el listado de Jugadores (`D-01`).
- El sistema shall not cambiar cómo se cargan los partidos: siguen llegando todos juntos en
  el documento `partidos` ([index.html:2307](../../index.html#L2307),
  [index.html:2347](../../index.html#L2347)) (`D-05`).
- El sistema shall not cambiar el orden del listado: del más reciente al más viejo por
  fecha ([index.html:7593](../../index.html#L7593)), y entre fechas iguales el orden
  guardado (`editar-fecha-partido` `FR-050`) (`D-05`).
- El sistema shall not agregar búsqueda ni filtros al listado.
- El sistema shall not guardar la página actual (`D-06`).
- El sistema shall not cambiar el contenido de las tarjetas de partido.
- El sistema shall not modificar el motor de generación de equipos ni el resumen de
  generación.

### 3.3 Constraints inherited from the Concept Note

- **D-01** (sólo Partidos) — inherited; `FR-070`.
- **D-02** (10 / 25 / 50 / 100, por defecto 10) — inherited; `FR-003`, `FR-004`.
- **D-03** (recordada por cuenta, para `admin` y `jugador`) — inherited; §7.4.
- **D-04** (en `preferenciasOrden/{uid}`, sin reglas nuevas; las dos preferencias no se
  pisan; pestaña vieja aceptada) — inherited; `TC-002`, `TC-010`, `TC-011`, `FR-043`,
  `FR-044`.
- **D-05** (sólo corta lo que se dibuja) — inherited; `TC-012`, §3.2.
- **D-06** (página en memoria; volver conserva; recargar vuelve a la 1) — inherited;
  `FR-050`, `FR-051`.
- **D-07** (sólo piezas del design system) — inherited; `TC-031`. La asignación pieza por
  pieza se fija acá (§7.2).
- **D-08** (página actual en "Selected"; ningún `primary`) — inherited; `FR-016`, `TC-031`.
- **D-09** (una sola página: texto y selector; sin partidos: estado vacío) — inherited;
  `FR-019`, `FR-020`.
- **D-10** (cerrar sesión reinicia página y cantidad) — inherited; `FR-054`, `FR-055`,
  `FR-055a`. Es una decisión `[INFERRED]` del Concept Note, no un requisito de otro spec:
  su precedente es `ocultar-puntajes` `FR-018` ("When se cierra la sesión, el sistema
  volverá el estado a 'visible'") y el criterio del comentario de `clearRenderedState`
  ([index.html:8470-8473](../../index.html#L8470-L8473)).

**Resolución de las preguntas del Concept Note** (respuestas del owner el 2026-11-30,
salvo donde se indica):

| Concept | Resolución | Dónde |
|---|---|---|
| Concept OPEN-Q-01 | Cambiar la cantidad vuelve a la página 1 | `FR-036` |
| Concept OPEN-Q-02 | La página actual se conserva mientras exista; si dejó de existir, se va a la última. Vale al crear, borrar y cambiar la fecha. Los cambios de otra cuenta no aparecen hasta recargar (`A-01`), y recargar vuelve a la 1 | `FR-052`, `FR-053` |
| Concept OPEN-Q-03 | En la vista angosta, "Página X de N" en vez de los números, y Anterior y Siguiente como `IconButton` con flecha (elegido por el owner sobre la maqueta corregida, después de la crítica independiente). El corte de 760 px es `[INFERRED]`, elegido por el autor: es un corte que la aplicación ya usa ([index.html:231](../../index.html#L231)), y la fila ancha mide unos 612 px de contenido con la geometría del design system (estimación a partir de la medida del crítico, 588 px con números de 44 px, más 4 px por cada uno de los seis números de 48) frente a los 728 disponibles a 760 | `FR-017`, `FR-012c`, `NFR-001` a `NFR-003` |
| Concept OPEN-Q-04 | Primera, última, la actual con una a cada lado, tres seguidas en los extremos; un hueco de una página muestra la página | `FR-015`, `FR-016b` |
| Concept OPEN-Q-05 | Sin aviso, como el orden de Jugadores | `FR-045` |
| Concept OPEN-Q-06 | Todo debajo del listado, sobre el fondo de la página, sin tarjeta (elegido sobre una maqueta); la disposición de sus tres bloques la fija esta Spec | `FR-010`, `FR-010a` a `FR-010c` |
| Concept OPEN-Q-07 | "Página N", "Página anterior", "Página siguiente" y la página actual marcada como actual. Elegido por el autor según WCAG 4.1.2 | §7.6 |
| Concept OPEN-Q-08 | Al cambiar de página o de cantidad, la vista sube al principio del listado, el foco pasa al listado y el texto "Mostrando…" se anuncia | `FR-033` a `FR-035` |

## 4. Technical & architectural constraints

### 4.1 Platform / stack constraints

- **TC-001** — La feature no agregará ninguna dependencia ni archivo nuevo a la
  aplicación: todo vive en `index.html` (`AGENTS.md` → Estilo, Dependencias).
- **TC-002** — La cantidad por página se guardará sólo en el documento de preferencia de
  la cuenta, `preferenciasOrden/{uid}` (`D-04`). No se creará otra colección, no se
  publicará ninguna regla de Firestore nueva y no se usará localStorage, sessionStorage
  ni IndexedDB (`AGENTS.md` → Stack y persistencia).
- **TC-003** — La página actual vivirá sólo en la memoria de la página. No se escribirá
  en Firestore ni en el navegador (`D-06`).

### 4.2 Architectural / integration constraints

- **TC-010** — La cantidad por página llegará en la misma lectura de arranque que el
  orden ([index.html:2310-2321](../../index.html#L2310-L2321)): la colección de
  preferencias sigue sumando exactamente una lectura por arranque (`orden-por-columnas`
  `TC-015`, `NFR-002`).
- **TC-011** — Los textos `preferenciasOrden` y `currentUser` sólo aparecerán dentro del
  bloque `window.preferenciaDeOrden` ([index.html:1552-1566](../../index.html#L1552-L1566)),
  de modo que `orden/TC-013` ([tests/orden.test.js:338-346](../../tests/orden.test.js#L338-L346))
  siga pasando sin cambios (`orden-por-columnas` `TD-02`; Arquitectura desacoplada de
  `AGENTS.md`).
- **TC-012** — El paginado no modificará el arreglo `matches` ni su orden: corta una copia
  ya ordenada en el mismo lugar donde hoy se dibuja el listado
  ([index.html:7581-7616](../../index.html#L7581-L7616)) (`D-05`).
- **TC-013** — La feature no tocará las funciones del motor de generación de equipos ni el
  resumen de generación (Explicabilidad del motor, `AGENTS.md`).

### 4.3 Compliance / regulatory constraints

- **TC-020** — Los controles del paginador cumplirán WCAG 2.1 criterio 4.1.2 *Name, Role,
  Value*, nivel A: nombre y rol determinables por programa y el estado de la página
  actual expuesto (verificado el 2026-11-30, Concept Note §6.5).
- **TC-021** — Los textos del paginador cumplirán WCAG 2.1 criterio 1.4.3 *Contrast
  (Minimum)*, nivel AA: "a contrast ratio of at least 4.5:1" (verificado el 2026-11-30
  contra <https://www.w3.org/TR/WCAG21/>). El paginador está sobre `--paper`, donde
  `--muted` da 4,41:1, por debajo del mínimo; el propio código ya lo había registrado para
  ese color ([index.html:130-132](../../index.html#L130-L132)).

### 4.4 Conventions to follow

- **TC-030** — Cada forma de layout del paginador de §8 tendrá su escenario en
  `tests/layout.test.js`, y cada escenario nuevo se verá fallar al menos una vez antes de
  darlo por bueno (`AGENTS.md` → Responsive por diseño).
- **TC-031** — La feature no agregará colores, tipografías, radios, sombras ni íconos fuera
  del design system ([`.claude/skills/football-app-design/`](../../.claude/skills/football-app-design/)).
  Cada pieza del paginador se arma con un componente o una combinación de tokens que ya
  existen (§7.2), con la geometría que fija el design system: `Button` `tertiary` de
  48 px de alto y letra `--type-button-md` (`Button.jsx:60-66`, "Geometry is fixed",
  `Button.prompt.md`); `IconButton` de 48 px, el tamaño "when it stands alone as a touch
  target" (`IconButton.prompt.md`), igual a `--touch-target-min`
  (`tokens/spacing.css:26`); el `.filter-select` existente con alto mínimo
  `--touch-target-min`; el texto secundario en `--slate`, el color de cuerpo del design
  system. Ninguna es una excepción: son el paso 1 y el paso 2 del orden de resolución de
  `AGENTS.md`.

### 4.5 Security constraints (`MD-31`)

CWE Top 25 consultado en vivo el 2026-11-30: edición 2025
(`https://cwe.mitre.org/top25/archive/2025/2025_cwe_top25.html`, página índice
actualizada el 2026-01-29; 25 categorías leídas de la página).

- **TC-040** — La cantidad leída del documento de preferencia se aceptará sólo si es
  exactamente uno de 10, 25, 50 o 100; cualquier otro valor (otro número, un texto, un
  decimal, un valor ausente) vale 10 y no se reescribe (`FR-042`), **defends `CWE-20`
  *Improper Input Validation***. El documento lo puede alterar la propia cuenta desde la
  consola (Concept Note §5.2).
- **TC-041** — El paginador insertará sólo números calculados por la aplicación y textos
  fijos. La cantidad leída se valida (`TC-040`) antes de usarse en cualquier texto o
  atributo, **defends `CWE-79` *Cross-site Scripting***. El texto de las tarjetas sigue
  escapándose como hoy (`AGENTS.md` → Estilo).
- **`CWE-770` *Allocation of Resources Without Limits or Throttling*** — ruling, no
  commitment: `TC-040` acota la cantidad a 100, así que un valor alterado no puede pedir
  que se dibujen más tarjetas que hoy, cuando se dibujan todas.
- **`CWE-862` / `CWE-863` / `CWE-284` / `CWE-639`** — cubiertos por las reglas vigentes,
  sin cambios: cada cuenta lee y escribe sólo su propio documento
  ([`firestore-rules.md`](../rol-en-el-token/contracts/firestore-rules.md):298-300). El
  campo nuevo queda bajo la misma regla, que no distingue campos; `S-09` lo comprueba.
- Resto de la lista (`CWE-89`, `-352`, `-787`, `-22`, `-416`, `-125`, `-78`, `-94`, `-120`,
  `-434`, `-476`, `-121`, `-502`, `-122`, `-200`, `-306`, `-918`, `-77`) — no aplica: sin
  consultas, sin archivos, sin endpoints, sin comandos, sin código nativo; la cantidad por
  página no es información sensible.

## 5. Users & use cases

### 5.1 Personas / actors

| Actor | Description | Primary need |
|---|---|---|
| `admin` | Organiza los partidos; los crea, los borra y les cambia la fecha | Llegar rápido al partido que tiene que editar |
| `jugador` | Mira los partidos y sus resultados | Ver los partidos recientes sin scrollear de más, y encontrar uno viejo |

### 5.2 User stories

| ID | Story | Implements |
|---|---|---|
| US-01 | Como cuenta cualquiera, quiero ver de entrada los 10 partidos más recientes, para no recorrer una tira interminable. | FR-001, FR-002, FR-003, FR-010, FR-010a, FR-011, FR-011a, FR-071 |
| US-02 | Como cuenta cualquiera, quiero pasar de página o saltar a una, para llegar a un partido viejo. | FR-012, FR-012a, FR-013 a FR-015, FR-016b, FR-016c, FR-017, FR-030 a FR-035 |
| US-03 | Como cuenta cualquiera, quiero elegir cuántos partidos ver por página y que se recuerde, para no elegirlo en cada visita. | FR-018, FR-018a, FR-036, FR-040 a FR-046 |
| US-04 | Como cuenta cualquiera, quiero volver de un partido a la página donde estaba, para seguir revisando. | FR-050 a FR-053 |
| US-05 | Como cuenta cualquiera, quiero que al entrar en la misma pestaña otra cuenta no herede mi página ni mi cantidad. | FR-054, FR-055, FR-055a |
| US-06 | Como cuenta que usa lector de pantalla o teclado, quiero saber en qué página estoy y poder moverme. | FR-060 a FR-065 |

## 6. Glossary

| Term | Definition |
|---|---|
| Listado | La lista de tarjetas de partido de la solapa Partidos (`#matchList`), ordenada del partido más reciente al más viejo. |
| N | La cantidad de partidos guardados que ve la cuenta. |
| Cantidad por página (`n`) | Cuántos partidos se dibujan por página: 10, 25, 50 o 100. |
| Páginas (`P`) | `máx(1, ⌈N / n⌉)`. |
| Página actual (`p`) | El número de página que se está viendo, de 1 a `P`. |
| Paginador | El bloque debajo del listado con el texto, los controles de paso y el selector de cantidad. |
| Vista ancha / vista angosta | La ventana mide 760 px de ancho o más / menos de 760 px. El cambio ocurre en vivo al cambiar el ancho (por ejemplo, al girar el teléfono). |
| Preferencia de la cuenta | El documento `preferenciasOrden/{uid}` de la cuenta logueada (`orden-por-columnas` `TC-014`). |

## 7. Functional requirements

> **EARS conventions used below.** Ubiquitous / Event-driven (*When*) / State-driven
> (*While*) / Optional (*Where*) / Unwanted (*If … then*). Un requisito por línea.

### 7.1 El corte

- **FR-001** — El sistema shall dibujar en el listado sólo los partidos de la página actual.
- **FR-002** — El sistema shall dibujar en la página `p` los partidos de las posiciones
  `(p − 1) · n + 1` a `mín(p · n, N)` del listado ordenado.
- **FR-003** — While la cuenta no tenga una cantidad válida guardada, el sistema shall usar
  10 partidos por página (`D-02`).
- **FR-004** — El sistema shall ofrecer exactamente cuatro cantidades, en este orden: 10,
  25, 50 y 100 (`D-02`).

### 7.2 El paginador

- **FR-010** — El sistema shall dibujar el paginador debajo de la última tarjeta del
  listado, directamente sobre el fondo de la página, sin tarjeta ni borde propio.
- **FR-010a** — El sistema shall apilar los bloques del paginador en este orden vertical:
  el texto de `FR-011` arriba, la fila de paso (Anterior, números o texto de `FR-017`,
  Siguiente) en el medio, y la fila del selector de `FR-018` abajo.
- **FR-010b** — El sistema shall alinear el texto de `FR-011` a la izquierda.
- **FR-010c** — El sistema shall centrar los números o el texto de `FR-017` en el espacio
  entre Anterior y Siguiente.
- **FR-011** — While `N ≥ 2`, el sistema shall mostrar el texto "Mostrando X–Y de N
  partidos", con `X` y `Y` las posiciones de `FR-002`.
- **FR-011a** — While `N = 1`, el sistema shall mostrar el texto "Mostrando 1–1 de 1
  partido", en singular.
- **FR-011b** — El sistema shall dibujar los textos del paginador (`FR-011`, `FR-011a`,
  `FR-017`, el rótulo de `FR-018`) en `--slate`, el color de cuerpo del design system
  (`TC-021`).
- **FR-011c** — El sistema shall dibujar en dígitos tabulares todos los números del
  paginador: los de `FR-011`/`FR-011a`, los botones de número y el texto de `FR-017`
  (Concept Note `D-07`).
- **FR-012** — While `P > 1`, el sistema shall mostrar un botón "Anterior" a la izquierda
  de la fila de paso.
- **FR-012a** — While `P > 1`, el sistema shall mostrar un botón "Siguiente" a la derecha
  de la fila de paso.
- **FR-012b** — While la vista es ancha, el sistema shall dibujar Anterior y Siguiente
  como `Button` `tertiary` con su texto y su geometría fija (48 px de alto, letra
  `--type-button-md`).
- **FR-012c** — While la vista es angosta, el sistema shall dibujar Anterior y Siguiente
  como `IconButton` `outline` de 48 px, con el ícono Lucide `chevron-left` y
  `chevron-right` en lugar del texto.
- **FR-013** — While `p = 1`, el sistema shall mostrar "Anterior" deshabilitado.
- **FR-014** — While `p = P`, el sistema shall mostrar "Siguiente" deshabilitado.
- **FR-015** — While `P > 1` en la vista ancha, el sistema shall mostrar entre Anterior y
  Siguiente un botón por cada página de este conjunto: 1, `P`, `p − 1`, `p` y `p + 1`;
  además 3 cuando `p = 1`, y `P − 2` cuando `p = P`; sólo las que estén entre 1 y `P`,
  en orden creciente.
- **FR-016** — El sistema shall dibujar cada botón de número como `IconButton` `outline`
  de 48 px (círculo con línea fina de tinta).
- **FR-016a** — El sistema shall dibujar el botón de la página actual con el estado
  *Selected* del design system: relleno verde pálido (`--pitch-pale`) y texto en tinta
  bosque (`--pitch-deep`) (`D-08`).
- **FR-016b** — When entre dos números consecutivos de `FR-015` falte exactamente una
  página, el sistema shall mostrar esa página como un botón más.
- **FR-016c** — When entre dos números consecutivos de `FR-015` falten dos o más páginas,
  el sistema shall mostrar "…" en su lugar.
- **FR-017** — While `P > 1` en la vista angosta, el sistema shall mostrar entre Anterior y
  Siguiente el texto "Página p de P" en lugar de los botones de número.
- **FR-018** — While `N ≥ 1`, el sistema shall mostrar el rótulo "Resultados por página"
  a la izquierda de la fila del selector.
- **FR-018a** — While `N ≥ 1`, el sistema shall mostrar a la derecha de la fila del
  selector el desplegable de cantidades, con la cantidad actual elegida.
- **FR-018b** — El sistema shall dibujar el desplegable con la forma de `.filter-select`
  ([index.html:120](../../index.html#L120)) y un alto mínimo de `--touch-target-min`
  (48 px).
- **FR-019** — While `N ≥ 1` y `P = 1`, el sistema shall mostrar el texto de `FR-011` (o `FR-011a`) y el
  selector de `FR-018`, y no shall mostrar Anterior, Siguiente, los números ni el texto
  de `FR-017` (`D-09`).
- **FR-020** — While `N = 0`, el sistema shall mostrar el estado vacío de hoy
  ([index.html:7585-7591](../../index.html#L7585-L7591)) y ningún paginador (`D-09`).
- **FR-021** — El paginador shall not usar el verde `primary` (`--pitch`) en ningún control
  (`D-08`).

### 7.3 Navegar

- **FR-030** — When la cuenta toca el número de una página que no es la actual, el sistema
  shall mostrar esa página.
- **FR-031** — When la cuenta toca "Anterior" habilitado, el sistema shall mostrar la
  página `p − 1`.
- **FR-032** — When la cuenta toca "Siguiente" habilitado, el sistema shall mostrar la
  página `p + 1`.
- **FR-033** — When la página o la cantidad cambian por una acción de la cuenta en el
  paginador, el sistema shall desplazar la vista hasta el principio del listado.
- **FR-034** — When la página o la cantidad cambian por una acción de la cuenta en el
  paginador, el sistema shall mover el foco del teclado al listado.
- **FR-035** — When la página o la cantidad cambian por una acción de la cuenta en el
  paginador, el sistema shall anunciar a los lectores de pantalla el texto nuevo de
  `FR-011`.
- **FR-036** — When la cuenta elige otra cantidad en el selector, el sistema shall mostrar
  la página 1 con la cantidad nueva.

### 7.4 Recordar la cantidad

- **FR-040** — When la cuenta elige otra cantidad, el sistema shall guardarla en la
  preferencia de la cuenta (`D-03`, `TC-002`).
- **FR-041** — When la aplicación arranca con una sesión, el sistema shall aplicar la
  cantidad guardada en la preferencia de la cuenta antes de dibujar el listado por
  primera vez.
- **FR-042** — If la cantidad guardada falta o no es exactamente 10, 25, 50 o 100, then el
  sistema shall usar 10 sin escribir nada en la preferencia (`TC-040`).
- **FR-043** — When el sistema guarda la cantidad, el sistema shall dejar sin cambios el
  orden de Jugadores guardado en la preferencia (`D-04`).
- **FR-044** — When el sistema guarda el orden de Jugadores, el sistema shall dejar sin
  cambios la cantidad guardada en la preferencia, aunque otra pestaña de la misma cuenta
  la haya cambiado después de que esta pestaña la leyó (`D-04`).
- **FR-045** — If guardar la cantidad falla, then el sistema shall not mostrar ningún aviso
  (modelo: `orden-por-columnas` `FR-046`,
  [index.html:2950-2957](../../index.html#L2950-L2957)).
- **FR-045b** — If guardar la cantidad falla, then el sistema shall seguir usando la
  cantidad elegida hasta recargar.
- **FR-045c** — If guardar la cantidad falla, then el sistema shall registrar el error en
  la consola.
- **FR-046** — If la lectura de la preferencia falla al arrancar, then el sistema shall usar
  10, como cuando no hay documento ([index.html:1553-1560](../../index.html#L1553-L1560)).

### 7.5 La página actual

- **FR-050** — When la aplicación arranca, el sistema shall mostrar la página 1 (`D-06`).
- **FR-051** — When la cuenta abre un partido del listado y vuelve con "Volver a
  partidos", el sistema shall mostrar la misma página en la que estaba (`D-06`).
- **FR-052** — When el listado cambia por crear un partido, borrarlo o cambiarle la fecha,
  el sistema shall conservar el número de la página actual.
- **FR-053** — If la página actual es mayor que `P` después de un cambio del listado, then
  el sistema shall mostrar la página `P`.
- **FR-054** — When la cuenta cierra sesión, el sistema shall volver la página actual a 1
  (`D-10`).
- **FR-055** — When la cuenta cierra sesión, el sistema shall descartar la cantidad leída
  (`D-10`).
- **FR-055a** — When entra una cuenta después de otra en la misma pestaña, el sistema
  shall usar la cantidad guardada de la cuenta que entra, o 10 si no tiene o si su
  lectura falla (`FR-003`, `FR-046`).

### 7.6 Accesibilidad

- **FR-060** — El sistema shall dar a cada botón de número el nombre accesible "Página N",
  con `N` su número (`TC-020`).
- **FR-061** — El sistema shall exponer el botón de la página actual como la página actual
  (`aria-current="page"`) (`TC-020`).
- **FR-062** — El sistema shall dar a Anterior y Siguiente los nombres accesibles "Página
  anterior" y "Página siguiente" (`TC-020`).
- **FR-063** — El sistema shall asociar el rótulo "Resultados por página" al desplegable
  como su nombre accesible (`TC-020`).
- **FR-064** — El sistema shall not exponer "…" a los lectores de pantalla.
- **FR-065** — El sistema shall exponer el paginador como una región de navegación con el
  nombre accesible "Paginación" (`TC-020`).

### 7.7 Lo que no cambia

- **FR-070** — El listado de la solapa Jugadores shall seguir mostrando todos los jugadores
  que pasan sus filtros, sin paginador (`D-01`).
- **FR-071** — El paginador shall ser el mismo para `admin` y para `jugador` (`D-03`).

## 8. Non-functional requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-001 | Responsive | Con `P = 1`, `P = 5` y `P = 50`, a 360, 390, 391, 480, 481, 759, 760, 768, 900, 901, 1099, 1100 y 1200 px de ancho: la página no produce scroll horizontal (`scrollWidth === clientWidth`) y ningún elemento queda con el borde derecho fuera del viewport (`AGENTS.md`, Responsive por diseño). 759 / 760 son los dos lados del corte de `FR-017` y del `min-width: 760px` ya existente ([index.html:231](../../index.html#L231)); 390 / 391, los del `max-width: 390px` ([index.html:762](../../index.html#L762)); 480 / 481, los del `max-width: 480px` ([index.html:369](../../index.html#L369)); 900 / 901, los del `max-width: 900px` ([index.html:997](../../index.html#L997)); 1099 / 1100, los del corte de ancho de la aplicación ([index.html:850-852](../../index.html#L850-L852)); 768, la franja de tablet. Un `max-width: X` incluye a `X`, así que sus dos lados son `X` y `X + 1`. |
| NFR-002 | Responsive | A 360 y a 759 px, con el texto más largo posible ("Página 50 de 50", `N` = 500, `n` = 10), las dos flechas y el texto quedan en una sola fila. |
| NFR-003 | Responsive | A 760 y a 1200 px, con `P = 50` y `p = 4` (seis números y un "…", el caso más ancho de `FR-015`/`FR-016b`/`FR-016c`), Anterior, los números y Siguiente quedan en una sola fila. |
| NFR-004 | Accessibility | Cada número, Anterior, Siguiente (con texto o con flecha) y el desplegable miden al menos 48 px de alto, y cada número y cada flecha 48 × 48 px (`--touch-target-min` del design system, `tokens/spacing.css:26`; WCAG 2.5.5, Concept Note §6.5). |
| NFR-008 | Accessibility | Cada texto del paginador (`FR-011b`) tiene un contraste de al menos 4,5:1 contra el fondo sobre el que se dibuja, medido con el color computado en el navegador (`TC-021`). |
| NFR-005 | Persistence | Cambiar de página 10 veces seguidas produce 0 lecturas y 0 escrituras en Firestore y en el almacenamiento del navegador. Cambiar la cantidad una vez produce exactamente 1 escritura en la preferencia de la cuenta y ninguna en otro documento. |
| NFR-006 | Performance | El arranque lee la colección de preferencias exactamente 1 vez, como hoy (`orden-por-columnas` `NFR-002`). |
| NFR-007 | Correctness | Para todo `N` de 0 a 500 y toda `n` de `FR-004`, recorrer las páginas 1 a `P` muestra cada partido exactamente una vez y en el orden del listado. |

## 9. System behaviour & scenarios

> Cada escenario es una obligación de test (`AC-50`). Las variantes van debajo de su
> escenario con la etiqueta de su tipo.

### 9.1 Happy path scenarios

#### Scenario S-01 — Primera visita con 48 partidos (covers FR-001, FR-002, FR-003, FR-010, FR-010a, FR-010b, FR-010c, FR-011, FR-011b, FR-011c, FR-012, FR-012a, FR-012b, FR-013, FR-015, FR-016, FR-016a, FR-016b, FR-018, FR-018a, FR-018b, FR-021, FR-041, FR-050, NFR-008)

- **Given** una cuenta `jugador` sin cantidad guardada
- **And** 48 partidos guardados
- **When** abre la aplicación en una ventana de 1200 px
- **Then** el listado tiene exactamente 10 tarjetas, las de los 10 partidos más recientes
- **And** debajo, sobre el fondo, se lee "Mostrando 1–10 de 48 partidos"
- **And** se ven "Anterior" deshabilitado, los números 1, 2, 3, 4, 5 sin "…" (el hueco
  entre 3 y 5 es de una sola página, `FR-016b`) con el 1 marcado como actual en verde
  pálido, y "Siguiente" habilitado
- **And** el desplegable "Resultados por página" muestra 10

**Variants:**

- `S-01a [boundary]` — `N = 10`: una sola página; se ven el texto "Mostrando 1–10 de 10
  partidos" y el selector, sin Anterior, Siguiente ni números (`FR-019`).
- `S-01b [boundary]` — `N = 11`: dos páginas; la página 2 muestra 1 tarjeta y "Mostrando
  11–11 de 11 partidos".
- `S-01c [boundary]` — `N = 0`: el estado vacío de hoy y ningún paginador (`FR-020`).
- `S-01d [property]` — para todo `N` de 0 a 500 y toda `n`, la unión de las páginas es el
  listado completo, sin repetidos y en orden (`NFR-007`).
- `S-01e [failure]` — la cantidad guardada es 37, "25" (texto), 25.5, 100000 o falta: se
  usa 10 y la preferencia no se reescribe (`FR-042`, `TC-040`).
- `S-01f [boundary]` — una cuenta `admin` ve el mismo paginador (`FR-071`).
- `S-01g [boundary]` — `N = 1`: "Mostrando 1–1 de 1 partido", en singular (`FR-011a`).

#### Scenario S-02 — Pasar de página (covers FR-030 a FR-035, FR-013, FR-014)

- **Given** 48 partidos, 10 por página, en la página 1, con la vista al pie de la página
- **When** la cuenta toca "Siguiente"
- **Then** el listado muestra los partidos 11 a 20 y el texto dice "Mostrando 11–20 de 48
  partidos"
- **And** el 2 queda marcado como actual y "Anterior" se habilita
- **And** la vista sube al principio del listado y el foco queda en el listado
- **And** un lector de pantalla anuncia "Mostrando 11–20 de 48 partidos"

**Variants:**

- `S-02a [boundary]` — en la página 5 de 5, "Siguiente" está deshabilitado y tocarlo no
  hace nada (`FR-014`).
- `S-02b [boundary]` — tocar el número de la página actual no cambia nada ni mueve la
  vista.
- `S-02c [boundary]` — con `P = 25`, los números son: en la página 1, "1 2 3 … 25"; en la
  12, "1 … 11 12 13 … 25"; en la 25, "1 … 23 24 25"; en la 3, "1 2 3 4 … 25"; en la 4,
  "1 2 3 4 5 … 25" (`FR-015`, `FR-016b`, `FR-016c`).
- `S-02d [boundary]` — con `P = 5`, en la página 3 se ven los cinco números, sin "…".
- `S-02e [boundary]` — "Anterior" desde la página 2 lleva a la 1 y deshabilita "Anterior".

#### Scenario S-03 — Cambiar la cantidad (covers FR-036, FR-040, FR-043, FR-033 a FR-035)

- **Given** una cuenta con 48 partidos en la página 3, 10 por página
- **When** elige 25 en "Resultados por página"
- **Then** el listado muestra los partidos 1 a 25 y el texto "Mostrando 1–25 de 48
  partidos", con la página 1 actual
- **And** la cantidad 25 queda guardada en la preferencia de la cuenta, con una sola
  escritura (`NFR-005`)
- **And** el orden de Jugadores guardado no cambia (`FR-043`)

**Variants:**

- `S-03a [boundary]` — elegir 100 con 48 partidos deja una sola página (`FR-019`).
- `S-03b [failure]` — guardar falla: no aparece ningún aviso (`FR-045`), el listado sigue
  en 25 hasta recargar (`FR-045b`) y el error queda en la consola (`FR-045c`).
- `S-03c [boundary]` — la primera escritura del documento de una cuenta es la de la
  cantidad (cuenta que nunca guardó un orden): después, el orden de Jugadores sigue en su
  valor por defecto, Manual.

#### Scenario S-04 — La cantidad se recuerda (covers FR-041, FR-046, FR-050, NFR-006)

- **Given** una cuenta que eligió 50
- **When** recarga la página
- **Then** el listado arranca en la página 1 con 50 partidos por página y el desplegable
  en 50
- **And** el arranque lee la colección de preferencias una sola vez

**Variants:**

- `S-04a [failure]` — la lectura de la preferencia falla: se usa 10 y el orden de Jugadores
  cae a Manual, como hoy (`FR-046`).
- `S-04b [boundary]` — una cuenta con un documento anterior a esta feature, que sólo tiene
  el orden: se usa 10 y el orden de Jugadores se conserva.
- `S-04c [boundary]` — la misma cuenta entra desde otro dispositivo (otro navegador, sin
  nada en común con el primero): también ve 50.

#### Scenario S-05 — Volver de un partido (covers FR-051, FR-052, FR-053)

- **Given** 48 partidos, 10 por página, en la página 3
- **When** la cuenta abre un partido de esa página y toca "Volver a partidos"
- **Then** el listado vuelve a la página 3

**Variants:**

- `S-05a [boundary]` — el `admin` le cambia la fecha al partido abierto y lo mueve a otra
  página: al volver se ve la página 3, aunque el partido ya no esté en ella (`FR-052`).
- `S-05b [boundary]` — el `admin` crea un partido desde la página 3: se abre su detalle, y
  al volver se ve la página 3 (`FR-052`).
- `S-05c [boundary]` — con 41 partidos, en la página 5 (que tiene uno solo), el `admin`
  borra ese partido: se ve la página 4 (`FR-053`).
- `S-05d [boundary]` — recargar estando en la página 3 vuelve a la 1 (`FR-050`).

#### Scenario S-06 — Cambio de cuenta en la misma pestaña (covers FR-054, FR-055, FR-055a)

- **Given** una cuenta A con 25 por página, en la página 2
- **When** cierra sesión y entra una cuenta B que guardó 50
- **Then** B ve la página 1 con 50 por página: ni la página ni la cantidad de A, ni el
  valor por defecto

**Variants:**

- `S-06a [boundary]` — B no tiene cantidad guardada: ve 10, no 25.
- `S-06b [failure]` — la lectura de la preferencia de B falla: ve 10, no 25.

#### Scenario S-07 — Pantallas angostas (covers FR-012c, FR-017, NFR-001, NFR-002, NFR-003, NFR-004)

- **Given** 48 partidos, 10 por página, en la página 2
- **When** se abre la aplicación en una ventana de 360 px
- **Then** la fila de paso muestra la flecha izquierda, "Página 2 de 5" y la flecha
  derecha, sin números ni las palabras Anterior y Siguiente
- **And** el texto, la fila de paso y el selector entran sin scroll horizontal

**Variants:**

- `S-07a [boundary]` — a 759 px se ven las flechas y "Página 2 de 5"; a 760 px, Anterior,
  los números y Siguiente (`FR-017`, `FR-012b`, `FR-012c`, `FR-015`).
- `S-07b [boundary]` — con `N` = 500 y la página 50, "Página 50 de 50" y las dos flechas
  entran en la fila a 360 y a 759 px (`NFR-002`).
- `S-07c [boundary]` — con `P = 50` y `p = 4`, a 760 y 1200 px, la fila con seis números y
  un "…" entra en una línea (`NFR-003`).
- `S-07d [boundary]` — en cada ancho de `NFR-001`, con `P` = 1, 5 y 50, sin scroll
  horizontal ni bordes fuera (`NFR-001`).
- `S-07e [boundary]` — en la página 3 a 390 px, la ventana pasa a 844 px (girar el
  teléfono): se sigue viendo la página 3, ahora con números; y al volver a 390, con el
  texto compacto.

#### Scenario S-08 — Lo que lee un lector de pantalla (covers FR-060 a FR-065, NFR-004)

- **Given** 48 partidos, en la página 1, en la vista ancha
- **When** se inspeccionan los controles del paginador
- **Then** el paginador es una región de navegación llamada "Paginación", cada número se
  llama "Página N", el 1 está marcado como página actual, Anterior y Siguiente se llaman
  "Página anterior" y "Página siguiente", el desplegable se llama "Resultados por página"
  y el "…" no se expone
- **And** cada control mide al menos 48 px de alto, y cada número 48 × 48 px

**Variants:**

- `S-08a [boundary]` — en la vista angosta, las flechas se llaman "Página anterior" y
  "Página siguiente" y miden 48 × 48 px.

### 9.2 Edge cases

#### Scenario S-10 — El orden de Jugadores y la cantidad conviven (covers FR-043, FR-044, FR-070)

- **Given** una cuenta con 25 por página guardado
- **When** ordena el listado de Jugadores por Goles
- **And** recarga
- **Then** Jugadores sigue ordenado por Goles y Partidos sigue en 25 por página
- **And** el listado de Jugadores no tiene paginador

**Variants:**

- `S-10a [concurrency]` — dos pestañas de la misma cuenta con la versión nueva: la pestaña
  A guarda 50 y después la pestaña B guarda un orden; al recargar, la cantidad es 50 y el
  orden es el de B (`FR-044`).
- `S-10b [concurrency]` — una pestaña con la versión anterior guarda un orden después de
  que otra guardó 50: la cantidad se pierde y la versión nueva lee 10. Es el riesgo
  aceptado de `D-04`: `FR-044` rige para la versión nueva, no para código ya publicado. El
  test simula la pestaña vieja escribiendo el documento como lo hace hoy
  `window.preferenciaDeOrden.guardar` ([index.html:1561-1565](../../index.html#L1561-L1565))
  y verifica que la versión nueva lee 10 sin romperse.

### 9.3 Failure / unwanted-behaviour scenarios

#### Scenario S-09 — Nadie toca la cantidad de otra cuenta (covers TC-002, `CWE-862`/`-863`/`-639` de §4.5)

- **Given** las reglas de staging y una cuenta `jugador` y una `admin`
- **When** la cuenta `jugador` intenta escribir una cantidad en la preferencia de la cuenta
  `admin`
- **Then** la escritura es rechazada y la preferencia del `admin` no cambia
- **And** el caso es nuevo en `tests/reglas.test.js`, con el ID `paginado/S-09`, y escribe
  la cantidad tal como la guarda la implementación: los casos `orden/S-20*` existentes
  escriben sólo el orden y no cuentan para este escenario

**Variants:**

- `S-09a [boundary]` — cada cuenta escribe y lee su propia cantidad.
- `S-09b [failure]` — una cuenta sin claim `rol` no lee ni escribe su propia cantidad.

## 10. Data model & external contracts

### 10.1 Domain entities (conceptual)

| Entity | Purpose | Key attributes (conceptual) | Lifecycle |
|---|---|---|---|
| Preferencia de la cuenta (existente, `orden-por-columnas`) | Lo que cada cuenta eligió para ver sus listados | el orden de Jugadores (existente); **la cantidad de partidos por página (nuevo)** | Se crea con la primera escritura de cualquiera de los dos; nunca se borra |

No se introduce ninguna entidad nueva: se agrega un atributo a una existente, así que el
diagrama entidad-relación no es obligatorio (`MD-24`). Cómo se guarda el atributo dentro
del documento lo decide el Plan (§17).

### 10.2 External APIs / events the feature consumes

| Source | Contract | Direction | Notes |
|---|---|---|---|
| Firestore `preferenciasOrden/{uid}` | La regla vigente: lee y escribe sólo la propia cuenta, con rol `admin` o `jugador` | inbound / outbound | Sin cambios de reglas (`TC-002`) |
| Firestore `data/partidos` | Sin cambios | inbound | `D-05` |

### 10.3 External APIs / events the feature exposes

Ninguno.

## 11. Acceptance criteria

### 11.1 Functional acceptance

- **AC-01** — `S-01` a `S-05` y sus variantes pasan (covers every FR from FR-001 to
  FR-053, including FR-010a, FR-010b, FR-010c, FR-011a, FR-011b, FR-011c, FR-012a,
  FR-012b, FR-016a, FR-016b, FR-016c, FR-018a, FR-018b, FR-045b, FR-045c; and FR-071).
- **AC-02** — `S-06` y sus variantes pasan (covers FR-054, FR-055, FR-055a).
- **AC-03** — `S-08` pasa (covers FR-060 a FR-065).
- **AC-04** — `S-10` pasa y el listado de Jugadores no tiene paginador (covers FR-070,
  FR-043, FR-044).

### 11.2 Non-functional acceptance

- **AC-10** — `NFR-001` a `NFR-003` verificados por escenarios de `tests/layout.test.js`
  (`S-07`, `S-07a` a `S-07e`), cada uno visto fallar una vez (`TC-030`).
- **AC-11** — `NFR-004` verificado midiendo los controles en el navegador (`S-08`,
  `S-08a`).
- **AC-14** — `NFR-008` verificado calculando en el navegador el contraste entre el color
  computado de cada texto del paginador y el de su fondo (`S-01`).
- **AC-12** — `NFR-005` y `NFR-006` verificados contando lecturas y escrituras en un test.
- **AC-13** — `NFR-007` verificado por un test de propiedad sobre la función que corta
  (`S-01d`).

### 11.3 Constraint compliance

- **AC-15** — `TC-001`: el diff no agrega archivos a la aplicación ni dependencias
  (revisión del diff).
- **AC-16** — `TC-002`, `TC-003`: un test sobre las líneas que la rama agrega a
  `index.html` (el diff contra `main`), sin contar comentarios, que no encuentra
  localStorage, sessionStorage, IndexedDB ni un `collection(` nuevo; más `S-09` contra
  staging. Se acota al diff porque `index.html` ya nombra `localStorage` en dos
  comentarios ([index.html:1580](../../index.html#L1580),
  [index.html:2300](../../index.html#L2300)).
- **AC-17** — `TC-010`: el conteo de `NFR-006`.
- **AC-18** — `TC-011`: `orden/TC-013` sigue pasando sin cambios.
- **AC-19** — `TC-012`: un test que verifica que `matches` no cambia de contenido ni de
  orden después de cambiar de página y de cantidad.
- **AC-20** — `TC-013`: el diff no toca las funciones del motor (revisión del diff;
  `node tests/motor.test.js` pasa).
- **AC-21** — `TC-020`: `S-08`. `TC-021`: `AC-14`.
- **AC-22** — `TC-030`: cada escenario nuevo de `tests/layout.test.js` registrado como
  visto fallar en el Plan.
- **AC-23** — `TC-031`: un test de navegador que lee el estilo computado y verifica, con
  una aserción por requisito: `FR-011b` (color de los textos = `--slate`), `FR-011c`
  (`font-variant-numeric: tabular-nums` en cada número), `FR-012b` (Anterior y Siguiente
  con fondo `--chalk`, borde de 1 px `--ink`, radio 24 px, alto ≥ 48 px, letra 16 px de
  peso 600), `FR-012c` (las flechas de 48 × 48 px, redondas), `FR-016` (los números
  redondos de 48 × 48 px con borde `--ink`), `FR-016a` (fondo `--pitch-pale` y texto
  `--pitch-deep` en la actual), `FR-018b` (alto ≥ 48 px del desplegable) y `FR-021`
  (ningún control con `--pitch`). Lo que el test no cubre (que no haya ningún color,
  radio o sombra fuera del design system en el CSS nuevo) lo verifica la revisión del
  diff contra `.claude/skills/football-app-design/`.
- **AC-25** — `TC-040`: `S-01e`.
- **AC-26** — `TC-041`: un test que inyecta una cantidad con marcado en la preferencia y
  verifica que no llega al HTML.

### 11.4 Negative / safety acceptance

- **AC-30** — `S-09` y sus variantes pasan contra staging con `REGLAS_STRICT=1`.

### 11.5 Test & traceability obligations

> **Convención de binding.** Todo test que satisfaga un ID de esta Spec lo lleva en forma
> canónica con guion dentro de un string literal: el nombre del caso, o el campo `spec:` de
> un escenario de `layout.test.js` (`AGENTS.md` → Tests). Nunca en un comentario. El ID
> lleva el prefijo de la feature, `paginado/` (`paginado/S-09`, `paginado/NFR-002`), como
> el resto del repositorio (`puestos/S-09` en `tests/puestos.test.js:447`, `orden/S-20` en
> `tests/reglas.test.js`): los IDs sin prefijo ya existen en tests de otras features, así
> que el gate `T-N.D8` del Plan busca con el prefijo. Los
> requisitos partidos en `FR-NNN` y `FR-NNNb`/`c` se verifican cada uno con su propia
> aserción, cuyo mensaje de falla nombra el ID.

- **AC-50** — Every scenario in §9 — including every enumerated variant (`S-NNa`, `S-NNb`, …) — has at least one runnable test referenced in the Plan's §12.1 *Scenario Traceability Matrix*, with the scenario or variant ID embedded via a **structurally-anchored** binding (a string literal in the test case name or in a `spec:` field — *not* in a comment or docstring; those false-match the `T-N.D8` grep gate). The §16 *AC coverage* matrix should also cite the scenarios or scenario ranges each `AC-*` aggregates — this half is **reviewer-checked, not mechanically gated**. Additionally, every scenario heading in §9 is followed by either a `Variants:` block enumerating its shifts or the explicit `Variants: none — single-path scenario` declaration. Mechanically enforced by Plan `T-N.D8` **and** `T-N.D8b`.
- **AC-51** — Every NFR in §8 with a quantified target has a measurement test referenced in the Plan's §12, with the NFR ID embedded similarly.
- **AC-52** — Every TC in §4 has a §11.3 compliance check AND a corresponding entry in the Plan's §12 (a runnable verification with the TC ID embedded, or the named reviewer / review checklist for non-mechanical TCs). Mechanically gated by Plan `T-N.D10` **and** `T-N.D10b`.
- **AC-53** — The change has at least one `IMP-*` row in the Plan's §12.2 *Impact Traceability* matrix for every materially-affected scope (`code` / `system` / `business` / `external`), at feature granularity. Mechanically gated by Plan `T-N.D15`.
- **AC-54** — Every NFR in §8 with a quantified target has at least one `OBS-*` row in the Plan's §11 *Observability*, with the NFR ID in its *Binds to* column. The application emits no telemetry (Concept Note §12), so each `OBS-*` row names the CI test that measures its NFR. Mechanically gated by Plan `T-N.D16`.
- **AC-55** — Every direct and transitive dependency in the branch's committed lockfile passes a current-advisory-DB check with no unwaived advisory. The repository versions no lockfile (`AGENTS.md` → Dependencias), so the Plan declares `Supply-chain: none — <reason>` in §5 and this AC is satisfied vacuously. Mechanically gated by Plan `T-N.D20`.

## 12. Success metrics

La aplicación no registra uso (Concept Note §12). Las señales se comprueban a mano o con
los tests de §11:

| Metric | Target | Measurement |
|---|---|---|
| Primera vista acotada | Con más de 10 partidos, la solapa abre con exactamente 10 tarjetas | `S-01` |
| Cantidad recordada | Una cuenta que eligió 50 ve 50 al recargar o desde otro dispositivo | `S-04` |
| Sin partidos perdidos | Recorrer todas las páginas muestra cada partido una vez | `S-01d` |

## 13. Dependencies

- **Upstream services / specs:** `001-organizacion-partidos` (el listado);
  `orden-por-columnas` (la preferencia por cuenta, `TC-014`, `TC-015`, `NFR-002`, `FR-046`);
  `editar-fecha-partido` (`FR-042`, `FR-050`: el lugar de un partido tras cambiar su fecha
  y el desempate estable); `ocultar-puntajes` (`FR-018`: el precedente de reiniciar un
  estado de pantalla al cerrar sesión, `D-10`); `rol-en-el-token`
  (`contracts/firestore-rules.md`).
- **Internal modules / teams:** ninguno más allá de `index.html`.
- **Feature flags / config:** ninguno.
- **Third-party APIs:** Firestore, sin cambios de reglas.

## 14. Assumptions

- **A-01** — La lista de partidos no se actualiza sola cuando otra cuenta la cambia: en
  `index.html` no hay `onSnapshot` ni `setInterval` (búsqueda del 2026-11-30). Los cambios
  de otra cuenta aparecen al recargar, que vuelve a la página 1 (`FR-050`). Si la
  aplicación pasa a escuchar cambios en vivo, `FR-052` y `FR-053` deben revisarse.
- **A-02** — Un grupo tiene hasta ~500 partidos (`AGENTS.md`, Volumen esperado). Con 10 por
  página son hasta 50 páginas; `NFR-002` y `NFR-003` se miden con ese techo.
- **A-03** — La lectura de la preferencia de orden ignora las claves que no conoce
  (`normalizarPreferenciaOrden`, [index.html:2874-2886](../../index.html#L2874-L2886)): una
  pestaña con la versión anterior que lea un documento con la cantidad no se rompe.
- **A-04** — Crear un partido abre su detalle directamente
  ([index.html:8276-8281](../../index.html#L8276-L8281)); la cuenta vuelve al listado con
  "Volver a partidos" (`S-05b`).

## 15. Risks

| Risk | Severity | Likelihood | Spec-level mitigation |
|---|---|---|---|
| Guardar una preferencia borra la otra | Med | High si no se cuida | `FR-043`, `FR-044`, `S-03`, `S-03c`, `S-10`, `S-10a` |
| Una pestaña con la versión anterior borra la cantidad | Low | Low | Aceptado (`D-04`); `S-10b` lo documenta |
| La fila angosta no entra a 360 px con "Página 50 de 50" | Low | Low — con flechas de 48 px, unos 230 px de 328 | `NFR-002`, `S-07b` |
| La fila ancha no entra justo por encima del corte | Med | Low — unos 612 px de 728 a 760 px | `NFR-003`, `S-07c`; el corte de 760 px se mueve en una revisión de esta Spec si la medida falla |
| La página o la cantidad pasan de una cuenta a otra | Med | Med | `FR-054`, `FR-055`, `FR-055a`, `S-06` |
| Al volver tras cambiar la fecha, el partido no está en la página | Low | Med | Elegido así por el owner (`FR-052`); `S-05a` lo fija |
| Al volver tras crear un partido, el partido nuevo (casi siempre el más reciente) está en la página 1 y no en la que se ve | Low | Med | Consecuencia de `FR-052`, igual que con la fecha; `S-05b` lo fija |
| Después de pasar de página con el teclado, volver al paginador obliga a pasar por los controles del listado (para `admin`, un botón de borrar por tarjeta, hasta 100) | Low | Med | Aceptado: es lo que eligió el owner en `OPEN-Q-08` del Concept; `FR-065` permite saltar a la región "Paginación" con un lector de pantalla |
| Escenarios existentes de `tests/layout.test.js` dejan de ver tarjetas | Low | Low — usan 5 partidos | El Plan corre `node tests/layout.test.js` completo en la rama |

## 16. Open questions

| ID | Question | Owner | Target stage | Notes |
|---|---|---|---|---|
| OPEN-Q-01 | ¿Cómo se guarda la cantidad dentro del documento: como una clave más del paquete JSON de `value`, o como un campo propio? Dentro de `value`, `FR-044` y `S-10a` exigen leer el documento antes de cada escritura del orden, porque `guardar` reemplaza el documento entero ([index.html:1564](../../index.html#L1564)). Como campo propio, exigen que `guardar` escriba sin reemplazar el resto y que `leer()`, que hoy devuelve sólo `value` ([index.html:1558](../../index.html#L1558)), devuelva también el campo nuevo, dentro del bloque (`TC-011`) | Lucas Manoukian | Implementation Plan | `D-04`, `TC-011`, Concept Note §6.5 |
| OPEN-Q-02 | *Resuelta en esta Spec (crítica independiente, hallazgo 10):* `S-09` exige un caso nuevo en `tests/reglas.test.js`, con el ID `paginado/S-09`; los `orden/S-20*` no cuentan | — | — | — |

## 17. Handoff to the Implementation Plan

- **Plan must respect (no relitigation):** every FR-* (§7), every NFR-* (§8), every TC-*
  (§4), every AC-* (§11 — including `AC-50` a `AC-55` in §11.5), and every Concept Note
  constraint inherited in §3.3.
- **Plan has freedom over:** la forma de guardar la cantidad dentro del documento
  (`OPEN-Q-01`); si amplía o no la interfaz `window.preferenciaDeOrden` (dentro de
  `TC-011`; si la amplía, lo declara contra `orden-por-columnas` `TD-02`); los nombres de
  funciones y clases; cómo se arma el anuncio de `FR-035`; el orden de las ramas.
- **Plan must resolve:** OPEN-Q-01.
- **Para el Plan:** `clearRenderedState`
  ([index.html:8476-8500](../../index.html#L8476-L8500)) es donde entra
  `FR-054`/`FR-055`/`FR-055a`.
  `tests/harness.js` recorta declaraciones de `index.html` por nombre (`AGENTS.md` →
  Estilo): una función nueva que se quiera probar en `node` va a su lista. La maqueta
  aprobada por el owner (§18) es una referencia visual, no código a copiar.
- **Deuda de verificación heredada (`MD-26`):** ningún `[UNVERIFIED]`. El corte de
  760 px es `[INFERRED]` (§3.3): sale de la medida del crítico en un armado aislado (no
  en `index.html`) más una cuenta del autor; `NFR-002` y `NFR-003` lo confirman o lo
  tiran en el primer escenario de `tests/layout.test.js`.

## 18. Change log

| Date | Author | Change |
|---|---|---|
| 2026-11-30 | Lucas Manoukian (claude-opus-5-5) | Initial draft. Resuelve `OPEN-Q-01` a `OPEN-Q-08` del Concept Note con respuestas del owner del mismo día (§3.3); `OPEN-Q-07` y el corte de 600 px, elegidos por el autor. La ubicación del paginador sobre el fondo, sin tarjeta, se eligió sobre una maqueta interactiva (artefacto privado del owner, "Paginado de partidos"). Self-critique: skipped (first-run baseline). |
| 2026-11-30 | Lucas Manoukian (claude-opus-5-5) | Autocrítica contra la rúbrica, mismo modelo que el autor. 🔴 resueltos: cinco FR compuestos partidos en una obligación por línea (`FR-011b`, `FR-012b`, `FR-016a`, `FR-016c`, `FR-018b`, `FR-045b`, `FR-045c`); `S-01` decía "1 2 3 … 5" con 5 páginas, contra la propia regla de `FR-016b` (un hueco de una página muestra la página): pasa a "1 2 3 4 5", y los demás ejemplos de números se recalcularon a mano contra `FR-015`/`FR-016b`/`FR-016c`. 🟡 resueltos: `TC-032` repetía una convención de `AGENTS.md` y no es un TC; se retiró junto con `AC-24` y la convención queda en §11.5; `FR-035` no tenía el mismo disparador que `FR-033`/`FR-034` y se habría anunciado también al corregir la página sin acción de la cuenta; `S-10b` contradecía `FR-044`: se aclara que `FR-044` rige para la versión nueva y cómo se simula la vieja; `FR-044` no decía qué pasa con dos pestañas de la misma cuenta, y `S-10a` lo exigía: ahora lo dice. 🔵 resueltos: el estado vacío empieza en `index.html:7585`, no en 7584; la colisión entre el `FR-046` de esta Spec y el de `orden-por-columnas` queda aclarada en la declaración de ampliación; "the sistema" en `FR-043`/`FR-044`. Self-critique: passed (2🔴 / 4🟡 / 3🔵). |
| 2026-11-30 | Lucas Manoukian (claude-opus-5-5) | Enmiendas desde la crítica independiente [`PAGINADO_PARTIDOS_SPEC_CRITIQUE_2026-11-30_sonnet-5-5.md`](./PAGINADO_PARTIDOS_SPEC_CRITIQUE_2026-11-30_sonnet-5-5.md) (CHANGES REQUESTED, 2🔴 / 11🟡 / 7🔵), cada hallazgo verificado contra el código o el design system antes de aplicarlo; los veinte se confirmaron. 🔴 1: la cita a `007` `FR-003`/`FR-004` no habla de cerrar sesión (`docs/007-permisos-por-usuario/spec.md:95-96`); se reemplaza por `ocultar-puntajes` `FR-018` y el comentario de `index.html:8470-8473`, y `D-10` queda marcada como inferida (§3.3, §13). 🔴 5: con la geometría fija de `Button` (`Button.jsx:60-66`, 48 px, 600 16/24) la fila angosta no entraba a 360 px; el owner eligió flechas (`IconButton`) en la vista angosta (`FR-012c`), y la maqueta, que usaba botones más chicos que el design system, se corrigió. 🟡 2: el corte pasa de 600 a 760 px, un corte que la app ya usa, marcado `[INFERRED]` con su cuenta. 🟡 3: `TC-021` y `NFR-008` de contraste (WCAG 1.4.3 verificado en w3.org el mismo día); los textos pasan a `--slate`. 🟡 6: 48 px en todos los controles (`--touch-target-min`), sin excepción al design system (`TC-031` reescrito). 🟡 7: `NFR-001` suma 390, 479/480, 759/760 y 899/900, cada uno con su línea de `index.html`. 🟡 9: `FR-010a` a `FR-010c` fijan la disposición. 🟡 10: `OPEN-Q-02` se cierra en la Spec (`S-09` exige un caso nuevo). 🟡 11: en `S-06` la cuenta B guardó 50. 🟡 12: `AC-23` nombra qué se mide para cada FR de apariencia; `AC-01` enumera los FR con sufijo y suma `FR-071`; `US-05` y `US-06` nuevas. 🟡 13: `FR-011c`, dígitos tabulares en todos los números. 🟡 15: `FR-012`, `FR-018` y `FR-055` partidos (`FR-012a`, `FR-018a`, `FR-055a`). 🟡 18: prefijo `paginado/` en el binding (§11.5). 🔵 4: rangos `2950-2957` y `8476-8500`. 🔵 8: `OPEN-Q-01` dice qué exige cada opción. 🔵 14: `FR-011a` singular con `S-01g`; `S-07e` (girar el teléfono); riesgo de crear y volver en §15. 🔵 16: "shall not"; `S-04` partido con `S-04c`; el orden de `S-09`/`S-10` se deja como está, porque cada uno está en la subsección que le corresponde. 🔵 17: `AC-16` acotado al diff sin comentarios. 🔵 19: §1 nombra `Roadmap.md:89`. 🔵 20: `FR-065` (región "Paginación"); el costo de foco queda como riesgo aceptado en §15. Self-critique: skipped (enmienda desde una crítica independiente ya hecha). |
| 2026-11-30 | Lucas Manoukian (claude-opus-5-5) | Enmienda al derivar el Implementation Plan. `NFR-001` medía 479/480, 899/900 y sólo 390 para los cortes `max-width`, pero un `max-width: X` incluye a `X`: sus dos lados son `X` y `X + 1` (como ya hace `ANCHOS` en `tests/layout.test.js:45`, con 479 y 481). Pasa a 390/391, 480/481 y 900/901. `OPEN-Q-01` se resuelve en el Plan (`TD-02`). Self-critique: skipped (enmienda puntual). |

---

*This Spec defines what the system shall do, how it shall behave, and which
solutions are admissible. Concrete implementation choices (module layout,
file paths, design patterns, library picks within TC-* limits) live in the
Implementation Plan. Motivation and decision rationale live in
[PAGINADO_PARTIDOS_CONCEPT.md](./PAGINADO_PARTIDOS_CONCEPT.md).*
