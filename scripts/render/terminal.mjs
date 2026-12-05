import { createTextRenderer } from '../lib/glyphs.mjs';
import { PALETTE } from '../lib/palette.mjs';
import { panelBackground, panelBar, panelBorder } from '../lib/panel.mjs';
import { num, reducedMotion, svgDoc, wrapWords } from '../lib/svg.mjs';

const { green: GREEN, dim: DIM, command: COMMAND, output: OUTPUT } = PALETTE;
const FIRST_DELAY = 0.2;
const STAGGER = 0.45;
const TITLE_SPACING = 0.4;

const VARIANTS = {
  desktop: { width: 1000, bar: 36, barSize: 11, barLs: 2.5, size: 15, lineHeight: 28, pad: 22 },
  mobile: { width: 600, bar: 52, barSize: 17, barLs: 2, size: 22, lineHeight: 36, pad: 24 },
};

const CSS =
  '@keyframes in{from{opacity:0}to{opacity:1}}.ln{animation:in .4s ease-out both}' +
  '@keyframes blink{50%{opacity:0}}.blink{animation:blink 1s steps(1) infinite}' +
  reducedMotion('.ln{animation:none}.blink{animation:none}');

export function terminalTitle(commands) {
  const entries = commands.map(({ cmd, out }) => `${cmd}: ${out.replace(/\s+/g, ' ')}`);
  return `Terminal — ${entries.join('. ')}`;
}

function commandLines(promptPart, cmd, maxChars) {
  const [first, ...rest] = wrapWords(promptPart.text + cmd, maxChars);
  const head = first.slice(promptPart.text.length);
  return [
    [promptPart, ...(head ? [{ text: head, fill: COMMAND }] : [])],
    ...rest.map((text) => [{ text, fill: COMMAND }]),
  ];
}

function terminalLines(commands, prompt, maxChars) {
  const promptPart = { text: `${prompt} `, fill: GREEN };
  const lines = commands.flatMap(({ cmd, out }) => [
    ...commandLines(promptPart, cmd, maxChars),
    ...wrapWords(out, maxChars).map((text) => [{ text, fill: OUTPUT }]),
  ]);
  return [...lines, [promptPart]];
}

function controlsGeometry(right, size) {
  const s = size * 0.8;
  const gap = size * 1.2;
  return { s, gap, left: right - 3 * s - 2 * gap };
}

function windowControls(right, cy, size) {
  const { s, gap, left } = controlsGeometry(right, size);
  const [x3, x2, x1] = [right - s, right - 2 * s - gap, left].map(num);
  const top = num(cy - s / 2);
  const side = num(s);
  return (
    `<path d="M${x1} ${num(cy)}h${side}M${x2} ${top}h${side}v${side}h-${side}zM${x3} ${top}l${side} ${side}m0 -${side}l-${side} ${side}" ` +
    `fill="none" stroke="${GREEN}" stroke-width="1.5" stroke-opacity=".8"/>`
  );
}

function titleRoom(labelEnd, v) {
  const { width: w, barSize: size, pad } = v;
  return 2 * (Math.min(w / 2 - labelEnd, controlsGeometry(w - pad, size).left - w / 2) - size);
}

function titleBar(title, r, v) {
  const { width: w, bar: h, barSize: size, barLs: ls, pad } = v;
  const square = size * 0.7;
  const label = { x: pad + square + size * 0.6, y: h / 2 + size * 0.36, size, weight: 'semibold', letterSpacing: ls, fill: GREEN };
  const titleStyle = { letterSpacing: ls * TITLE_SPACING, maxWidth: titleRoom(label.x + r.width('TERMINAL', label), v) };
  const tSize = r.fit(title, { ...titleStyle, size, field: 'terminal.title' });
  return (
    panelBar(w, h) +
    `<rect x="${pad}" y="${num(h / 2 - square / 2)}" width="${num(square)}" height="${num(square)}" fill="${GREEN}"/>` +
    r.run('TERMINAL', label) +
    r.run(title, { x: w / 2, y: h / 2 + tSize * 0.36, size: tSize, letterSpacing: titleStyle.letterSpacing, fill: DIM, anchor: 'middle' }) +
    windowControls(w - pad, h / 2, size)
  );
}

function lineMarkup({ parts, index, withCursor }, r, v) {
  const { size, lineHeight, pad } = v;
  const y = v.bar + pad + index * lineHeight + lineHeight / 2 + size * 0.36;
  let x = pad;
  const runs = parts.map(({ text, fill }) => {
    const run = r.run(text, { x, y, size, fill });
    x += r.width(text, { size });
    return run;
  });
  const advance = r.width('M', { size });
  const cursor = withCursor
    ? `<rect class="blink" x="${num(x)}" y="${num(y - size * 0.8)}" width="${num(advance / 2)}" height="${size}" fill="${GREEN}"/>`
    : '';
  return `<g class="ln" style="animation-delay:${num(FIRST_DELAY + index * STAGGER)}s">${runs.join('')}${cursor}</g>`;
}

export function renderTerminal(config, fonts, variant) {
  const v = VARIANTS[variant];
  if (!v) throw new Error(`Variante de terminal desconocida: "${variant}"`);
  const r = createTextRenderer(fonts);
  const { terminal } = config;
  const prompt = variant === 'mobile' ? terminal.promptMobile : terminal.prompt;
  const maxChars = Math.floor((v.width - 2 * v.pad) / r.width('M', { size: v.size }));
  const lines = terminalLines(terminal.commands, prompt, maxChars);
  const height = v.bar + 2 * v.pad + lines.length * v.lineHeight;
  const body =
    panelBackground(v.width, height) +
    titleBar(terminal.title, r, v) +
    lines.map((parts, i) => lineMarkup({ parts, index: i, withCursor: i === lines.length - 1 }, r, v)).join('') +
    panelBorder(v.width, height);
  return svgDoc({ width: v.width, height, title: terminalTitle(terminal.commands), css: CSS, defs: r.defs(), body });
}
