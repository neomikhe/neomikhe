import { createTextRenderer } from '../lib/glyphs.mjs';
import { iconMarkup } from '../lib/icons.mjs';
import { PALETTE } from '../lib/palette.mjs';
import { num, svgDoc } from '../lib/svg.mjs';

const WIDTH = 300;
const HEIGHT = 56;
const CHAMFER = 9;
const STROKE = 1.5;
const TEXT_X = 58;
const RIGHT_PAD = 12;
const TEXT_ROOM = WIDTH - TEXT_X - RIGHT_PAD;
const LABEL = { size: 11, weight: 'semibold', letterSpacing: 2.5 };
const { green: GREEN, soft: TEXT, bg: BASE } = PALETTE;

const GRADIENT =
  `<linearGradient id="bg" x2="0" y2="1"><stop offset="0" stop-color="${GREEN}" stop-opacity=".12"/>` +
  `<stop offset="1" stop-color="${GREEN}" stop-opacity=".02"/></linearGradient>`;

function chamferPoints() {
  const s = STROKE / 2;
  const [w, h, c] = [WIDTH - s, HEIGHT - s, CHAMFER];
  return [[c + s, s], [w, s], [w, h - c], [w - c, h], [s, h], [s, c + s]]
    .map((point) => point.map(num).join(','))
    .join(' ');
}

function iconBox(key) {
  return (
    `<rect x="14.5" y="12.5" width="31" height="31" fill="none" stroke="${GREEN}" opacity=".7"/>` +
    iconMarkup(key, { x: 21, y: 19, size: 18, color: GREEN })
  );
}

export function renderButton(link, fonts, path = 'link') {
  const r = createTextRenderer(fonts);
  const points = chamferPoints();
  const labelSize = r.fit(link.label, { ...LABEL, maxWidth: TEXT_ROOM, field: `${path}.label` });
  const size = r.fit(link.text, { size: 12.5, maxWidth: TEXT_ROOM, field: `${path}.text` });
  const body =
    `<polygon points="${points}" fill="${BASE}"/>` +
    `<polygon points="${points}" fill="url(#bg)" stroke="${GREEN}" stroke-width="${STROKE}"/>` +
    iconBox(link.icon) +
    r.run(link.label, { ...LABEL, x: TEXT_X, y: 24, size: labelSize, fill: GREEN }) +
    r.run(link.text, { x: TEXT_X, y: 42, size, fill: TEXT, cls: 'text' });
  return svgDoc({ width: WIDTH, height: HEIGHT, title: link.alt, defs: GRADIENT + r.defs(), body });
}
