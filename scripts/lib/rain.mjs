import { readFileSync } from 'node:fs';
import { PALETTE } from './palette.mjs';
import { mulberry32, num, reducedMotion } from './svg.mjs';

const DATA = JSON.parse(readFileSync(new URL('../data/katakana.json', import.meta.url), 'utf8'));
const CHARS = Object.keys(DATA.glyphs);
const { green: GREEN, head: HEAD } = PALETTE;

function between(rand, min, max) {
  return min + rand() * (max - min);
}

const OPACITY_CSS = Array.from({ length: 7 }, (_, i) => `.o${i + 1}{fill-opacity:.${i + 1}}`).join('');

function glyphUse(j, length, ctx) {
  const index = Math.floor(ctx.rand() * CHARS.length);
  ctx.used.add(index);
  const yUnits = (-(length - 1 - j) * ctx.step) / ctx.scale;
  const y = yUnits ? ` y="${num(yUnits)}"` : '';
  const level = Math.max(1, Math.round((0.06 + 0.6 * ((j + 1) / length) ** 2) * 10));
  const cls = j === length - 1 ? 'h' : `o${level}`;
  return `<use href="#k${index}"${y} class="${cls}"/>`;
}

function column(i, ctx) {
  const length = Math.floor(between(ctx.rand, 8, 22));
  const duration = between(ctx.rand, 5, 12);
  const delay = between(ctx.rand, 0, duration);
  const frozen = between(ctx.rand, ctx.height * 0.2, ctx.height * 0.9);
  const uses = Array.from({ length }, (_, j) => glyphUse(j, length, ctx)).join('');
  const centerX = ctx.step / 2 + i * ctx.step;
  return (
    `<g class="c" transform="translate(0 ${num(frozen)})" style="animation-duration:${num(duration)}s;animation-delay:-${num(delay)}s">` +
    `<g transform="translate(${num(centerX)} 0) scale(${+ctx.scale.toFixed(5)})">${uses}</g></g>`
  );
}

export function rainLayer({ width, height, step, glyphSize, seed }) {
  const ctx = { rand: mulberry32(seed), used: new Set(), step, height, scale: glyphSize / DATA.unitsPerEm };
  const count = Math.floor(width / step);
  const columns = Array.from({ length: count }, (_, i) => column(i, ctx)).join('');
  const defs = [...ctx.used]
    .sort((a, b) => a - b)
    .map((index) => `<path id="k${index}" d="${DATA.glyphs[CHARS[index]].d}"/>`)
    .join('');
  const travel = height + 22 * step;
  const css =
    `@keyframes rain{from{transform:translateY(0)}to{transform:translateY(${travel}px)}}` +
    `.c{animation:rain 8s linear infinite}${OPACITY_CSS}.h{fill:${HEAD}}` +
    reducedMotion('.c{animation:none}');
  return { defs, body: `<g fill="${GREEN}">${columns}</g>`, css };
}
