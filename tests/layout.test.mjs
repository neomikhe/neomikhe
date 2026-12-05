import { test } from 'node:test';
import assert from 'node:assert/strict';
import { layoutChips } from '../scripts/lib/layout.mjs';

const opts = { maxWidth: 250, gap: 10, rowGap: 8, rowHeight: 30 };

test('layoutChips salta de fila sin pasarse del ancho', () => {
  const { positions, height } = layoutChips([100, 100, 100], opts);
  assert.deepEqual(positions, [{ x: 0, y: 0 }, { x: 110, y: 0 }, { x: 0, y: 38 }]);
  assert.equal(height, 68);
});

test('un chip más ancho que maxWidth ocupa su propia fila', () => {
  const { positions } = layoutChips([300, 50], opts);
  assert.deepEqual(positions, [{ x: 0, y: 0 }, { x: 0, y: 38 }]);
});

test('un chip que llega justo al borde cabe en la fila', () => {
  assert.deepEqual(layoutChips([120, 120], opts).positions[1], { x: 130, y: 0 });
});

test('sin chips no hay altura', () => {
  assert.deepEqual(layoutChips([], opts), { positions: [], height: 0 });
});
