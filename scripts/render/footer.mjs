import { createTextRenderer } from '../lib/glyphs.mjs';
import { PALETTE } from '../lib/palette.mjs';
import { mulberry32, num, reducedMotion, svgDoc } from '../lib/svg.mjs';

const { green: GREEN, soft: STAR, panel: PANEL } = PALETTE;
const STAR_COUNT = 14;
const STAR_ROOM = 60;

const VARIANTS = {
  desktop: { width: 1000, height: 56, size: 12, ls: 4, starScale: 1.5 },
  mobile: { width: 600, height: 64, size: 18, ls: 3, starScale: 2 },
};

const CSS =
  '@keyframes tw{0%,100%{opacity:.15}50%{opacity:.9}}.tw{animation:tw 3s ease-in-out infinite}' +
  reducedMotion('.tw{animation:none;opacity:.6}');

function stars(v, textHalf, seed) {
  const rand = mulberry32(seed);
  const between = (min, max) => min + rand() * (max - min);
  const center = v.width / 2;
  return Array.from({ length: STAR_COUNT }, (_, i) => {
    const offset = between(textHalf + 16, center - 14);
    const cx = i % 2 ? center + offset : center - offset;
    const cy = between(10, v.height - 10);
    const r = between(0.8, 1.6) * v.starScale;
    const delay = between(0, 3);
    return `<circle class="tw" cx="${num(cx)}" cy="${num(cy)}" r="${num(r)}" style="animation-delay:-${num(delay)}s"/>`;
  }).join('');
}

export function renderFooter(config, fonts, variant = 'desktop') {
  const v = VARIANTS[variant];
  if (!v) throw new Error(`Variante de pie desconocida: "${variant}"`);
  const r = createTextRenderer(fonts);
  const size = r.fit(config.footer, { size: v.size, letterSpacing: v.ls, maxWidth: v.width - 2 * STAR_ROOM, field: 'footer' });
  const text = { x: v.width / 2, y: v.height / 2 + size * 0.365, size, letterSpacing: v.ls, anchor: 'middle' };
  const body =
    `<rect x=".5" y=".5" width="${v.width - 1}" height="${v.height - 1}" fill="${PANEL}" stroke="${GREEN}" stroke-opacity=".35"/>` +
    `<g fill="${STAR}">${stars(v, r.width(config.footer, text) / 2, config.seed)}</g>` +
    `<g fill="${GREEN}" opacity=".85">${r.run(config.footer, text)}</g>`;
  return svgDoc({ width: v.width, height: v.height, title: config.footer, css: CSS, defs: r.defs(), body });
}
