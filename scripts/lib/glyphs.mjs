import opentype from 'opentype.js';
import { readFileSync } from 'node:fs';
import { esc, num } from './svg.mjs';

const FONT_DIR = new URL('../../node_modules/@fontsource/jetbrains-mono/files/', import.meta.url);
const WEIGHTS = { regular: 400, semibold: 600, bold: 800 };
const ID_PREFIX = { regular: 'r', semibold: 's', bold: 'b' };

function parseFont(weight) {
  const buf = readFileSync(new URL(`jetbrains-mono-latin-${weight}-normal.woff`, FONT_DIR));
  return opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
}

export function loadFonts() {
  return Object.fromEntries(Object.entries(WEIGHTS).map(([name, weight]) => [name, parseFont(weight)]));
}

function fontFor(fonts, weight) {
  const font = fonts[weight];
  if (!font) throw new Error(`Peso de fuente desconocido: "${weight}"`);
  return font;
}

function advanceOf(font) {
  return font.charToGlyph('M').advanceWidth;
}

function glyphId(ctx, ch, weight) {
  const font = fontFor(ctx.fonts, weight);
  const glyph = font.charToGlyph(ch);
  const code = ch.codePointAt(0).toString(16);
  if (!glyph || glyph.index === 0) {
    throw new Error(`La fuente no tiene el carácter "${ch}" (U+${code.toUpperCase()}). Cámbialo en profile.config.json.`);
  }
  const id = `g${ID_PREFIX[weight]}${code}`;
  if (!ctx.used.has(id)) {
    ctx.used.set(id, `<path id="${id}" d="${glyph.getPath(0, 0, font.unitsPerEm).toPathData(0)}"/>`);
  }
  return id;
}

function measure(fonts, text, { size, letterSpacing = 0, weight = 'regular' }) {
  const font = fontFor(fonts, weight);
  const n = [...text].length;
  return (n * advanceOf(font) * size) / font.unitsPerEm + Math.max(n - 1, 0) * letterSpacing;
}

const MIN_SCALE = 0.6;

function fitSize(fonts, text, { size, letterSpacing = 0, weight = 'regular', maxWidth, field = `"${text}"` }) {
  const spacing = measure(fonts, text, { size: 0, letterSpacing, weight });
  const perPixel = measure(fonts, text, { size: 1, weight });
  const fitted = Math.min(size, Math.floor(((maxWidth - spacing) / perPixel) * 10) / 10);
  const min = Math.round(size * MIN_SCALE * 100) / 100;
  if (fitted < min) {
    throw new Error(
      `El texto de ${field} es demasiado largo: no cabe ni con la letra al mínimo legible (${min} px). ` +
        'Acórtalo en profile.config.json.',
    );
  }
  return fitted;
}

function anchorX(x, width, anchor) {
  if (anchor === 'middle') return x - width / 2;
  if (anchor === 'end') return x - width;
  return x;
}

function glyphUses(ctx, text, { weight, step }) {
  return [...text]
    .map((ch, i) => {
      if (/\s/.test(ch)) return '';
      const offset = i === 0 ? '' : ` x="${num(i * step)}"`;
      return `<use href="#${glyphId(ctx, ch, weight)}"${offset}/>`;
    })
    .join('');
}

function runAttributes({ cls, fill, startX, y, scale }) {
  return [
    cls ? `class="${esc(cls)}"` : '',
    `transform="translate(${num(startX)} ${num(y)}) scale(${+scale.toFixed(5)})"`,
    fill ? `fill="${esc(fill)}"` : '',
  ]
    .filter(Boolean)
    .join(' ');
}

function renderRun(ctx, text, opts) {
  const { x, y, size, weight = 'regular', fill, letterSpacing = 0, anchor = 'start', cls } = opts;
  const font = fontFor(ctx.fonts, weight);
  const scale = size / font.unitsPerEm;
  const uses = glyphUses(ctx, text, { weight, step: advanceOf(font) + letterSpacing / scale });
  const startX = anchorX(x, measure(ctx.fonts, text, { size, letterSpacing, weight }), anchor);
  return `<g ${runAttributes({ cls, fill, startX, y, scale })}>${uses}</g>`;
}

export function createTextRenderer(fonts) {
  const ctx = { fonts, used: new Map() };
  return {
    run: (text, opts) => renderRun(ctx, text, opts),
    width: (text, opts) => measure(fonts, text, opts),
    fit: (text, opts) => fitSize(fonts, text, opts),
    defs: () => [...ctx.used.values()].join(''),
  };
}
