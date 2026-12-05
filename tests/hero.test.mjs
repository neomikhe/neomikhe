import { test } from 'node:test';
import assert from 'node:assert/strict';
import { XMLValidator } from 'fast-xml-parser';
import { createTextRenderer, loadFonts } from '../scripts/lib/glyphs.mjs';
import { renderHero, typingSchedule } from '../scripts/render/hero.mjs';
import { loadFixture, runsOutside, textRuns } from './helpers.mjs';

const fonts = loadFonts();
const cfg = loadFixture();
const count = (s, re) => (s.match(re) || []).length;
const LONG_PHRASE = 'Unfortunately, no one can be told what the Matrix is.';

for (const variant of ['desktop', 'mobile']) {
  const s = renderHero(cfg, fonts, variant);

  test(`${variant}: XML válido, sin referencias externas ni scripts`, () => {
    assert.equal(XMLValidator.validate(s), true);
    assert.doesNotMatch(s.replace('http://www.w3.org/2000/svg', ''), /https?:\/\/|<script|<foreignObject|<image/);
  });

  test(`${variant}: tamaño y viewBox`, () => {
    assert.match(s, variant === 'desktop' ? /viewBox="0 0 1000 320"/ : /viewBox="0 0 600 440"/);
    assert.ok(Buffer.byteLength(s) < 150_000, `${Buffer.byteLength(s)} bytes`);
  });

  test(`${variant}: 3 frases animadas y una versión estática para movimiento reducido`, () => {
    assert.equal(count(s, /<animate attributeName="width"/g), 3);
    assert.match(s, /\.typing-static\{display:none\}/);
    assert.match(s, /@media \(prefers-reduced-motion: reduce\)\{(?:(?!\}\}).)*\.typing\{display:none\}\.typing-static\{display:inline\}/s);
  });

  test(`${variant}: el cursor sigue al texto y todo comparte un mismo ciclo`, () => {
    assert.equal(count(s, /<animate attributeName="x"/g), 1);
    const durations = new Set([...s.matchAll(/<animate [^>]*dur="([\d.]+)s"/g)].map((m) => m[1]));
    assert.equal(durations.size, 1);
  });

  test(`${variant}: cada animación discreta es válida para el navegador`, () => {
    for (const [, attrs] of s.matchAll(/<animate ([^>]*)\/>/g)) {
      const keyTimes = attrs.match(/keyTimes="([^"]*)"/)[1].split(';').map(Number);
      const values = attrs.match(/values="([^"]*)"/)[1].split(';');
      assert.equal(keyTimes.length, values.length);
      assert.equal(keyTimes[0], 0);
      assert.equal(keyTimes.at(-1), 1);
      keyTimes.slice(1).forEach((k, i) => assert.ok(k > keyTimes[i], `keyTimes no crecientes: ${keyTimes[i]} → ${k}`));
    }
  });

  test(`${variant}: las copias del glitch están ocultas salvo durante el destello`, () => {
    assert.equal(count(s, /<g class="g[ab]" opacity="0">/g), 2);
  });

  test(`${variant}: título accesible`, () => {
    assert.match(s, /<title>Miguel Ríos — Full Stack Developer &amp; Software Engineer<\/title>/);
  });

  test(`${variant}: una frase de 53 caracteres no saca ningún texto del lienzo, tampoco la estática`, () => {
    assert.equal([...LONG_PHRASE].length, 53);
    const long = renderHero({ ...cfg, phrases: [...cfg.phrases.slice(0, 2), LONG_PHRASE] }, fonts, variant);
    assert.ok(textRuns(long).length > 0);
    assert.deepEqual(runsOutside(long), []);
  });
}

const HUD = {
  desktop: { width: 1000, size: 11, ls: 2.5, handle: cfg.handle, status: cfg.status },
  mobile: { width: 600, size: 17, ls: 2, handle: cfg.handleMobile, status: cfg.statusMobile },
};
for (const [variant, hud] of Object.entries(HUD)) {
  test(`${variant}: cada etiqueta del HUD tiene una placa oscura que la cubre entera`, () => {
    const s = renderHero(cfg, fonts, variant);
    const plates = [...s.matchAll(/<rect class="plate" x="([\d.]+)" y="[\d.]+" width="([\d.]+)"/g)]
      .map(([, x, w]) => ({ left: +x, right: +x + +w }));
    assert.equal(plates.length, 2);
    const r = createTextRenderer(fonts);
    const textWidth = (text) => r.width(text, { size: hud.size, letterSpacing: hud.ls });
    assert.ok(plates[0].left < 40 && plates[0].right > 40 + textWidth(hud.handle), 'placa del usuario');
    assert.ok(plates[1].right > hud.width - 40, 'la placa del estado cubre el punto');
    assert.ok(plates[1].right - plates[1].left > textWidth(hud.status) + 1.2 * hud.size, 'placa del estado');
  });
}

test('móvil: un rol largo se encoge hasta caber y todas sus líneas comparten tamaño', () => {
  const s = renderHero({ ...cfg, roleMobile: ['FULL STACK DEVELOPER', 'SOFTWARE ENGINEER · SECURITY ANALYST'] }, fonts, 'mobile');
  const lines = textRuns(s).filter((run) => run.y === 248 || run.y === 284);
  assert.equal(lines.length, 2);
  assert.equal(lines[0].scale, lines[1].scale);
  assert.deepEqual(runsOutside(s), []);
});

test('móvil: un rol de más de 3 líneas hace fallar el build: pisaría la línea que se escribe', () => {
  assert.throws(() => renderHero({ ...cfg, roleMobile: ['A', 'B', 'C', 'D'] }, fonts, 'mobile'), /roleMobile/);
});

test('escritorio: un rol largo se encoge y sus rayas quedan dentro del lienzo, sin tocarlo', () => {
  const s = renderHero({ ...cfg, role: 'FULL STACK DEVELOPER · SOFTWARE ENGINEER · SECURITY ANALYST · DEVOPS' }, fonts, 'desktop');
  const [, x1, len1, x2, len2] = s.match(/<path d="M(-?[\d.]+) [\d.]+h([\d.]+)M(-?[\d.]+) [\d.]+h([\d.]+)" stroke=/).map(Number);
  const role = textRuns(s).find((run) => run.y === 202);
  assert.ok(x1 >= 0 && x1 + len1 < role.left, `raya izquierda ${x1}–${x1 + len1}, texto desde ${role.left}`);
  assert.ok(x2 > role.right && x2 + len2 <= 1000, `raya derecha ${x2}–${x2 + len2}, texto hasta ${role.right}`);
});

const LONG_HUD = {
  desktop: { y: 46, handle: 'NEOMIKHE@MATRIX-CONSTRUCT:~/projects/github-profile-readme$', status: 'STATUS: ONLINE · OPEN TO NEW PROJECTS & COLLABORATIONS' },
  mobile: { y: 54, handleMobile: 'NEOMIKHE@MATRIX-CONSTRUCT:~$', statusMobile: 'STATUS: ONLINE' },
};
for (const [variant, { y, ...texts }] of Object.entries(LONG_HUD)) {
  test(`${variant}: un usuario y un estado largos se encogen sin pisarse`, () => {
    const s = renderHero({ ...cfg, ...texts }, fonts, variant);
    const [handle, status] = textRuns(s).filter((run) => run.y === y);
    assert.ok(handle.right < status.left, `usuario hasta x=${handle.right}, estado desde x=${status.left}`);
    assert.deepEqual(runsOutside(s), []);
  });
}

test('un nombre o una frase que no caben ni al mínimo legible hacen fallar el build y nombran el campo', () => {
  assert.throws(() => renderHero({ ...cfg, name: 'MIGUEL ÁNGEL RÍOS HERNÁNDEZ' }, fonts, 'mobile'), /\bname\b/);
  const phrases = [...cfg.phrases, 'Unfortunately, no one can be told what the Matrix is. You have to see it.'];
  assert.throws(() => renderHero({ ...cfg, phrases }, fonts, 'mobile'), /phrases\[3\]/);
});

test('un nombre largo se encoge hasta caber', () => {
  const s = renderHero({ ...cfg, name: 'MIGUEL ÁNGEL RÍOS HERNÁNDEZ' }, fonts, 'desktop');
  const scale = Number(s.match(/class="name"[^>]*scale\(([\d.]+)\)/)[1]);
  assert.ok(27 * 0.6 * 1000 * scale + 26 * 8 <= 880, `escala ${scale}`);
});

test('el calendario escribe, espera, borra y deja un hueco', () => {
  const { duration, windows } = typingSchedule(['ab']);
  assert.ok(Math.abs(duration - 2.39) < 1e-9);
  const steps = windows[0].steps.map(({ t, count: c }) => [Math.round(t * 1000) / 1000, c]);
  assert.deepEqual(steps, [[0, 0], [0.085, 1], [0.17, 2], [2.005, 1], [2.04, 0]]);
});

test('cada frase empieza cuando la anterior terminó', () => {
  const { windows } = typingSchedule(['ab', 'cde']);
  const lastOfFirst = windows[0].steps.at(-1).t;
  const firstOfSecond = windows[1].steps.find((st) => st.count > 0).t;
  assert.ok(firstOfSecond > lastOfFirst);
});
