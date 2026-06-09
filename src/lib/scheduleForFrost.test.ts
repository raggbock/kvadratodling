import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toPlantScheduleInput, frostContextForZone, scheduleForYear, scheduleForWindow } from './scheduleForFrost';
import type { PlantScheduleInput } from './plantSchedule';
import { SWEDISH_ZONES } from './zones';

const autumnCrop: PlantScheduleInput = {
  id: 'vitlok', commonName: 'Vitlök', emoji: '🧄',
  sowIndoorsDaysBeforeFrost: null, directSowDaysBeforeFrost: null,
  transplantDaysAfterFrost: null, autumnPlantDaysBeforeFirstFrost: 14,
  daysToMaturityMin: null, daysToMaturityMax: null,
};
const springCrop: PlantScheduleInput = {
  id: 'tomat', commonName: 'Tomat', emoji: '🍅',
  sowIndoorsDaysBeforeFrost: 42, directSowDaysBeforeFrost: null,
  transplantDaysAfterFrost: 7, autumnPlantDaysBeforeFirstFrost: null,
  daysToMaturityMin: 60, daysToMaturityMax: 80,
};

// A DB row carrying the schedule columns. `slug` is present on the catalog/zone
// queries but absent on the bed-nested "planted" query.
const baseRow = {
  id: 'uuid-123',
  slug: 'morot',
  common_name: 'Morot',
  emoji: '🥕',
  sow_indoors_days_before_frost: null,
  direct_sow_days_before_frost: 14,
  transplant_days_after_frost: null,
  days_to_maturity_min: 60,
  days_to_maturity_max: 80,
  autumn_plant_days_before_first_frost: null,
};

test('toPlantScheduleInput uses slug as id when present (catalog/zone query)', () => {
  const input = toPlantScheduleInput(baseRow);
  assert.equal(input.id, 'morot');
  assert.equal(input.commonName, 'Morot');
  assert.equal(input.emoji, '🥕');
  assert.equal(input.directSowDaysBeforeFrost, 14);
  assert.equal(input.daysToMaturityMin, 60);
  assert.equal(input.daysToMaturityMax, 80);
});

test('toPlantScheduleInput falls back to id when slug is absent (planted bed query)', () => {
  const { slug, ...noSlug } = baseRow;
  void slug;
  const input = toPlantScheduleInput(noSlug);
  assert.equal(input.id, 'uuid-123');
});

test('frostContextForZone carries the zone spring and autumn frost MDs', () => {
  const z2 = SWEDISH_ZONES.find((z) => z.id === 'Z2')!;
  const ctx = frostContextForZone(z2);
  assert.equal(ctx.lastFrostMD, z2.lastFrostMD);
  assert.equal(ctx.firstFrostMD, z2.firstFrostMD);
});

test('scheduleForYear keeps autumn crops even when firstFrostMD is only inferred', () => {
  // ctx has NO firstFrostMD — it must be inferred so the autumn event survives.
  const events = scheduleForYear({ lastFrostMD: '04-15' }, [autumnCrop], 2026);
  const autumn = events.find((e) => e.kind === 'plant_autumn');
  assert.ok(autumn, 'expected a plant_autumn event');
  assert.equal(autumn.date.getFullYear(), 2026);
});

test('scheduleForYear builds events in the requested calendar year', () => {
  const events = scheduleForYear({ lastFrostMD: '05-01' }, [springCrop], 2027);
  const sow = events.find((e) => e.kind === 'sow_indoors');
  assert.ok(sow, 'expected a sow_indoors event');
  assert.equal(sow.date.getFullYear(), 2027);
});

test('scheduleForWindow keeps every event inside [now, now+365) and sorts ascending', () => {
  const now = new Date(2026, 5, 9); // 9 June 2026, local
  const end = new Date(2027, 5, 9);
  const events = scheduleForWindow({ lastFrostMD: '05-01' }, [springCrop, autumnCrop], now);
  assert.ok(events.length > 0);
  for (const e of events) {
    assert.ok(e.date >= now && e.date < end, `out of window: ${e.kind} ${e.date.toISOString()}`);
  }
  for (let i = 1; i < events.length; i++) {
    assert.ok(events[i].date.getTime() >= events[i - 1].date.getTime(), 'not sorted ascending');
  }
});

test('scheduleForWindow rolls a past spring event to next year exactly once', () => {
  const now = new Date(2026, 5, 9); // sow_indoors for 05-01 frost falls in March — already past
  const sows = scheduleForWindow({ lastFrostMD: '05-01' }, [springCrop], now)
    .filter((e) => e.kind === 'sow_indoors');
  assert.equal(sows.length, 1, 'spring sow should appear exactly once');
  assert.equal(sows[0].date.getFullYear(), 2027);
});
