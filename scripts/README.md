# Generador del README del perfil

`README.md` y todo `assets/*.svg` se generan a partir de `profile.config.json`.
No edites esos archivos a mano: cambia la configuración y vuelve a generar.

```bash
npm install      # solo la primera vez
npm run build    # escribe README.md y assets/*.svg, y muestra el tamaño de cada archivo
npm test         # pruebas (node --test)
```

En GitHub no se ejecuta nada: los SVG ya generados se suben al repositorio.

## Qué se puede cambiar en `profile.config.json`

| Campo | Qué es | Longitud (caracteres) |
|---|---|---|
| `fullTitle` | Título y texto alternativo del banner | Libre: no se dibuja |
| `name` | Nombre del banner | 12 / 19 |
| `role` / `roleMobile` | Rol en una línea (escritorio) o en hasta 3 líneas (móvil), todas del mismo tamaño | `role` 61 / 84; cada línea de `roleMobile` 31 / 47 |
| `handle`, `status` (+ `…Mobile`) | Etiquetas de las esquinas del banner; se miden juntas | `handleMobile` + `statusMobile` 38 / 57; `handle` + `status` 97 / 137 |
| `phrases` | Frases que se escriben solas, en orden | Cada frase 32 / 55 |
| `links` | Botones: `id` (nombre del archivo: minúsculas, cifras y guiones, sin repetirse), `label`, `text`, `href`, `icon`, `alt` | `label` 25 / 35; `text` 30 / 51 |
| `terminal` | Prompt, título y comandos `{ cmd, out }` | `title` 25 / 40; comandos y salidas se parten solos en líneas |
| `stack` | Categorías `{ category, items: [{ name, icon }] }`; el panel crece con los chips | `category` 21 / 31; `name` de un chip, hasta 41 |
| `footer` | Texto del pie | 35 / 50 |
| `seed` | Semilla de la lluvia y las estrellas: el mismo valor da siempre los mismos SVG | — |

**Longitud:** «12 / 19» quiere decir que hasta 12 caracteres el texto se ve a su tamaño de diseño;
entre 13 y 19 la letra se reduce sola para que quepa (en móvil, que es lo más estrecho), y con más de 19
bajaría del mínimo legible (el 60 % de su tamaño), así que el build falla y dice qué campo acortar.
Lo mismo pasa con más de 3 líneas en `roleMobile` y con un chip más ancho que su fila.
En las terminales, una palabra más larga que una línea (por ejemplo una URL) se corta donde acaba la línea.

**Iconos:** el `slug` de [Simple Icons](https://simpleicons.org/) (por ejemplo `typescript` o `postgresql`)
o uno genérico: `@globe`, `@linkedin`, `@mail`, `@hex`, `@api`, `@db`, `@server`, `@net`, `@shield`.

**Texto:** solo caracteres de JetBrains Mono (alfabeto latino, acentos y signos habituales).
Si pones uno que la fuente no tiene (un emoji, un kanji), el build falla y dice cuál es.

## Estructura

- `scripts/lib/`: motor común. Texto convertido a trazos (`glyphs`), iconos, distribución de chips,
  lluvia Matrix, paleta de colores, paneles y utilidades SVG.
- `scripts/render/`: una pieza por archivo (banner, botones, terminal, stack, pie y README).
  Banner, terminal, stack y pie tienen versión de escritorio y de móvil. La de móvil se usa en ventanas
  de hasta 1011 px: por debajo de ese ancho GitHub pone la barra lateral del perfil al lado y la columna
  del README mide unos 400–700 px, así que la versión de escritorio se vería con el texto diminuto.
- `scripts/build.mjs`: la orden `npm run build`.
- `scripts/tools/extract-katakana.mjs`: herramienta de un solo uso que generó `scripts/data/katakana.json`
  (katakana de medio ancho, dígitos y símbolos de Noto Sans JP, en espejo).
  Uso: `node scripts/tools/extract-katakana.mjs <fuente.ttf>`. La fuente se puede pedir recortada a
  Google Fonts con el parámetro `&text=`.

Los SVG respetan «reducir movimiento»: sin animaciones, con la primera frase escrita y todo visible.

## Licencias de lo que va dentro de los SVG

- JetBrains Mono (SIL Open Font License 1.1): trazos del texto.
- Noto Sans JP (SIL Open Font License 1.1): katakana de la lluvia, ver `scripts/data/katakana.json`.
- Simple Icons (CC0 1.0): logotipos; cada marca pertenece a su dueño.
