import * as simpleIcons from 'simple-icons';

const BRANDS = new Map(
  Object.values(simpleIcons)
    .filter((icon) => icon && typeof icon === 'object' && icon.slug)
    .map((icon) => [icon.slug, icon.path]),
);

const GENERIC = {
  '@hex': 'M12 2l8.66 5v10L12 22l-8.66-5V7zM10.5 8.5l-1 7M14.5 8.5l-1 7M8.5 10.5h7M8 13.5h7',
  '@api':
    'M8 3H7a2 2 0 0 0-2 2v4a2 2 0 0 1-2 2 2 2 0 0 1 2 2v4a2 2 0 0 0 2 2h1' +
    'M16 3h1a2 2 0 0 1 2 2v4a2 2 0 0 0 2 2 2 2 0 0 0-2 2v4a2 2 0 0 1-2 2h-1',
  '@db': 'M4 5a8 3 0 1 0 16 0a8 3 0 1 0-16 0M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
  '@server':
    'M4 3h16a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z' +
    'M4 14h16a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1zM7 6.5h.01M7 17.5h.01',
  '@net': 'M9 2h6v6H9zM2 16h6v6H2zM16 16h6v6h-6zM12 8v4M5 16v-4h14v4',
  '@shield': 'M12 2l8 3v6c0 5-3.5 9.5-8 11-4.5-1.5-8-6-8-11V5zM9 12l2 2 4-4',
  '@globe': 'M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20',
  '@linkedin': 'M4 2h16a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM8 10v7M8 7v.01M12 17v-7M12 13a3 3 0 0 1 6 0v4',
  '@mail': 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM3 6l9 7 9-7',
};

export function getIcon(key) {
  if (key in GENERIC) return { d: GENERIC[key], mode: 'stroke' };
  if (!key.startsWith('@') && BRANDS.has(key)) return { d: BRANDS.get(key), mode: 'fill' };
  throw new Error(`Icono desconocido: "${key}". Usa un slug de Simple Icons o uno genérico (${Object.keys(GENERIC).join(', ')}).`);
}

export function iconMarkup(key, { x, y, size, color }) {
  const { d, mode } = getIcon(key);
  const paint =
    mode === 'fill'
      ? `fill="${color}"`
      : `fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`;
  return `<g transform="translate(${x} ${y}) scale(${+(size / 24).toFixed(5)})"><path d="${d}" ${paint}/></g>`;
}
