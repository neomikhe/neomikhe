import { createTextRenderer } from '../lib/glyphs.mjs';
import { PALETTE } from '../lib/palette.mjs';
import { rainLayer } from '../lib/rain.mjs';
import { num, reducedMotion, svgDoc } from '../lib/svg.mjs';

const { bg: BG, green: GREEN, head: HEAD, typed: TYPED, glitch: GLITCH } = PALETTE;
const PREFIX = '> ';
const HUD_MARGIN = 40;
const RULE_GAP = 14;
const NAME_ROOM = 0.88;
const TEXT_ROOM = 0.92;

const TYPE_STEP = 0.085;
const HOLD = 1.8;
const DELETE_STEP = 0.035;
const GAP = 0.35;

const VARIANTS = {
  desktop: {
    width: 1000, height: 320, rainGlyph: 16, glow: 5,
    spot: { cx: 500, cy: 165, rx: 470, ry: 190 },
    corner: { inset: 20, arm: 30, stroke: 2 },
    hud: { size: 11, ls: 2.5, y: 46 },
    name: { size: 64, ls: 8, y: 158 },
    role: { size: 15, ls: 4, y: 202, lineHeight: 0, rule: 50, maxLines: 1 },
    typing: { size: 19, y: 256 },
  },
  mobile: {
    width: 600, height: 440, rainGlyph: 18, glow: 4,
    spot: { cx: 300, cy: 236, rx: 330, ry: 230 },
    corner: { inset: 20, arm: 36, stroke: 2.5 },
    hud: { size: 17, ls: 2, y: 54 },
    name: { size: 64, ls: 4, y: 190 },
    role: { size: 24, ls: 3, y: 248, lineHeight: 36, rule: 0, maxLines: 3 },
    typing: { size: 26, y: 352 },
  },
};

const BACKDROP_DEFS =
  '<radialGradient id="spot"><stop offset="0" stop-opacity=".94"/><stop offset=".62" stop-opacity=".8"/>' +
  '<stop offset="1" stop-opacity="0"/></radialGradient>' +
  `<pattern id="lines" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1" fill="${GREEN}" opacity=".04"/></pattern>` +
  `<linearGradient id="scan" x2="0" y2="1"><stop offset="0" stop-color="${GREEN}" stop-opacity="0"/>` +
  `<stop offset="1" stop-color="${GREEN}" stop-opacity=".22"/></linearGradient>`;

const GLITCH_CSS =
  '@keyframes ga{0%,90%,100%{opacity:0;transform:translate(0,0)}91%{opacity:.85;transform:translate(-5px,1px)}' +
  '93%{opacity:.5;transform:translate(4px,-1px)}95%{opacity:.75;transform:translate(-2px,0)}96%{opacity:0}}' +
  '@keyframes gb{0%,90%,100%{opacity:0;transform:translate(0,0)}91%{opacity:.7;transform:translate(5px,-1px)}' +
  '93%{opacity:.4;transform:translate(-3px,1px)}95%{opacity:.6;transform:translate(2px,0)}96%{opacity:0}}' +
  '.ga{animation:ga 6s steps(1) infinite}.gb{animation:gb 6s steps(1) infinite}';

function glowFilter(deviation) {
  return (
    `<filter id="glow" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="${deviation}" result="b"/>` +
    '<feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'
  );
}

function heroCss(height) {
  return (
    '@keyframes blink{50%{opacity:0}}.blink{animation:blink 1s steps(1) infinite}' +
    GLITCH_CSS +
    `@keyframes scan{from{transform:translateY(-26px)}to{transform:translateY(${height}px)}}` +
    '.scan{animation:scan 7s linear infinite}.typing-static{display:none}' +
    reducedMotion('.blink,.ga,.gb{animation:none}.scan{display:none}.typing{display:none}.typing-static{display:inline}')
  );
}

function textsFor(config, variant) {
  const mobile = variant === 'mobile';
  return {
    handle: mobile ? config.handleMobile : config.handle,
    status: mobile ? config.statusMobile : config.status,
    hudField: mobile ? 'handleMobile y statusMobile' : 'handle y status',
    roles: mobile
      ? config.roleMobile.map((text, i) => ({ text, field: `roleMobile[${i}]` }))
      : [{ text: config.role, field: 'role' }],
  };
}

function overlay({ width, height, spot }) {
  return (
    `<ellipse cx="${spot.cx}" cy="${spot.cy}" rx="${spot.rx}" ry="${spot.ry}" fill="url(#spot)"/>` +
    `<rect width="${width}" height="${height}" fill="url(#lines)"/>` +
    `<rect class="scan" width="${width}" height="26" fill="url(#scan)"/>`
  );
}

function hudCorners({ width: w, height: h, corner }) {
  const { inset: i, arm: a, stroke } = corner;
  return (
    `<path d="M${i} ${i + a}V${i}h${a}M${w - i - a} ${i}h${a}v${a}M${w - i} ${h - i - a}v${a}h-${a}M${i + a} ${h - i}H${i}v-${a}" ` +
    `fill="none" stroke="${GREEN}" stroke-width="${stroke}" opacity=".75"/>`
  );
}

function plate(left, right, hud) {
  const pad = hud.size * 0.6;
  return (
    `<rect class="plate" x="${num(left - pad)}" y="${num(hud.y - hud.size * 1.05)}" width="${num(right - left + 2 * pad)}" ` +
    `height="${num(hud.size * 1.5)}" fill="${BG}" opacity=".85"/>`
  );
}

function hudLayer(texts, r, v) {
  const { width: w, hud } = v;
  const dot = { r: hud.size * 0.3, cx: w - HUD_MARGIN - hud.size * 0.3, cy: hud.y - hud.size * 0.36 };
  const statusEnd = w - HUD_MARGIN - 2 * dot.r - hud.size * 0.6;
  const room = statusEnd - HUD_MARGIN - 2 * hud.size;
  const size = r.fit(texts.handle + texts.status, { size: hud.size, letterSpacing: hud.ls, maxWidth: room, field: texts.hudField });
  const text = { y: hud.y, size, letterSpacing: hud.ls };
  return (
    hudCorners(v) +
    plate(HUD_MARGIN, HUD_MARGIN + r.width(texts.handle, text), hud) +
    plate(statusEnd - r.width(texts.status, text), w - HUD_MARGIN, hud) +
    `<g fill="${GREEN}" opacity=".8">` +
    r.run(texts.handle, { ...text, x: HUD_MARGIN }) +
    r.run(texts.status, { ...text, x: statusEnd, anchor: 'end' }) +
    `<circle class="blink" cx="${num(dot.cx)}" cy="${num(dot.cy)}" r="${num(dot.r)}"/></g>`
  );
}

function nameLayer(name, r, v) {
  const spec = v.name;
  const size = r.fit(name, { size: spec.size, letterSpacing: spec.ls, weight: 'bold', maxWidth: v.width * NAME_ROOM, field: 'name' });
  const base = { x: v.width / 2, y: spec.y, size, weight: 'bold', letterSpacing: spec.ls, anchor: 'middle' };
  return (
    `<g class="ga" opacity="0">${r.run(name, { ...base, fill: GREEN })}</g>` +
    `<g class="gb" opacity="0">${r.run(name, { ...base, fill: GLITCH })}</g>` +
    `<g filter="url(#glow)">${r.run(name, { ...base, fill: HEAD, cls: 'name' })}</g>`
  );
}

function checkRoleLines(roles, maxLines) {
  if (roles.length > maxLines) {
    throw new Error(
      `roleMobile tiene ${roles.length} líneas y en el banner móvil caben ${maxLines}: ` +
        'la siguiente pisaría la frase que se escribe sola. Júntalas en profile.config.json.',
    );
  }
}

function roleLayer(roles, r, v) {
  const { width, role: spec } = v;
  checkRoleLines(roles, spec.maxLines);
  const style = { size: spec.size, weight: 'semibold', letterSpacing: spec.ls };
  const room = width * TEXT_ROOM - (spec.rule ? 2 * (spec.rule + RULE_GAP) : 0);
  const size = Math.min(...roles.map(({ text, field }) => r.fit(text, { ...style, maxWidth: room, field })));
  const opts = { ...style, x: width / 2, size, anchor: 'middle' };
  const lines = `<g fill="${GREEN}">${roles.map(({ text }, i) => r.run(text, { ...opts, y: spec.y + i * spec.lineHeight })).join('')}</g>`;
  if (!spec.rule) return lines;
  const half = r.width(roles[0].text, opts) / 2 + RULE_GAP;
  const y = num(spec.y - size * 0.36);
  return (
    `<path d="M${num(width / 2 - half - spec.rule)} ${y}h${spec.rule}M${num(width / 2 + half)} ${y}h${spec.rule}" ` +
    `stroke="${GREEN}" stroke-width="1.5" opacity=".6"/>${lines}`
  );
}

export function typingSchedule(phrases) {
  let start = 0;
  const windows = phrases.map((phrase) => {
    const n = [...phrase].length;
    const typed = Array.from({ length: n + 1 }, (_, c) => ({ t: start + c * TYPE_STEP, count: c }));
    const eraseFrom = start + n * TYPE_STEP + HOLD;
    const erased = Array.from({ length: n }, (_, k) => ({ t: eraseFrom + (k + 1) * DELETE_STEP, count: n - k - 1 }));
    start = eraseFrom + n * DELETE_STEP + GAP;
    return { steps: [...typed, ...erased] };
  });
  return { duration: start, windows };
}

function discreteAnimate(attribute, frames, duration) {
  const kept = frames.filter((frame, i) => i === 0 || frame.v !== frames[i - 1].v);
  const all = [...kept, { t: duration, v: kept.at(-1).v }];
  const keyTimes = all.map((frame) => +(frame.t / duration).toFixed(5)).join(';');
  const values = all.map((frame) => num(frame.v)).join(';');
  return (
    `<animate attributeName="${attribute}" calcMode="discrete" dur="${+duration.toFixed(3)}s" ` +
    `repeatCount="indefinite" keyTimes="${keyTimes}" values="${values}"/>`
  );
}

function cursorRect(x, geo, anim) {
  return (
    `<rect class="blink" x="${num(x)}" y="${num(geo.y - geo.size * 0.8)}" width="${num(geo.advance / 2)}" ` +
    `height="${num(geo.size)}" fill="${GREEN}">${anim}</rect>`
  );
}

function phraseClip(phraseWindow, index, line) {
  const frames = [{ t: 0, v: 0 }, ...phraseWindow.steps.map(({ t, count }) => ({ t, v: count * line.advance }))];
  return (
    `<clipPath id="t${index}"><rect x="${num(line.x)}" y="${num(line.y - line.size)}" width="0" height="${num(line.size * 1.35)}">` +
    `${discreteAnimate('width', frames, line.duration)}</rect></clipPath>`
  );
}

function typingGeometry(phrases, r, v) {
  const lengths = phrases.map((phrase) => [...phrase].length);
  const longest = lengths.indexOf(Math.max(...lengths));
  const cells = PREFIX.length + lengths[longest] + 1;
  const size = r.fit('M'.repeat(cells), { size: v.typing.size, maxWidth: v.width * TEXT_ROOM, field: `phrases[${longest}]` });
  const advance = r.width('M', { size });
  const promptX = (v.width - cells * advance) / 2;
  return { promptX, x: promptX + PREFIX.length * advance, y: v.typing.y, size, advance };
}

function animatedCursor(windows, line) {
  const steps = windows.flatMap((phraseWindow) => phraseWindow.steps);
  const frames = [{ t: 0, v: line.x }, ...steps.map(({ t, count }) => ({ t, v: line.x + count * line.advance }))];
  return cursorRect(line.x, line, discreteAnimate('x', frames, line.duration));
}

function typingLayer(phrases, r, v) {
  const { duration, windows } = typingSchedule(phrases);
  const line = { ...typingGeometry(phrases, r, v), duration };
  const text = { x: line.x, y: line.y, size: line.size, fill: TYPED };
  const runs = phrases.map((phrase, i) => `<g clip-path="url(#t${i})">${r.run(phrase, text)}</g>`).join('');
  const still = r.run(phrases[0], text) + cursorRect(line.x + [...phrases[0]].length * line.advance, line, '');
  return {
    defs: windows.map((phraseWindow, i) => phraseClip(phraseWindow, i, line)).join(''),
    body:
      r.run(PREFIX, { ...text, x: line.promptX }) +
      `<g class="typing">${runs}${animatedCursor(windows, line)}</g><g class="typing-static">${still}</g>`,
  };
}

export function renderHero(config, fonts, variant) {
  const v = VARIANTS[variant];
  if (!v) throw new Error(`Variante de banner desconocida: "${variant}"`);
  const r = createTextRenderer(fonts);
  const texts = textsFor(config, variant);
  const rain = rainLayer({ width: v.width, height: v.height, step: 20, glyphSize: v.rainGlyph, seed: config.seed });
  const typing = typingLayer(config.phrases, r, v);
  const body =
    `<rect width="${v.width}" height="${v.height}" fill="${BG}"/>${rain.body}${overlay(v)}` +
    hudLayer(texts, r, v) + nameLayer(config.name, r, v) + roleLayer(texts.roles, r, v) + typing.body;
  return svgDoc({
    width: v.width,
    height: v.height,
    title: config.fullTitle,
    css: rain.css + heroCss(v.height),
    defs: BACKDROP_DEFS + glowFilter(v.glow) + typing.defs + rain.defs + r.defs(),
    body,
  });
}
