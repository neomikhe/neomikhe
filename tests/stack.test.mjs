import { test } from 'node:test';
import assert from 'node:assert/strict';
import { XMLValidator } from 'fast-xml-parser';
import { loadFonts } from '../scripts/lib/glyphs.mjs';
import { renderStack } from '../scripts/render/stack.mjs';
import { loadFixture, textRuns } from './helpers.mjs';

const fonts = loadFonts();
const cfg = loadFixture();
const total = cfg.stack.reduce((sum, category) => sum + category.items.length, 0);
const WIDTH = { desktop: 1000, mobile: 600 };

const height = (s) => +s.match(/viewBox="0 0 \d+ ([\d.]+)"/)[1];
const chips = (s) =>
  [...s.matchAll(/<g class="chip"><rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)].map(
    ([, x, y, w, h]) => ({ x: +x, y: +y, w: +w, h: +h }),
  );
const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

for (const [variant, width] of Object.entries(WIDTH)) {
  const s = renderStack(cfg, fonts, variant);

  test(`${variant}: SVG autocontenido`, () => {
    assert.equal(XMLValidator.validate(s), true);
    assert.doesNotMatch(s.replace('http://www.w3.org/2000/svg', ''), /https?:\/\/|<script|<foreignObject|<image/);
  });

  test(`${variant}: un chip por tecnología y el total en el título`, () => {
    assert.equal(chips(s).length, total);
    assert.match(s, new RegExp(`<title>[^<]*${total} technologies`));
  });

  test(`${variant}: ningún chip se sale del panel`, () => {
    for (const c of chips(s)) {
      assert.ok(c.x >= 24 && c.x + c.w <= width - 24, `chip en x=${c.x}, ancho ${c.w}`);
      assert.ok(c.y + c.h <= height(s), `chip en y=${c.y}`);
    }
  });

  test(`${variant}: los chips no se solapan`, () => {
    const list = chips(s);
    list.forEach((a, i) => list.slice(i + 1).forEach((b, j) => assert.ok(!overlaps(a, b), `chips ${i} y ${i + j + 1}`)));
  });
}

test('escritorio: los chips empiezan en x=220, a la derecha de las categorías', () => {
  for (const c of chips(renderStack(cfg, fonts, 'desktop'))) assert.ok(c.x >= 220, `chip en x=${c.x}`);
});

test('escritorio: cada categoría cabe en una sola fila, como en el diseño aprobado', () => {
  const rows = new Set(chips(renderStack(cfg, fonts, 'desktop')).map((c) => c.y));
  assert.equal(rows.size, cfg.stack.length);
});

test('escritorio: una categoría larga se encoge sin pisar sus chips y todas las etiquetas comparten tamaño', () => {
  const big = structuredClone(cfg);
  big.stack[5].category = 'NETWORKING & CYBERSECURITY';
  const labels = textRuns(renderStack(big, fonts, 'desktop')).filter((run) => run.left === 24 && run.y > 36);
  assert.equal(labels.length, cfg.stack.length);
  assert.equal(new Set(labels.map((label) => label.scale)).size, 1);
  for (const label of labels) assert.ok(label.right <= 220 - 12, `etiqueta hasta x=${label.right}`);
});

test('una categoría que no cabe ni al mínimo legible hace fallar el build y nombra el campo', () => {
  const big = structuredClone(cfg);
  big.stack[5].category = 'X'.repeat(40);
  assert.throws(() => renderStack(big, fonts, 'desktop'), /stack\[5\]\.category/);
});

test('un chip más ancho que su fila hace fallar el build y nombra el chip', () => {
  const big = structuredClone(cfg);
  big.stack[2].items[1].name = 'Enterprise Service Bus Integration Platform';
  assert.throws(() => renderStack(big, fonts, 'mobile'), /stack\[2\]\.items\[1\]\.name/);
});

test('más tecnologías hacen crecer el panel', () => {
  const big = structuredClone(cfg);
  big.stack[0].items.push(...Array(12).fill({ name: 'Kubernetes', icon: '@server' }));
  for (const variant of Object.keys(WIDTH)) {
    assert.ok(height(renderStack(big, fonts, variant)) > height(renderStack(cfg, fonts, variant)), variant);
  }
});
