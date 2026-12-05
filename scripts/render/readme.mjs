import { loadFonts } from '../lib/glyphs.mjs';
import { esc } from '../lib/svg.mjs';
import { renderButton } from './buttons.mjs';
import { renderFooter } from './footer.mjs';
import { renderHero } from './hero.mjs';
import { renderStack, stackTitle } from './stack.mjs';
import { renderTerminal, terminalTitle } from './terminal.mjs';

const MOBILE_QUERY = '(max-width: 1011px)';
const HEADER =
  '<div align="center">\n' +
  '<!-- Generated from profile.config.json by "npm run build". Edit that file and rebuild instead of editing this one. -->';

const PANELS = { hero: renderHero, terminal: renderTerminal, stack: renderStack, footer: renderFooter };

function checkLinkIds(links) {
  const seen = new Set();
  for (const { id } of links) {
    if (typeof id !== 'string' || !/^[a-z0-9-]+$/.test(id)) {
      throw new Error(`El id de enlace "${id}" no es válido: usa solo minúsculas, cifras y guiones.`);
    }
    if (seen.has(id)) throw new Error(`El id de enlace "${id}" está repetido.`);
    seen.add(id);
  }
}

function picture(name, alt) {
  return [
    '<picture>',
    `  <source media="${MOBILE_QUERY}" srcset="./assets/${name}-mobile.svg">`,
    `  <img src="./assets/${name}.svg" width="100%" alt="${esc(alt)}">`,
    '</picture>',
  ].join('\n');
}

function buttons(links) {
  const anchors = links.map(
    (link) => `<a href="${esc(link.href)}"><img src="./assets/btn-${link.id}.svg" height="48" alt="${esc(link.alt)}"></a>`,
  );
  return `<div>${anchors.join(' ')}</div>`;
}

export function renderReadme(config) {
  const sections = [
    HEADER,
    picture('hero', config.fullTitle),
    buttons(config.links),
    picture('terminal', terminalTitle(config.terminal.commands)),
    picture('stack', stackTitle(config.stack)),
    picture('footer', ''),
    '</div>',
  ];
  return `${sections.join('\n\n')}\n`;
}

export function buildAll(config, fonts = loadFonts()) {
  checkLinkIds(config.links);
  const files = new Map();
  for (const [name, render] of Object.entries(PANELS)) {
    files.set(`assets/${name}.svg`, render(config, fonts, 'desktop'));
    files.set(`assets/${name}-mobile.svg`, render(config, fonts, 'mobile'));
  }
  config.links.forEach((link, i) => files.set(`assets/btn-${link.id}.svg`, renderButton(link, fonts, `links[${i}]`)));
  files.set('README.md', renderReadme(config));
  return files;
}
