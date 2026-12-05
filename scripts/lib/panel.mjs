import { PALETTE } from './palette.mjs';

export function panelBackground(width, height) {
  return `<rect width="${width}" height="${height}" fill="${PALETTE.panel}"/>`;
}

export function panelBar(width, barHeight) {
  return (
    `<rect width="${width}" height="${barHeight}" fill="${PALETTE.green}" fill-opacity=".06"/>` +
    `<path d="M0 ${barHeight - 0.5}H${width}" stroke="${PALETTE.green}" stroke-opacity=".3"/>`
  );
}

export function panelBorder(width, height) {
  return `<rect x=".5" y=".5" width="${width - 1}" height="${height - 1}" fill="none" stroke="${PALETTE.green}" stroke-opacity=".45"/>`;
}
