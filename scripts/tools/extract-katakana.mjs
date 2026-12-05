import opentype from 'opentype.js';
import { readFileSync, writeFileSync } from 'node:fs';

const TARGET_UPM = 100;
const CHARS = [
  ...Array.from({ length: 0xff9d - 0xff66 + 1 }, (_, i) => String.fromCodePoint(0xff66 + i)),
  ...'0123456789:.=*+-<>',
];
const OUT = new URL('../data/katakana.json', import.meta.url);
const POINTS = [['x', 'y'], ['x1', 'y1'], ['x2', 'y2']];

function mirrorCommands(commands, advance, k) {
  return commands.map((cmd) => {
    const mirrored = { ...cmd };
    for (const [px, py] of POINTS.filter(([px]) => px in cmd)) {
      mirrored[px] = Math.round((advance / 2 - cmd[px]) * k);
      mirrored[py] = Math.round(cmd[py] * k);
    }
    return mirrored;
  });
}

function joinNums(nums) {
  return nums.map((n, i) => (i > 0 && n >= 0 ? ` ${n}` : `${n}`)).join('');
}

function relativeNums(c, cur) {
  if (c.type === 'Q') return [c.x1 - cur.x, c.y1 - cur.y, c.x - cur.x, c.y - cur.y];
  if (c.type === 'C') return [c.x1 - cur.x, c.y1 - cur.y, c.x2 - cur.x, c.y2 - cur.y, c.x - cur.x, c.y - cur.y];
  return [c.x - cur.x, c.y - cur.y];
}

function closePath(path) {
  path.data += 'z';
  path.last = 'z';
  Object.assign(path.cur, path.start);
}

function appendSegment(path, c) {
  const nums = c.type === 'M' ? [c.x, c.y] : relativeNums(c, path.cur);
  if (c.type !== 'M' && nums.every((n) => n === 0)) return;
  const letter = c.type === 'M' ? 'M' : c.type.toLowerCase();
  const body = joinNums(nums);
  const separator = nums[0] < 0 ? '' : ' ';
  path.data += letter === path.last && letter !== 'M' ? separator + body : letter + body;
  path.last = letter;
  Object.assign(path.cur, { x: c.x, y: c.y });
  if (c.type === 'M') Object.assign(path.start, path.cur);
}

function toPathData(commands) {
  const path = { cur: { x: 0, y: 0 }, start: { x: 0, y: 0 }, data: '', last: '' };
  for (const c of commands) {
    if (!'MLQCZ'.includes(c.type)) throw new Error(`Comando de trazado no soportado: ${c.type}`);
    if (c.type === 'Z') closePath(path);
    else appendSegment(path, c);
  }
  return path.data;
}

function extractGlyph(font, ch) {
  const glyph = font.charToGlyph(ch);
  if (!glyph || glyph.index === 0) throw new Error(`La fuente no tiene el carácter "${ch}"`);
  const k = TARGET_UPM / font.unitsPerEm;
  const commands = glyph.getPath(0, 0, font.unitsPerEm).commands;
  return { d: toPathData(mirrorCommands(commands, glyph.advanceWidth, k)), w: Math.round(glyph.advanceWidth * k) };
}

function main() {
  const fontPath = process.argv[2];
  if (!fontPath) throw new Error('Uso: node scripts/tools/extract-katakana.mjs <fuente.ttf>');
  const buf = readFileSync(fontPath);
  const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const data = {
    source: 'Noto Sans JP (weight 500), glyph outlines mirrored horizontally and centred on x=0',
    license: 'SIL Open Font License 1.1. Copyright 2014-2021 Adobe (http://www.adobe.com/), with Reserved Font Name "Source".',
    unitsPerEm: TARGET_UPM,
    glyphs: Object.fromEntries(CHARS.map((ch) => [ch, extractGlyph(font, ch)])),
  };
  writeFileSync(OUT, `${JSON.stringify(data, null, 1)}\n`);
  process.stdout.write(`katakana.json: ${CHARS.length} glifos\n`);
}

try {
  main();
} catch (err) {
  process.stderr.write(`${err.message}\n`);
  process.exit(1);
}
