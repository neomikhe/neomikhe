export function layoutChips(widths, { maxWidth, gap, rowGap, rowHeight }) {
  const positions = [];
  let x = 0;
  let y = 0;
  widths.forEach((width, i) => {
    if (i > 0 && x + width > maxWidth) {
      x = 0;
      y += rowHeight + rowGap;
    }
    positions.push({ x, y });
    x += width + gap;
  });
  return { positions, height: widths.length ? y + rowHeight : 0 };
}
