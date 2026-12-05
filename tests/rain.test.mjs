import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rainLayer } from '../scripts/lib/rain.mjs';

const opts = { width: 1000, height: 320, step: 20, glyphSize: 16, seed: 1999 };
const columns = (body) => [...body.matchAll(/<g class="c" transform="translate\(0 ([\d.]+)\)"/g)];

test('la lluvia es determinista con la misma semilla', () => {
  assert.deepEqual(rainLayer(opts), rainLayer(opts));
});

test('la lluvia cambia con otra semilla', () => {
  assert.notEqual(rainLayer({ ...opts, seed: 7 }).body, rainLayer(opts).body);
});

test('hay una columna por cada paso del ancho', () => {
  assert.equal(columns(rainLayer(opts).body).length, 50);
});

test('cada <use> apunta a un glifo definido', () => {
  const { defs, body } = rainLayer(opts);
  for (const [, id] of body.matchAll(/href="#([^"]+)"/g)) assert.ok(defs.includes(`<path id="${id}"`), id);
});

test('las columnas salen por completo de la pantalla antes de repetirse', () => {
  assert.match(rainLayer(opts).css, /to\{transform:translateY\(760px\)\}/);
});

test('con movimiento reducido la animación se detiene', () => {
  assert.match(rainLayer(opts).css, /@media \(prefers-reduced-motion: reduce\)\{\.c\{animation:none\}\}/);
});

test('el fotograma congelado deja cada columna dentro de la pantalla', () => {
  for (const [, y] of columns(rainLayer(opts).body)) {
    assert.ok(+y >= 64 && +y <= 288, `columna congelada en y=${y}`);
  }
});

test('la lluvia cabe en el presupuesto de tamaño', () => {
  assert.ok(JSON.stringify(rainLayer(opts)).length < 70_000);
});
