import { readFileSync } from 'node:fs';

export function loadFixture() {
  return JSON.parse(readFileSync(new URL('./fixtures/profile.json', import.meta.url), 'utf8'));
}

export function canvasOf(svg) {
  const [, width, height] = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  return { width: +width, height: +height };
}

const RUN = /<g(?: class="[^"]*")? transform="translate\((-?[\d.]+) (-?[\d.]+)\) scale\(([\d.]+)\)"[^>]*>((?:<use href="#g[^"]*"[^>]*\/>)+)<\/g>/g;

export function textRuns(svg) {
  return [...svg.matchAll(RUN)].map(([, x, y, scale, uses]) => {
    const offsets = [...uses.matchAll(/<use [^>]*\/>/g)].map(([use]) => +(use.match(/ x="(-?[\d.]+)"/)?.[1] ?? 0));
    return { left: +x + offsets[0] * +scale, right: +x + (offsets.at(-1) + 600) * +scale, y: +y, scale: +scale };
  });
}

export function runsOutside(svg, margin = 0) {
  const { width } = canvasOf(svg);
  return textRuns(svg).filter((run) => run.left < margin || run.right > width - margin);
}
