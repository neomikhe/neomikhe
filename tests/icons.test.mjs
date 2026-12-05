import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getIcon, iconMarkup } from '../scripts/lib/icons.mjs';

test('todas las claves que usa la config existen', () => {
  const cfg = JSON.parse(readFileSync('profile.config.json', 'utf8'));
  const keys = [...cfg.stack.flatMap((c) => c.items.map((i) => i.icon)), ...cfg.links.map((l) => l.icon)];
  for (const key of keys) assert.ok(getIcon(key).d.startsWith('M'), key);
});

test('una clave desconocida falla con su nombre', () => {
  assert.throws(() => getIcon('nope'), /nope/);
  assert.throws(() => getIcon('@nope'), /@nope/);
});

test('los logos de marca se rellenan y los genéricos usan trazo', () => {
  assert.equal(getIcon('typescript').mode, 'fill');
  assert.equal(getIcon('@shield').mode, 'stroke');
});

test('iconMarkup escala el icono de 24 px al tamaño pedido', () => {
  const s = iconMarkup('typescript', { x: 10, y: 20, size: 12, color: '#0f0' });
  assert.match(s, /^<g transform="translate\(10 20\) scale\(0\.5\)">/);
  assert.match(s, /<path d="M[^"]+" fill="#0f0"\/>/);
});

test('iconMarkup dibuja los genéricos solo con trazo', () => {
  const s = iconMarkup('@shield', { x: 0, y: 0, size: 24, color: '#0f0' });
  assert.match(s, /fill="none" stroke="#0f0" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/);
});
