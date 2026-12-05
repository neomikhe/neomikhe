import { test } from 'node:test';
import assert from 'node:assert/strict';
import { XMLValidator } from 'fast-xml-parser';
import { loadFonts } from '../scripts/lib/glyphs.mjs';
import { renderTerminal } from '../scripts/render/terminal.mjs';
import { loadFixture, runsOutside, textRuns } from './helpers.mjs';

const fonts = loadFonts();
const cfg = loadFixture();
const PANEL = { desktop: { width: 1000, pad: 22 }, mobile: { width: 600, pad: 24 } };

const height = (s) => +s.match(/viewBox="0 0 \d+ ([\d.]+)"/)[1];
const withCommands = (commands) => ({ ...cfg, terminal: { ...cfg.terminal, commands } });

for (const [variant, panel] of Object.entries(PANEL)) {
  const s = renderTerminal(cfg, fonts, variant);
  const assertInside = (svg) => {
    assert.ok(textRuns(svg).length > 0);
    assert.deepEqual(runsOutside(svg, panel.pad), []);
  };

  test(`${variant}: SVG autocontenido y el título resume los comandos`, () => {
    assert.equal(XMLValidator.validate(s), true);
    assert.doesNotMatch(s.replace('http://www.w3.org/2000/svg', ''), /https?:\/\/|<script|<foreignObject|<image/);
    const title = s.match(/<title>([^<]*)<\/title>/)[1];
    for (const { cmd } of cfg.terminal.commands) assert.ok(title.includes(cmd), cmd);
  });

  test(`${variant}: las líneas aparecen una tras otra`, () => {
    const delays = [...s.matchAll(/class="ln" style="animation-delay:([\d.]+)s"/g)].map((m) => +m[1]);
    assert.ok(delays.length >= 7, `${delays.length} líneas`);
    delays.slice(1).forEach((d, i) => assert.ok(d > delays[i], `${delays[i]} → ${d}`));
  });

  test(`${variant}: sin animación o con movimiento reducido todo se ve`, () => {
    assert.match(s, /\.ln\{animation:[^}]*\bboth\b/);
    assert.match(s, /@media \(prefers-reduced-motion: reduce\)\{(?:(?!\}\}).)*\.ln\{animation:none\}/s);
  });

  test(`${variant}: ninguna línea sale del panel`, () => assertInside(s));

  test(`${variant}: una salida larga se parte en varias líneas sin salirse`, () => {
    const long = withCommands([{ cmd: 'cat long.txt', out: 'word '.repeat(60).trim() }]);
    assertInside(renderTerminal(long, fonts, variant));
  });

  test(`${variant}: un comando largo y una URL más larga que una línea se parten sin salirse`, () => {
    const long = withCommands([{ cmd: 'git log --oneline --author=neomikhe -n 3', out: 'https://github.com/neomikhe?tab=repositories' }]);
    assertInside(renderTerminal(long, fonts, variant));
  });

  test(`${variant}: un título largo se encoge sin chocar con TERMINAL ni con los controles`, () => {
    const t = renderTerminal({ ...cfg, terminal: { ...cfg.terminal, title: 'neo@matrix: ~/projects/profile-readme' } }, fonts, variant);
    const [label, title] = textRuns(t).filter((run) => run.y < 52);
    const controls = +t.match(/<path d="M([\d.]+) [\d.]+h[\d.]+M[\d.]+ [\d.]+h[\d.]+v/)[1];
    assert.ok(label.right < title.left, `TERMINAL hasta x=${label.right}, título desde x=${title.left}`);
    assert.ok(title.right < controls, `título hasta x=${title.right}, controles desde x=${controls}`);
  });
}

test('un título que no cabe ni al mínimo legible hace fallar el build y nombra el campo', () => {
  const long = { ...cfg, terminal: { ...cfg.terminal, title: 'x'.repeat(60) } };
  assert.throws(() => renderTerminal(long, fonts, 'mobile'), /terminal\.title/);
});

test('escritorio: la altura crece 28 px por línea', () => {
  const extra = withCommands([...cfg.terminal.commands, { cmd: 'date', out: 'now' }]);
  assert.equal(height(renderTerminal(extra, fonts, 'desktop')) - height(renderTerminal(cfg, fonts, 'desktop')), 2 * 28);
});

test('móvil: la salida se parte para caber con letra de 22 px', () => {
  const lines = (svg) => (svg.match(/class="ln"/g) || []).length;
  assert.ok(lines(renderTerminal(cfg, fonts, 'mobile')) > lines(renderTerminal(cfg, fonts, 'desktop')));
});
