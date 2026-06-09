import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toCompanionDetail, toCompanionMap, type CompatRow } from './companions';
import { findConflictCells } from './companionConflicts';

const other = (slug: string) => ({ slug, common_name: slug, emoji: '🌱' });

test('toCompanionDetail splits a plant\'s rows into companion and antagonist buckets', () => {
  const rows: CompatRow[] = [
    { relationship: 'companion', plant: null, other: other('morot'), notes: 'bra ihop' },
    { relationship: 'antagonist', plant: null, other: other('dill'), notes: null },
  ];
  const detail = toCompanionDetail(rows);
  assert.equal(detail.companions.length, 1);
  assert.equal(detail.companions[0].slug, 'morot');
  assert.equal(detail.companions[0].notes, 'bra ihop');
  assert.equal(detail.antagonists.length, 1);
  assert.equal(detail.antagonists[0].slug, 'dill');
});

test('toCompanionDetail drops rows whose other plant is null and handles empty input', () => {
  const rows: CompatRow[] = [
    { relationship: 'companion', plant: null, other: null, notes: null },
  ];
  const detail = toCompanionDetail(rows);
  assert.equal(detail.companions.length, 0);
  assert.equal(detail.antagonists.length, 0);
  const empty = toCompanionDetail([]);
  assert.deepEqual(empty, { companions: [], antagonists: [] });
});

test('toCompanionMap makes a single directed row symmetric and buckets by relationship', () => {
  const rows: CompatRow[] = [
    { relationship: 'antagonist', plant: 'morot', other: other('dill'), notes: null },
  ];
  const map = toCompanionMap(rows);
  assert.deepEqual(map['morot'].antagonists, ['dill']);
  assert.deepEqual(map['dill'].antagonists, ['morot']);
  assert.deepEqual(map['morot'].companions, []);
});

test('toCompanionMap does not double-insert when the DB stores a relationship both ways', () => {
  const rows: CompatRow[] = [
    { relationship: 'companion', plant: 'morot', other: other('lok'), notes: null },
    { relationship: 'companion', plant: 'lok', other: other('morot'), notes: null }, // reciprocal
  ];
  const map = toCompanionMap(rows);
  assert.deepEqual(map['morot'].companions, ['lok']);
  assert.deepEqual(map['lok'].companions, ['morot']);
});

test('pipeline: a one-way stored antagonism flags conflicts symmetrically on the grid', () => {
  // DB stores only morot→dill. The planner must still flag dill placed next to morot.
  const map = toCompanionMap([
    { relationship: 'antagonist', plant: 'morot', other: other('dill'), notes: null },
  ]);
  const planted = new Map<string, string>([
    ['0:0', 'morot'],
    ['0:1', 'dill'], // orthogonally adjacent
  ]);
  const conflicts = findConflictCells(planted, map);
  assert.ok(conflicts.has('0:0'));
  assert.ok(conflicts.has('0:1'));
});
