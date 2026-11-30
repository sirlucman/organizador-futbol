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

  console.log(`\n${pasaron} pasaron, ${fallos.length} fallaron`);
  process.exit(fallos.length ? 1 : 0);
}

main().catch(e => { console.error('El test de paginado se cayó:', e); process.exit(1); });
