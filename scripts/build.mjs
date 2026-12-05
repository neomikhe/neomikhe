import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { buildAll } from './render/readme.mjs';

const ROOT = new URL('../', import.meta.url);

function readConfig() {
  try {
    return JSON.parse(readFileSync(new URL('profile.config.json', ROOT), 'utf8'));
  } catch (err) {
    throw new Error(`No se pudo leer profile.config.json: ${err.message}`);
  }
}

function formatKb(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function main() {
  const files = buildAll(readConfig());
  mkdirSync(new URL('assets/', ROOT), { recursive: true });
  let total = 0;
  for (const [path, content] of files) {
    writeFileSync(new URL(path, ROOT), content);
    const bytes = Buffer.byteLength(content);
    total += bytes;
    process.stdout.write(`  ${path.padEnd(28)}${formatKb(bytes).padStart(9)}\n`);
  }
  process.stdout.write(`${files.size} archivos, ${formatKb(total)} en total\n`);
}

try {
  main();
} catch (err) {
  process.stderr.write(`Error al generar el README: ${err.message}\n`);
  process.exit(1);
}
