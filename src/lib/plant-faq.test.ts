import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPlantFaq, type PlantFaqInput } from './plant-faq';

// Minimal valid input; individual tests override only what they exercise.
const base: PlantFaqInput = {
  commonName: 'Grönkål',
  plantsPerSqft: 1,
  sunRequirement: 'full_sun',
  waterNeed: 'medium',
  daysToMaturityMin: null,
  daysToMaturityMax: null,
  frostTolerant: true,
  sowIndoorsDaysBeforeFrost: null,
  directSowDaysBeforeFrost: null,
  transplantDaysAfterFrost: null,
  zonesMin: null,
  zonesMax: null,
  zonesNote: null,
  companions: [],
  antagonists: [],
};

function spacingAnswer(input: PlantFaqInput): string {
  const item = buildPlantFaq(input).find((i) => i.question.includes('plantavstånd'));
  assert.ok(item, 'expected a plantavstånd question');
  return item.answer;
}

test('spacing matches the SFG geometry (30 / √perSqft cm)', () => {
  assert.match(spacingAnswer({ ...base, plantsPerSqft: 1 }), /ca 30 cm mellan plantorna/);
  assert.match(spacingAnswer({ ...base, plantsPerSqft: 4 }), /ca 15 cm mellan plantorna/);
  assert.match(spacingAnswer({ ...base, plantsPerSqft: 9 }), /ca 10 cm mellan plantorna/);
  // 30/√16 = 7.5 → Swedish decimal comma, not rounded away.
  assert.match(spacingAnswer({ ...base, plantsPerSqft: 16 }), /ca 7,5 cm mellan plantorna/);
});

test('spacing question restates the per-square density', () => {
  assert.match(spacingAnswer({ ...base, plantsPerSqft: 9 }), /9 st per ruta/);
});

test('sprawling plants (perSqft < 1) get a wider spacing and rutor-per-planta', () => {
  const answer = spacingAnswer({ ...base, plantsPerSqft: 0.25 });
  assert.match(answer, /ca 60 cm mellan plantorna/);
  assert.match(answer, /4 rutor/);
});

test('the plantavstånd question is always present (density is always known)', () => {
  const questions = buildPlantFaq(base).map((i) => i.question);
  assert.ok(questions.some((q) => q.includes('plantavstånd')));
});
