import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadFonts, createTextRenderer } from '../scripts/lib/glyphs.mjs';

const fonts = loadFonts();
const t = createTextRenderer(fonts);
const count = (s, re) => (s.match(re) || []).length;

test('ancho monoespaciado con espaciado entre letras', () => {
  assert.equal(t.width('ABC', { size: 20, letterSpacing: 2 }), 40);
});

test('los glifos repetidos se definen una sola vez', () => {
  const r = createTextRenderer(fonts);
  r.run('AAA', { x: 0, y: 0, size: 10 });
  assert.equal(count(r.defs(), /<path id=/g), 1);
});

test('cada peso usa su propio glifo', () => {
  const r = createTextRenderer(fonts);
  r.run('A', { x: 0, y: 0, size: 10 });
  r.run('A', { x: 0, y: 0, size: 10, weight: 'bold' });
  assert.match(r.defs(), /id="gr41"/);
  assert.match(r.defs(), /id="gb41"/);
  assert.notEqual(r.defs().match(/id="gr41" d="([^"]+)"/)[1], r.defs().match(/id="gb41" d="([^"]+)"/)[1]);
});

test('los espacios no generan <use>', () => {
  const r = createTextRenderer(fonts);
  assert.equal(count(r.run('A B', { x: 0, y: 0, size: 10 }), /<use /g), 2);
});

test('las letras avanzan según el ancho y el espaciado', () => {
  assert.match(t.run('AB', { x: 0, y: 0, size: 10, letterSpacing: 1 }), /<use href="#gr42" x="700"\/>/);
});

test('anchor middle centra el texto', () => {
  assert.match(t.run('AB', { x: 100, y: 0, size: 10, anchor: 'middle' }), /translate\(94 0\)/);
});

test('anchor end alinea el texto a la derecha', () => {
  assert.match(t.run('AB', { x: 100, y: 0, size: 10, anchor: 'end' }), /translate\(88 0\)/);
});

test('el grupo lleva class, transform y fill en ese orden', () => {
  const s = t.run('A', { x: 1, y: 2, size: 10, fill: '#fff', cls: 'name' });
  assert.match(s, /^<g class="name" transform="translate\(1 2\) scale\(0\.01\)" fill="#fff">/);
});

test('la escala conserva la precisión del tamaño', () => {
  assert.match(t.run('A', { x: 0, y: 0, size: 64 }), /scale\(0\.064\)/);
});

test('la Í con acento existe', () => {
  assert.doesNotThrow(() => t.run('RÍOS', { x: 0, y: 0, size: 10 }));
});

test('un carácter sin glifo falla con un mensaje claro', () => {
  assert.throws(() => t.run('Neo 漢', { x: 0, y: 0, size: 10 }), /漢/);
});

test('fit conserva el tamaño si el texto cabe', () => {
  assert.equal(t.fit('ABCD', { size: 10, maxWidth: 100 }), 10);
});

test('fit reduce el tamaño hasta que el texto cabe, sin tocar el espaciado', () => {
  const size = t.fit('ABCDEFGHIJ', { size: 20, letterSpacing: 2, maxWidth: 100 });
  assert.equal(size, 13.6);
  assert.ok(t.width('ABCDEFGHIJ', { size, letterSpacing: 2 }) <= 100);
});

test('fit acepta justo el mínimo legible: el 60 % del tamaño de diseño', () => {
  assert.equal(t.fit('ABCDEFGHIJ', { size: 10, maxWidth: 36, field: 'footer' }), 6);
});

test('fit falla por debajo del mínimo legible y nombra el campo de la configuración', () => {
  assert.throws(() => t.fit('ABCDEFGHIJ', { size: 10, maxWidth: 30, field: 'roleMobile[1]' }), /roleMobile\[1\].*profile\.config\.json/s);
});

test('fit nunca da un tamaño negativo: si solo el espaciado ya no cabe, falla', () => {
  assert.throws(() => t.fit('ABCDEFGHIJ', { size: 20, letterSpacing: 20, maxWidth: 100, field: 'footer' }), /footer/);
});
