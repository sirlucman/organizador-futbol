#!/usr/bin/env node
/* Tests de "Paginado del listado de partidos". Se corren con:
 *
 *     node tests/paginado.test.js
 *
 * Cubren la parte que NO necesita un navegador (Implementation Plan TD-14): las funciones puras
 * que deciden qué se ve —el rango de una página, los números del paginador, el texto
 * "Mostrando…", la cantidad leída de la preferencia— y el bloque `window.preferenciaDeOrden`
 * contra un almacén falso compartido, que es donde se prueban las dos pestañas de S-10a y S-10b.
 * Lo que se ve en pantalla vive en tests/layout.test.js (escenarios `paginado-*`); las reglas de
 * Firestore, en tests/reglas.test.js.
 *
 * Cada caso lleva su identificador de la Spec en el TÍTULO, entre comillas, con guion y con el
 * prefijo de la feature ("paginado/S-02c"): es la convención de binding de AGENTS.md, y los gates
 * del Implementation Plan (T-2.D8, T-2.D9) lo buscan con grep.
 */
const fs = require('fs');
const path = require('path');
const { extraer } = require('./harness');

const INDEX = path.join(__dirname, '..', 'index.html');
const src = fs.readFileSync(INDEX, 'utf8');

const DECLARACIONES = [
  'OPCIONES_POR_PAGINA', 'normalizarPartidosPorPagina', 'rangoDePagina', 'numerosDePagina', 'textoMostrando',
];
const P = new Function(`${DECLARACIONES.map(n => extraer(src, n)).join('\n\n')}\nreturn { ${DECLARACIONES.join(', ')} };`)();

/* ---------- helpers de aserción (mismos que orden.test.js) ---------- */
class FalloAssert extends Error {}
const fallar = msg => { throw new FalloAssert(msg); };
const ok = (cond, msg) => { if (!cond) fallar(msg); };
const eq = (actual, esperado, msg) => {
  const a = JSON.stringify(actual), e = JSON.stringify(esperado);
  if (a !== e) fallar(`${msg}\n      esperado: ${e}\n      obtenido: ${a}`);
};

let pasaron = 0;
const fallos = [];
async function prueba(titulo, fn) {
  try { await fn(); pasaron++; console.log(`  \x1b[32m✓\x1b[0m ${titulo}`); }
  catch (e) {
    fallos.push({ titulo, error: e });
    console.log(`  \x1b[31m✗\x1b[0m ${titulo}`);
    console.log(`      ${e.message.split('\n').join('\n      ')}`);
  }
}

/* Las páginas de un listado de `total` elementos, recorridas de la 1 a la última, como las corta
   `renderMatchList`: `slice(desde − 1, hasta)` sobre la copia ordenada. */
function recorrer(total, porPagina) {
  const lista = Array.from({ length: total }, (_, i) => i);
  const { paginas } = P.rangoDePagina(total, porPagina, 1);
  const visto = [];
  for (let p = 1; p <= paginas; p++) {
    const r = P.rangoDePagina(total, porPagina, p);
    visto.push(...lista.slice(Math.max(r.desde - 1, 0), r.hasta));
  }
  return { lista, visto, paginas };
}

/* ---------- el bloque de preferencia, recortado de index.html (TD-15) ----------
   `extraer` sólo reconoce `function`, `const` y `let`, y el bloque es una asignación a `window`:
   se recorta como lo hace `bloqueDePreferencia` en tests/orden.test.js y se evalúa el texto real,
   para no probar una copia. */
function textoDelBloque() {
  const desde = src.indexOf('window.preferenciaDeOrden = {');
  const hasta = src.indexOf('\n  };', desde);
  if (desde < 0 || hasta < desde) throw new Error('no se encuentra el bloque window.preferenciaDeOrden en index.html');
  return src.slice(desde, hasta + '\n  };'.length);
}
const BLOQUE = textoDelBloque();

/* Un almacén falso con la semántica de Firestore: `set` sin opciones reemplaza el documento entero
   y con `{ merge: true }` toca sólo los campos que trae. Lo comparten todas las pestañas. */
function almacenFalso() {
  const docs = new Map();
  const almacen = {
    lecturas: 0, escrituras: 0, fallar: false,
    sembrar: (uid, datos) => docs.set(uid, { ...datos }),
    leer: uid => docs.get(uid),
    ref: uid => ({
      get: async () => {
        almacen.lecturas++;
        if (almacen.fallar) throw new Error('no se pudo leer');
        const d = docs.get(uid);
        return d ? { exists: true, data: () => ({ ...d }) } : { exists: false, data: () => ({}) };
      },
      set: async (obj, opciones) => {
        if (almacen.fallar) throw new Error('no se pudo guardar');
        almacen.escrituras++;
        docs.set(uid, opciones && opciones.merge ? { ...(docs.get(uid) || {}), ...obj } : { ...obj });
      },
    }),
  };
  return almacen;
}
/* Una pestaña: su propio `window`, con el bloque evaluado sobre el `db` y el `auth` compartidos. */
function pestania(almacen, uid) {
  const ventana = {};
  const db = { collection: col => ({ doc: id => { if (col !== 'preferenciasOrden') throw new Error(`colección inesperada: ${col}`); return almacen.ref(id); } }) };
  const auth = { currentUser: { uid } };
  const consola = { error: () => {} };
  new Function('window', 'db', 'auth', 'console', BLOQUE)(ventana, db, auth, consola);
  return ventana;
}
const ORDEN_A = JSON.stringify({ modo: 'goles_desc', ordenManual: [] });
const ORDEN_B = JSON.stringify({ modo: 'pj_desc', ordenManual: [] });

async function main() {
  console.log('\n\x1b[1mEL CORTE\x1b[0m — qué partidos caen en cada página\n');

  await prueba('paginado/S-01d: para todo N de 0 a 500 y toda cantidad, la unión de las páginas es el listado completo, sin repetidos y en orden', () => {
    const malos = [];
    for (const n of P.OPCIONES_POR_PAGINA) {
      for (let total = 0; total <= 500; total++) {
        const { lista, visto } = recorrer(total, n);
        if (JSON.stringify(visto) !== JSON.stringify(lista)) malos.push(`N=${total}, n=${n}`);
      }
    }
    eq(malos.slice(0, 5), [], 'combinaciones donde recorrer las páginas no da el listado (S-01d)');
  });

  await prueba('paginado/NFR-007: recorrer las páginas 1 a P muestra cada partido exactamente una vez y en el orden del listado', () => {
    for (const n of P.OPCIONES_POR_PAGINA) {
      for (let total = 0; total <= 500; total++) {
        const { lista, visto, paginas } = recorrer(total, n);
        const veces = new Map();
        visto.forEach(x => veces.set(x, (veces.get(x) || 0) + 1));
        const repetidos = [...veces].filter(([, k]) => k > 1).map(([x]) => x);
        const faltan = lista.filter(x => !veces.has(x));
        if (repetidos.length || faltan.length) fallar(`N=${total}, n=${n}: repetidos ${JSON.stringify(repetidos.slice(0, 3))}, faltantes ${JSON.stringify(faltan.slice(0, 3))} (NFR-007)`);
        for (let i = 1; i < visto.length; i++) if (visto[i] < visto[i - 1]) fallar(`N=${total}, n=${n}: el partido ${visto[i]} aparece después del ${visto[i - 1]} (NFR-007)`);
        eq(paginas, Math.max(1, Math.ceil(total / n)), `N=${total}, n=${n}: cantidad de páginas (NFR-007)`);
      }
    }
  });

  await prueba('paginado/S-01: con 48 partidos y 10 por página, la página 1 va del 1 al 10 y hay 5 páginas', () => {
    eq(P.rangoDePagina(48, 10, 1), { pagina: 1, paginas: 5, desde: 1, hasta: 10 }, 'la página 1 (FR-002)');
    eq(P.rangoDePagina(48, 10, 5), { pagina: 5, paginas: 5, desde: 41, hasta: 48 }, 'la última, incompleta (FR-002)');
    eq(P.rangoDePagina(11, 10, 2), { pagina: 2, paginas: 2, desde: 11, hasta: 11 }, 'S-01b: la página 2 de 11 tiene un solo partido (FR-002)');
    eq(P.rangoDePagina(0, 10, 1), { pagina: 1, paginas: 1, desde: 0, hasta: 0 }, 'sin partidos: una página vacía');
  });

  await prueba('paginado/S-05c: si la página actual dejó de existir, el rango la acota a la última', () => {
    eq(P.rangoDePagina(40, 10, 5).pagina, 4, 'con 40 partidos la página 5 ya no existe (FR-053)');
    eq(P.rangoDePagina(48, 10, 0).pagina, 1, 'una página menor que 1 va a la 1');
    eq(P.rangoDePagina(48, 10, 99).pagina, 5, 'una página mayor que P va a P (FR-053)');
  });

  console.log('\n\x1b[1mLOS NÚMEROS\x1b[0m — qué botones de página se ven\n');

  const comoTexto = arr => arr.join(' ');

  await prueba('paginado/S-02c: con 25 páginas, los números en la 1, la 12, la 25, la 3 y la 4', () => {
    eq(comoTexto(P.numerosDePagina(1, 25)), '1 2 3 … 25', 'en la página 1 (FR-015, FR-016c)');
    eq(comoTexto(P.numerosDePagina(12, 25)), '1 … 11 12 13 … 25', 'en la página 12 (FR-015, FR-016c)');
    eq(comoTexto(P.numerosDePagina(25, 25)), '1 … 23 24 25', 'en la página 25 (FR-015, FR-016c)');
    eq(comoTexto(P.numerosDePagina(3, 25)), '1 2 3 4 … 25', 'en la página 3 (FR-015)');
    eq(comoTexto(P.numerosDePagina(4, 25)), '1 2 3 4 5 … 25', 'en la página 4: el hueco de una sola página (el 2) se muestra (FR-016b)');
  });

  await prueba('paginado/S-02d: con 5 páginas, en la 3 se ven los cinco números sin "…"', () => {
    eq(comoTexto(P.numerosDePagina(3, 5)), '1 2 3 4 5', 'en la página 3 de 5 (FR-015, FR-016b)');
    eq(comoTexto(P.numerosDePagina(1, 5)), '1 2 3 4 5', 'en la página 1 de 5 (S-01): el hueco entre 3 y 5 es una sola página (FR-016b)');
    eq(comoTexto(P.numerosDePagina(1, 2)), '1 2', 'con 2 páginas (FR-015)');
    eq(comoTexto(P.numerosDePagina(4, 50)), '1 2 3 4 5 … 50', 'con 50 páginas, en la 4: seis números y un "…" (NFR-003)');
  });

  console.log('\n\x1b[1mEL TEXTO\x1b[0m — "Mostrando…"\n');

  await prueba('paginado/S-01g: el texto de "Mostrando…", en plural y con un solo partido en singular', () => {
    eq(P.textoMostrando(11, 20, 48), 'Mostrando 11–20 de 48 partidos', 'plural (FR-011)');
    eq(P.textoMostrando(11, 11, 11), 'Mostrando 11–11 de 11 partidos', 'un solo partido en la página, pero 11 en total (FR-011)');
    eq(P.textoMostrando(1, 1, 1), 'Mostrando 1–1 de 1 partido', 'singular (FR-011a)');
  });

  console.log('\n\x1b[1mLA CANTIDAD\x1b[0m — lo leído de la preferencia\n');

  await prueba('paginado/S-01e: una cantidad guardada que no es exactamente 10, 25, 50 o 100 vale 10', () => {
    eq(P.OPCIONES_POR_PAGINA, [10, 25, 50, 100], 'las cuatro cantidades, en orden (FR-004)');
    [10, 25, 50, 100].forEach(n => eq(P.normalizarPartidosPorPagina(n), n, `la cantidad ${n} se respeta (FR-041)`));
    [37, '25', 25.5, 100000, undefined, null, 0, -10, NaN, true, {}, []].forEach(crudo =>
      eq(P.normalizarPartidosPorPagina(crudo), 10, `${JSON.stringify(crudo) === undefined ? String(crudo) : JSON.stringify(crudo)} vale 10 (FR-042)`));
  });

  await prueba('paginado/TC-040: la cantidad se acepta sólo si es exactamente uno de los cuatro números', () => {
    eq(P.normalizarPartidosPorPagina('100'), 10, 'un texto con un número válido no es el número (TC-040)');
    eq(P.normalizarPartidosPorPagina(new Number(25)), 10, 'un objeto Number no es el número (TC-040)');
    eq(P.normalizarPartidosPorPagina(10.0000001), 10, 'casi 10 se descarta y da el valor por defecto (TC-040)');
    eq(P.normalizarPartidosPorPagina(50.0000001), 10, 'casi 50 no es 50 (TC-040)');
  });

  await prueba('paginado/TC-041: una cantidad con marcado nunca sale de la normalización', () => {
    const marcado = '<img src=x onerror="window.__xss=1">';
    eq(P.normalizarPartidosPorPagina(marcado), 10, 'el marcado se descarta (TC-041)');
    eq(P.normalizarPartidosPorPagina(`25${marcado}`), 10, 'un número con marcado pegado se descarta (TC-041)');
  });

  console.log('\n\x1b[1mLA FUENTE\x1b[0m — lo que sólo se prueba leyendo index.html\n');

  await prueba('paginado/TC-012: renderMatchList corta una copia ordenada, sin tocar el arreglo de partidos', () => {
    const cuerpo = extraer(src, 'renderMatchList');
    ok(cuerpo.includes('[...matches].sort('), 'renderMatchList ordena una copia de matches (TC-012)');
    ['matches.sort(', 'matches.splice(', 'matches.reverse(', 'matches.length = ', 'matches = '].forEach(t =>
      ok(!cuerpo.includes(t), `renderMatchList no contiene ${JSON.stringify(t)} (TC-012)`));
  });

  console.log('\n\x1b[1mLAS DOS PREFERENCIAS\x1b[0m — el bloque window.preferenciaDeOrden contra un almacén compartido\n');

  await prueba('paginado/S-10a: dos pestañas de la misma cuenta: A guarda 50, después B guarda un orden, y quedan las dos cosas', async () => {
    const almacen = almacenFalso();
    // Lo que dejó otra pestaña: un orden y la cantidad 50.
    almacen.sembrar('u-a', { value: ORDEN_A, partidosPorPagina: 50 });
    const b = pestania(almacen, 'u-a');
    await b.preferenciaDeOrden.guardar(ORDEN_B);
    eq(almacen.leer('u-a').partidosPorPagina, 50, 'guardar el orden dejó sin cambios la cantidad que guardó otra pestaña (FR-044)');
    eq(almacen.leer('u-a').value, ORDEN_B, 'el orden es el que guardó B (FR-044)');
    // Ahora las dos pestañas con la versión nueva, en el orden de S-10a.
    const a = pestania(almacen, 'u-a');
    await a.preferenciaDeOrden.guardarPartidosPorPagina(25);
    eq(almacen.leer('u-a').value, ORDEN_B, 'guardar la cantidad dejó sin cambios el orden (FR-043)');
    await b.preferenciaDeOrden.guardar(ORDEN_A);
    const recargada = await pestania(almacen, 'u-a').preferenciaDeOrden.leer();
    eq(recargada, { value: ORDEN_A, partidosPorPagina: 25 }, 'al recargar, la cantidad de A y el orden de B (FR-043, FR-044)');
    eq(almacen.escrituras, 3, 'una escritura por guardado, sin leer antes');
    eq(almacen.lecturas, 1, 'sólo la recarga lee');
  });

  await prueba('paginado/S-03c: la primera escritura del documento es la de la cantidad: no inventa un orden', async () => {
    const almacen = almacenFalso();
    const a = pestania(almacen, 'u-nueva');
    await a.preferenciaDeOrden.guardarPartidosPorPagina(50);
    eq(almacen.leer('u-nueva'), { partidosPorPagina: 50 }, 'el documento tiene sólo la cantidad (S-03c)');
    const leida = await a.preferenciaDeOrden.leer();
    eq(leida.partidosPorPagina, 50, 'se lee la cantidad (FR-041)');
    ok(leida.value === undefined, 'sin orden guardado, `value` falta y el orden cae a Manual (S-03c)');
  });

  await prueba('paginado/S-10b: una pestaña con la versión anterior guarda un orden y borra la cantidad: la versión nueva lee 10 sin romperse', async () => {
    const almacen = almacenFalso();
    const nueva = pestania(almacen, 'u-a');
    await nueva.preferenciaDeOrden.guardarPartidosPorPagina(50);
    // La pestaña vieja escribe como `guardar` antes de esta feature: el documento entero, sin merge.
    await almacen.ref('u-a').set({ value: ORDEN_B });
    const leida = await pestania(almacen, 'u-a').preferenciaDeOrden.leer();
    eq(leida, { value: ORDEN_B, partidosPorPagina: undefined }, 'la versión nueva lee el documento que dejó la vieja (S-10b)');
    eq(P.normalizarPartidosPorPagina(leida.partidosPorPagina), 10, 'la cantidad perdida vale 10 (S-10b, riesgo aceptado de D-04)');
  });

  await prueba('paginado/S-04a: leer devuelve null sin documento y propaga un error de lectura, y guardar la cantidad no traga el error', async () => {
    const almacen = almacenFalso();
    eq(await pestania(almacen, 'u-a').preferenciaDeOrden.leer(), null, 'sin documento, null (FR-003)');
    almacen.fallar = true;
    /* El error llega a pedirPreferenciaOrden, que lo vuelve { fallo: true }: la cantidad cae a 10
       igual (FR-046, escenario paginado-recordar-falla de tests/layout.test.js), y el orden no se
       escribe en esa sesión (orden-por-columnas FR-059). */
    let leyoConError = false;
    try { await pestania(almacen, 'u-a').preferenciaDeOrden.leer(); } catch (e) { leyoConError = true; }
    ok(leyoConError, 'ante un error de lectura, leer lo propaga en vez de devolver null (orden-por-columnas FR-059)');
    let tiro = false;
    try { await pestania(almacen, 'u-a').preferenciaDeOrden.guardarPartidosPorPagina(25); } catch (e) { tiro = true; }
    ok(tiro, 'guardar la cantidad propaga el error, para que el llamador lo registre (FR-045c)');
  });

  console.log(`\n${pasaron} pasaron, ${fallos.length} fallaron`);
  process.exit(fallos.length ? 1 : 0);
}

main().catch(e => { console.error('El test de paginado se cayó:', e); process.exit(1); });
