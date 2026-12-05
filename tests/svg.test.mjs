import { test } from 'node:test';
import assert from 'node:assert/strict';
import { XMLValidator } from 'fast-xml-parser';
import { svgDoc, esc, num, mulberry32, reducedMotion, wrapWords } from '../scripts/lib/svg.mjs';

test('svgDoc produce un SVG válido y accesible', () => {
  const s = svgDoc({ width: 100, height: 50, title: 'A & B', body: '<rect/>' });
  assert.equal(XMLValidator.validate(s), true);
  assert.match(s, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(s, /width="100" height="50" viewBox="0 0 100 50"/);
  assert.match(s, /role="img"/);
  assert.match(s, /<title>A &amp; B<\/title>/);
  assert.match(s, /<rect\/><\/svg>/);
});

test('svgDoc solo añade <style> y <defs> cuando hay contenido', () => {
  const plain = svgDoc({ width: 10, height: 10, title: 't', body: '' });
  assert.doesNotMatch(plain, /<style>|<defs>/);
  const full = svgDoc({ width: 10, height: 10, title: 't', css: '.a{opacity:0}', defs: '<path id="p"/>', body: '' });
  assert.match(full, /<style>\.a\{opacity:0\}<\/style><defs><path id="p"\/><\/defs>/);
});

test('esc escapa & < > " \'', () => {
  assert.equal(esc(`&<>"'`), '&amp;&lt;&gt;&quot;&apos;');
});

test('num redondea a 2 decimales sin ceros sobrantes', () => {
  assert.equal(num(1.005), '1');
  assert.equal(num(2.5), '2.5');
  assert.equal(num(-1.256), '-1.26');
  assert.equal(num(-0.001), '0');
});

test('mulberry32 repite la secuencia con la misma semilla', () => {
  const a = mulberry32(1999);
  const b = mulberry32(1999);
  assert.deepEqual([a(), a(), a()], [b(), b(), b()]);
});

test('mulberry32 da valores en [0, 1) que cambian con la semilla', () => {
  const a = mulberry32(1999);
  const values = Array.from({ length: 200 }, () => a());
  assert.ok(values.every((v) => v >= 0 && v < 1));
  assert.notEqual(mulberry32(7)(), mulberry32(1999)());
});

test('reducedMotion envuelve las reglas en la media query', () => {
  assert.equal(reducedMotion('.x{animation:none}'), '@media (prefers-reduced-motion: reduce){.x{animation:none}}');
});

test('wrapWords corta por palabras y conserva los espacios internos', () => {
  assert.deepEqual(
    wrapWords('algorithms/  cybersecurity/  ai/  astronomy/', 28),
    ['algorithms/  cybersecurity/', 'ai/  astronomy/'],
  );
});

test('wrapWords corta en trozos una palabra más larga que el máximo, como una terminal', () => {
  assert.deepEqual(wrapWords('abcdefghij xy', 4), ['abcd', 'efgh', 'ij', 'xy']);
  assert.deepEqual(wrapWords('ab abcdefghij', 4), ['ab', 'abcd', 'efgh', 'ij']);
});

test('wrapWords nunca da una línea más larga que el máximo', () => {
  const url = 'https://github.com/neomikhe?tab=repositories';
  for (const line of wrapWords(`see ${url} now`, 41)) assert.ok(line.length <= 41, line);
});
