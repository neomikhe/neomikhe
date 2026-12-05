import { createTextRenderer } from '../lib/glyphs.mjs';
import { iconMarkup } from '../lib/icons.mjs';
import { layoutChips } from '../lib/layout.mjs';
import { PALETTE } from '../lib/palette.mjs';
import { panelBackground, panelBar, panelBorder } from '../lib/panel.mjs';
import { num, svgDoc } from '../lib/svg.mjs';

const { green: GREEN, dim: DIM, text: TEXT } = PALETTE;
const LABEL_GAP = 12;

const VARIANTS = {
  desktop: {
    width: 1000, bar: 36, barSize: 11, barLs: 2.5, pad: 24, rowPad: 12,
    label: { size: 11, ls: 2, inline: true },
    chip: { left: 220, height: 30, size: 13, icon: 14, iconGap: 6, padX: 10, gap: 8, rowGap: 8 },
  },
  mobile: {
    width: 600, bar: 52, barSize: 17, barLs: 2, pad: 24, rowPad: 16,
    label: { size: 18, ls: 2, inline: false },
    chip: { left: 24, height: 44, size: 20, icon: 20, iconGap: 8, padX: 14, gap: 10, rowGap: 10 },
  },
};

const countItems = (stack) => stack.reduce((sum, category) => sum + category.items.length, 0);

export function stackTitle(stack) {
  const rows = stack.map(({ category, items }) => `${category}: ${items.map((item) => item.name).join(', ')}`);
  return `Tech stack — ${countItems(stack)} technologies. ${rows.join('. ')}`;
}

function titleBar(count, r, v) {
  const { width: w, bar: h, barSize: size, barLs: ls, pad } = v;
  const y = h / 2 + size * 0.36;
  return (
    panelBar(w, h) +
    r.run('// TECH_STACK', { x: pad, y, size, weight: 'semibold', letterSpacing: ls, fill: GREEN }) +
    r.run(`MODULES LOADED: ${count}`, { x: w - pad, y, size, letterSpacing: ls, fill: GREEN, anchor: 'end' })
  );
}

function chipWidth(name, r, c) {
  return 2 * c.padX + c.icon + c.iconGap + r.width(name, { size: c.size });
}

function chipMarkup({ item, x, y, width }, r, c) {
  const baseline = y + c.height / 2 + c.size * 0.36;
  return (
    `<g class="chip"><rect x="${num(x + 0.5)}" y="${num(y + 0.5)}" width="${num(width - 1)}" height="${c.height - 1}" ` +
    `fill="${GREEN}" fill-opacity=".04" stroke="${GREEN}" stroke-opacity=".32"/>` +
    iconMarkup(item.icon, { x: num(x + c.padX), y: num(y + (c.height - c.icon) / 2), size: c.icon, color: GREEN }) +
    r.run(item.name, { x: x + c.padX + c.icon + c.iconGap, y: baseline, size: c.size, fill: TEXT }) +
    '</g>'
  );
}

function checkChipWidths(widths, rowWidth, index) {
  const j = widths.findIndex((width) => width > rowWidth);
  if (j >= 0) {
    throw new Error(`El chip stack[${index}].items[${j}].name es más ancho que una fila del stack. Acórtalo en profile.config.json.`);
  }
}

function categoryRow({ category, items, index, top }, r, v) {
  const { label, chip: c, rowPad } = v;
  const chipsTop = top + rowPad + (label.inline ? 0 : label.size * 1.7);
  const widths = items.map((item) => chipWidth(item.name, r, c));
  const rowWidth = v.width - v.pad - c.left;
  checkChipWidths(widths, rowWidth, index);
  const layout = layoutChips(widths, { maxWidth: rowWidth, gap: c.gap, rowGap: c.rowGap, rowHeight: c.height });
  const labelY = label.inline ? chipsTop + c.height / 2 + label.size * 0.36 : top + rowPad + label.size * 0.9;
  const chips = items.map((item, i) => {
    const { x, y } = layout.positions[i];
    return chipMarkup({ item, x: c.left + x, y: chipsTop + y, width: widths[i] }, r, c);
  });
  return {
    markup: r.run(category, { x: v.pad, y: labelY, size: label.size, letterSpacing: label.ls, fill: DIM }) + chips.join(''),
    bottom: chipsTop + layout.height + rowPad,
  };
}

function separator(y, v) {
  return `<path d="M${v.pad} ${num(y)}H${v.width - v.pad}" stroke="${GREEN}" stroke-opacity=".16" stroke-dasharray="4 4"/>`;
}

function labelSize(stack, r, v) {
  const { label, chip: c, pad, width } = v;
  const room = label.inline ? c.left - pad - LABEL_GAP : width - 2 * pad;
  const style = { size: label.size, letterSpacing: label.ls };
  return Math.min(...stack.map(({ category }, i) => r.fit(category, { ...style, maxWidth: room, field: `stack[${i}].category` })));
}

export function renderStack(config, fonts, variant) {
  const base = VARIANTS[variant];
  if (!base) throw new Error(`Variante de stack desconocida: "${variant}"`);
  const r = createTextRenderer(fonts);
  const v = { ...base, label: { ...base.label, size: labelSize(config.stack, r, base) } };
  const count = countItems(config.stack);
  let top = v.bar + 4;
  const rows = config.stack.map((category, i) => {
    const row = categoryRow({ ...category, index: i, top }, r, v);
    const markup = (i > 0 ? separator(top, v) : '') + row.markup;
    top = row.bottom;
    return markup;
  });
  const height = Math.ceil(top + 4);
  const body = panelBackground(v.width, height) + titleBar(count, r, v) + rows.join('') + panelBorder(v.width, height);
  return svgDoc({ width: v.width, height, title: stackTitle(config.stack), defs: r.defs(), body });
}
