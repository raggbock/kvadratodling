import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toPlantPaletteItem } from './plants';

test('toPlantPaletteItem coerces the numeric plants_per_sqft to a number', () => {
  // Supabase returns numeric/decimal columns as strings ("9.0000").
  const item = toPlantPaletteItem({
    slug: 'rucola',
    common_name: 'Rucola',
    emoji: '🌿',
    plants_per_sqft: '9.0000' as unknown as number,
  });
  assert.equal(item.slug, 'rucola');
  assert.equal(item.name, 'Rucola');
  assert.equal(item.emoji, '🌿');
  assert.strictEqual(item.plantsPerSqft, 9);
});
