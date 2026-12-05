import { test } from 'node:test';
import assert from 'node:assert/strict';
import { XMLValidator } from 'fast-xml-parser';
import { createTextRenderer, loadFonts } from '../scripts/lib/glyphs.mjs';
import { renderButton } from '../scripts/render/buttons.mjs';
import { renderFooter } from '../scripts/render/footer.mjs';
import { loadFixture, runsOutside, textRuns } from './helpers.mjs';

const fonts = loadFonts();
const cfg = loadFixture();

function assertSelfContained(s) {
  assert.equal(XMLValidator.validate(s), true);
  assert.doesNotMatch(s.replace('http://www.w3.org/2000/svg', ''), /https?:\/\/|<script|<foreignObject|<image/);
}

function textRight(s, text) {
  const [, x, scale] = s.match(/class="text" transform="translate\(([\d.]+) [\d.]+\) scale\(([\d.]+)\)"/);
  return +x + [...text].length * 600 * +scale;
}

for (const link of cfg.links) {
  test(`botón ${link.id}: SVG de 300×56 autocontenido`, () => {
    const s = renderButton(link, fonts);
    assertSelfContained(s);
    assert.match(s, /width="300" height="56"/);
  });

  test(`botón ${link.id}: el título es el texto alternativo`, () => {
    assert.ok(renderButton(link, fonts).includes(`<title>${link.alt}</title>`));
  });

  test(`botón ${link.id}: el texto cabe con 12 px de margen`, () => {
    assert.ok(textRight(renderButton(link, fonts), link.text) <= 300 - 12);
  });
}

test('botón: un texto largo se encoge hasta caber', () => {
  const text = 'firstname.lastname.contact@example-domain.com';
  assert.ok(textRight(renderButton({ ...cfg.links[2], text }, fonts), text) <= 300 - 12);
});

test('botón: una etiqueta larga se encoge hasta caber', () => {
  const s = renderButton({ ...cfg.links[0], label: 'PORTFOLIO & CASE STUDIES 2026' }, fonts);
  assert.deepEqual(runsOutside(s, 12), []);
});

test('botón: un texto que no cabe ni al mínimo legible hace fallar el build y nombra el campo', () => {
  const text = 'firstname.middlename.lastname.contact@example-domain.com';
  assert.throws(() => renderButton({ ...cfg.links[2], text }, fonts, 'links[2]'), /links\[2\]\.text/);
});

const FOOTER = {
  desktop: { viewBox: '0 0 1000 56', size: 12, ls: 4 },
  mobile: { viewBox: '0 0 600 64', size: 18, ls: 3 },
};

for (const [variant, spec] of Object.entries(FOOTER)) {
  const s = renderFooter(cfg, fonts, variant);

  test(`pie ${variant}: SVG autocontenido con el texto como título`, () => {
    assertSelfContained(s);
    assert.ok(s.includes(`viewBox="${spec.viewBox}"`));
    assert.match(s, /<title>\[ END OF TRANSMISSION \]<\/title>/);
  });

  test(`pie ${variant}: 14 estrellas que titilan, ninguna encima del texto`, () => {
    const stars = [...s.matchAll(/<circle class="tw" cx="([\d.]+)"/g)].map((m) => +m[1]);
    assert.equal(stars.length, 14);
    const center = +spec.viewBox.split(' ')[2] / 2;
    const half = createTextRenderer(fonts).width(cfg.footer, { size: spec.size, letterSpacing: spec.ls }) / 2;
    for (const cx of stars) assert.ok(Math.abs(cx - center) > half + 8, `estrella en x=${cx}`);
  });

  test(`pie ${variant}: con movimiento reducido las estrellas quedan fijas`, () => {
    assert.match(s, /@media \(prefers-reduced-motion: reduce\)\{\.tw\{animation:none;opacity:\.6\}\}/);
  });
}

test('pie móvil: un texto largo se encoge y sus estrellas quedan dentro del lienzo, fuera del texto', () => {
  const s = renderFooter({ ...cfg, footer: '[ END OF TRANSMISSION ] · THANKS FOR VISITING' }, fonts, 'mobile');
  assert.deepEqual(runsOutside(s), []);
  const [text] = textRuns(s);
  const stars = [...s.matchAll(/<circle class="tw" cx="(-?[\d.]+)" cy="[\d.]+" r="([\d.]+)"/g)].map(([, cx, r]) => [+cx, +r]);
  assert.equal(stars.length, 14);
  for (const [cx, r] of stars) {
    assert.ok(cx - r >= 0 && cx + r <= 600, `estrella en x=${cx}, fuera del lienzo`);
    assert.ok(cx + r < text.left || cx - r > text.right, `estrella en x=${cx}, encima del texto`);
  }
});

test('pie: un texto que no cabe ni al mínimo legible hace fallar el build y nombra el campo', () => {
  assert.throws(() => renderFooter({ ...cfg, footer: 'X'.repeat(60) }, fonts, 'mobile'), /\bfooter\b/);
});

test('pie: la variante por defecto es la de escritorio', () => {
  assert.equal(renderFooter(cfg, fonts), renderFooter(cfg, fonts, 'desktop'));
});
