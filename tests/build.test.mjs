import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { XMLValidator } from 'fast-xml-parser';
import { loadFonts } from '../scripts/lib/glyphs.mjs';
import { esc } from '../scripts/lib/svg.mjs';
import { buildAll } from '../scripts/render/readme.mjs';
import { loadFixture, runsOutside, textRuns } from './helpers.mjs';

const fonts = loadFonts();
const cfg = loadFixture();
const out = buildAll(cfg, fonts);
const md = out.get('README.md');
const svgPaths = [...out.keys()].filter((path) => path.endsWith('.svg'));

function stressConfig() {
  const s = structuredClone(cfg);
  Object.assign(s, {
    name: 'MIGUEL ÁNGEL RÍOS',
    role: 'FULL STACK DEVELOPER · SOFTWARE ENGINEER · SECURITY ANALYST · DEVOPS',
    roleMobile: ['FULL STACK DEVELOPER', 'SOFTWARE ENGINEER · SECURITY ANALYST'],
    handleMobile: 'NEOMIKHE@MATRIX-CONSTRUCT:~$',
    statusMobile: 'STATUS: ONLINE',
    phrases: [...cfg.phrases, 'Unfortunately, no one can be told what the Matrix is.'],
    footer: '[ END OF TRANSMISSION ] · THANKS FOR VISITING',
  });
  s.links[0].label = 'PORTFOLIO & CASE STUDIES 2026';
  s.links[2].text = 'firstname.lastname.contact@example-domain.com';
  s.terminal.title = 'neo@matrix: ~/projects/profile-readme';
  s.terminal.commands.push({
    cmd: 'git log --oneline --author=neomikhe --since=2026-01-01 -n 3',
    out: 'https://github.com/neomikhe?tab=repositories&type=source',
  });
  s.stack[5].category = 'NETWORKING & CYBERSECURITY';
  return s;
}

test('11 SVG en assets/ y el README', () => {
  assert.equal(out.size, 12);
  assert.equal(svgPaths.length, 11);
  for (const path of svgPaths) assert.match(path, /^assets\/[a-z0-9-]+\.svg$/);
});

test('todos los SVG son XML válido', () => {
  for (const path of svgPaths) assert.equal(XMLValidator.validate(out.get(path)), true, path);
});

test('el README usa cada SVG exactamente una vez y no apunta a ninguno que no exista', () => {
  const refs = [...md.matchAll(/(?:src|srcset)="\.\/([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual([...refs].sort(), [...svgPaths].sort());
});

test('versión móvil hasta 1011 px (con la barra lateral de GitHub la columna es estrecha) para banner, terminal, stack y pie', () => {
  const sources = md.match(/<source media="\(max-width: 1011px\)" srcset="\.\/assets\/[a-z]+-mobile\.svg">/g) || [];
  assert.equal(sources.length, 4);
});

test('cada botón enlaza a su destino con su texto alternativo', () => {
  for (const link of cfg.links) {
    const expected = `<a href="${esc(link.href)}"><img src="./assets/btn-${link.id}.svg" height="48" alt="${esc(link.alt)}"></a>`;
    assert.ok(md.includes(expected), link.id);
  }
});

test('los botones van en un bloque HTML de una línea, sin párrafo de Markdown', () => {
  assert.match(md, /\n\n<div>(<a href="[^"]+"><img [^>]+><\/a> ?){3}<\/div>\n\n/);
});

test('el texto alternativo lleva el contenido; el pie es decorativo', () => {
  assert.ok(md.includes(`alt="${esc(cfg.fullTitle)}"`), 'banner');
  for (const { cmd, out: output } of cfg.terminal.commands) {
    assert.ok(md.includes(esc(cmd)) && md.includes(esc(output.replace(/\s+/g, ' '))), cmd);
  }
  for (const item of cfg.stack.flatMap((category) => category.items)) assert.ok(md.includes(esc(item.name)), item.name);
  assert.match(md, /<img src="\.\/assets\/footer\.svg" width="100%" alt="">/);
});

test('todo va centrado y el README avisa de que se genera', () => {
  assert.match(md, /^<div align="center">\n<!--[^>]*profile\.config\.json[^>]*npm run build[^>]*-->/);
  assert.match(md, /<\/div>\n$/);
});

test('el build es determinista', () => {
  assert.deepEqual([...buildAll(cfg, fonts)], [...out]);
});

test('el total cabe en 500 KB', () => {
  const total = [...out.values()].reduce((sum, content) => sum + Buffer.byteLength(content), 0);
  assert.ok(total < 500_000, `${total} bytes`);
});

test('un id de enlace que no sea [a-z0-9-] se rechaza: da nombre a un archivo', () => {
  for (const id of ['../evil', 'Portfolio', '', undefined]) {
    assert.throws(() => buildAll({ ...cfg, links: [{ ...cfg.links[0], id }] }, fonts), /id/, String(id));
  }
});

test('un id de enlace repetido se rechaza: un botón pisaría al otro', () => {
  assert.throws(() => buildAll({ ...cfg, links: [cfg.links[0], cfg.links[0]] }, fonts), /repetido/);
});

test('con textos largos en la configuración, ningún texto sale de su lienzo en los 11 SVG', () => {
  const stressed = buildAll(stressConfig(), fonts);
  const paths = [...stressed.keys()].filter((path) => path.endsWith('.svg'));
  assert.equal(paths.length, 11);
  for (const path of paths) {
    assert.ok(textRuns(stressed.get(path)).length > 0, path);
    assert.deepEqual(runsOutside(stressed.get(path)), [], path);
  }
});

test('un botón cuyo texto no cabe hace fallar el build con la ruta del campo', () => {
  const text = 'firstname.middlename.lastname.contact@example-domain.com';
  assert.throws(() => buildAll({ ...cfg, links: [cfg.links[0], { ...cfg.links[2], text }] }, fonts), /links\[1\]\.text/);
});

test('la configuración real también genera todo', () => {
  const real = JSON.parse(readFileSync(new URL('../profile.config.json', import.meta.url), 'utf8'));
  assert.equal(buildAll(real, fonts).size, 9 + real.links.length);
});
