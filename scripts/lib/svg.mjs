const XML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' };

export function esc(text) {
  return String(text).replace(/[&<>"']/g, (ch) => XML_ESCAPES[ch]);
}

export function num(n) {
  const rounded = Math.round(n * 100) / 100;
  return String(Object.is(rounded, -0) ? 0 : rounded);
}

export function svgDoc({ width, height, title, css = '', defs = '', body }) {
  const w = num(width);
  const h = num(height);
  const style = css ? `<style>${css}</style>` : '';
  const defsTag = defs ? `<defs>${defs}</defs>` : '';
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" ` +
    `role="img" aria-label="${esc(title)}"><title>${esc(title)}</title>${style}${defsTag}${body}</svg>\n`
  );
}

export function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function reducedMotion(rules) {
  return `@media (prefers-reduced-motion: reduce){${rules}}`;
}

function chunks(word, maxChars) {
  const chars = [...word];
  const count = Math.max(1, Math.ceil(chars.length / maxChars));
  return Array.from({ length: count }, (_, i) => chars.slice(i * maxChars, (i + 1) * maxChars).join(''));
}

export function wrapWords(text, maxChars) {
  const tokens = String(text).trim().split(/(\s+)/);
  const lines = [];
  let line = null;
  for (let i = 0; i < tokens.length; i += 2) {
    const [first, ...rest] = chunks(tokens[i], maxChars);
    const candidate = line === null ? first : line + tokens[i - 1] + first;
    const fits = [...candidate].length <= maxChars;
    if (!fits) lines.push(line);
    line = fits ? candidate : first;
    if (rest.length) {
      lines.push(line, ...rest.slice(0, -1));
      line = rest.at(-1);
    }
  }
  lines.push(line);
  return lines;
}
