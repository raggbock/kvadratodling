// Frost scheduling context — turns a Swedish growing zone (or a picked spring
// frost date) plus the plant catalog into dated sow/transplant/harvest events.
//
// This module owns the orchestration that previously lived, duplicated and
// untested, inside the odlingsschema and garden-schedule pages: mapping DB rows
// to schedule inputs, inferring the autumn frost date, converting MM-DD to a
// Date, and assembling single-year vs rolling-window schedules. Pages keep only
// the Supabase fetch and rendering.

import { computeSchedule, type PlantScheduleInput, type ScheduleEvent } from './plantSchedule';
import { firstFrostMDForLastFrostMD, type SwedishZone } from './zones';

/** A frost context: the spring last-frost MD, and optionally the autumn first-
 *  frost MD. When `firstFrostMD` is omitted it is inferred from `lastFrostMD`,
 *  so autumn-planted crops can never be silently dropped. */
export interface FrostContext {
  /** spring last-frost as "MM-DD" */
  lastFrostMD: string;
  /** autumn first-frost as "MM-DD"; inferred from lastFrostMD when omitted */
  firstFrostMD?: string;
}

/** Build a frost context from a known zone (both frost dates are known). */
export function frostContextForZone(zone: SwedishZone): FrostContext {
  return { lastFrostMD: zone.lastFrostMD, firstFrostMD: zone.firstFrostMD };
}

/** "MM-DD" → a local-midnight Date in `year`. Single source of truth for the
 *  MD→Date conversion, matching zones.ts' `new Date(year, m-1, d)` (local) and
 *  avoiding the local-vs-UTC string-parse path the garden page used before. */
function dateForMD(year: number, md: string): Date {
  const [month, day] = md.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** Resolve the autumn first-frost MD, inferring it from the spring MD when the
 *  context doesn't carry one. Centralizing this is what makes the dropped-
 *  autumn-crop failure mode structurally impossible. */
function resolveFirstFrostMD(ctx: FrostContext): string {
  return ctx.firstFrostMD ?? firstFrostMDForLastFrostMD(ctx.lastFrostMD);
}

/** Single-year schedule: every sow/transplant/harvest event for `year`. */
export function scheduleForYear(
  ctx: FrostContext,
  plants: PlantScheduleInput[],
  year: number,
): ScheduleEvent[] {
  const lastFrost = dateForMD(year, ctx.lastFrostMD);
  const firstFrost = dateForMD(year, resolveFirstFrostMD(ctx));
  return computeSchedule(lastFrost, plants, firstFrost);
}

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

/** Rolling-window schedule: events falling in `[now, now+days)`. Combines this
 *  year and next year so early-spring events for next season stay visible past
 *  the year boundary. `now` is injected so the result is deterministic. */
export function scheduleForWindow(
  ctx: FrostContext,
  plants: PlantScheduleInput[],
  now: Date,
  days = 365,
): ScheduleEvent[] {
  const start = startOfDay(now);
  const end = addDays(start, days);
  const year = start.getFullYear();
  return [...scheduleForYear(ctx, plants, year), ...scheduleForYear(ctx, plants, year + 1)]
    .filter((e) => e.date >= start && e.date < end)
    .sort((a, b) => a.date.getTime() - b.date.getTime());
}

/** A DB plant row carrying the columns the schedule needs. `slug` is present on
 *  the catalog/zone queries but absent on the bed-nested "planted" query, which
 *  only selects `id`. */
export interface PlantScheduleRow {
  id: string;
  slug?: string | null;
  common_name: string;
  emoji: string;
  sow_indoors_days_before_frost: number | null;
  direct_sow_days_before_frost: number | null;
  transplant_days_after_frost: number | null;
  days_to_maturity_min: number | null;
  days_to_maturity_max: number | null;
  autumn_plant_days_before_first_frost?: number | null;
}

/** Map a DB row to a PlantScheduleInput. The identifier prefers `slug` (so
 *  schedule events link to /catalog/[slug]) and falls back to `id` for the
 *  bed-nested query that doesn't select slug — preserving prior behavior. */
export function toPlantScheduleInput(row: PlantScheduleRow): PlantScheduleInput {
  return {
    id: row.slug ?? row.id,
    commonName: row.common_name,
    emoji: row.emoji,
    sowIndoorsDaysBeforeFrost: row.sow_indoors_days_before_frost,
    directSowDaysBeforeFrost: row.direct_sow_days_before_frost,
    transplantDaysAfterFrost: row.transplant_days_after_frost,
    autumnPlantDaysBeforeFirstFrost: row.autumn_plant_days_before_first_frost ?? null,
    daysToMaturityMin: row.days_to_maturity_min,
    daysToMaturityMax: row.days_to_maturity_max,
  };
}
