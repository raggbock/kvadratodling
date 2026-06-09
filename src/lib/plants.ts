// Plant read access — the single source of truth for querying the `plants`
// table. Each per-view fetcher owns its select string and the row→DTO mapping,
// so pages stop hand-writing `.from('plants').select(...)` and the schedule
// select string stops being duplicated across two pages.
//
// Selects are string literals (not joined arrays) so supabase-js keeps inferring
// the row shape — a mapper that reads an unselected column fails at compile time.

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/utils/supabase/database.types';
import type { PlantCardPlant } from '@/components/PlantCard';
import { type PlantScheduleInput } from './plantSchedule';
import { toPlantScheduleInput } from './scheduleForFrost';

type Client = SupabaseClient<Database>;

// --- Field sets (one place per view) -------------------------------------
const CARD_FIELDS =
  'slug, common_name, english_name, emoji, plants_per_sqft, sun_requirement, water_need, days_to_maturity_min, days_to_maturity_max, description, tags';
const SCHEDULE_FIELDS =
  'id, slug, common_name, emoji, sow_indoors_days_before_frost, direct_sow_days_before_frost, transplant_days_after_frost, days_to_maturity_min, days_to_maturity_max, autumn_plant_days_before_first_frost';
const PALETTE_FIELDS = 'slug, common_name, emoji, plants_per_sqft';
const DETAIL_FIELDS =
  'id, slug, common_name, english_name, scientific_name, family, emoji, plants_per_sqft, sun_requirement, water_need, days_to_maturity_min, days_to_maturity_max, frost_tolerant, sow_indoors_days_before_frost, direct_sow_days_before_frost, transplant_days_after_frost, description, tips, pests, diseases, tags, zones_min, zones_max, zones_note';

// --- Palette -------------------------------------------------------------
export interface PlantPaletteItem {
  slug: string;
  name: string;
  emoji: string;
  plantsPerSqft: number;
}

/** Pure map of a DB row to a planner-palette item. `plants_per_sqft` arrives as
 *  a string from Postgres numeric, so it's coerced to a number. */
export function toPlantPaletteItem(row: {
  slug: string;
  common_name: string;
  emoji: string;
  plants_per_sqft: number;
}): PlantPaletteItem {
  return {
    slug: row.slug,
    name: row.common_name,
    emoji: row.emoji,
    plantsPerSqft: Number(row.plants_per_sqft),
  };
}

// --- Fetchers ------------------------------------------------------------

/** Active plants for the public catalog list (card shape). */
export async function fetchCatalogList(db: Client): Promise<PlantCardPlant[]> {
  const { data } = await db
    .from('plants')
    .select(CARD_FIELDS)
    .eq('is_active', true)
    .order('common_name');
  return data ?? [];
}

/** Active plants mapped to schedule inputs (used by both schedule pages). */
export async function fetchPlantsForSchedule(db: Client): Promise<PlantScheduleInput[]> {
  const { data } = await db
    .from('plants')
    .select(SCHEDULE_FIELDS)
    .eq('is_active', true)
    .order('common_name');
  return (data ?? []).map(toPlantScheduleInput);
}

/** Active plants as planner-palette items. */
export async function fetchPlantPalette(db: Client): Promise<PlantPaletteItem[]> {
  const { data } = await db
    .from('plants')
    .select(PALETTE_FIELDS)
    .eq('is_active', true)
    .order('common_name');
  return (data ?? []).map(toPlantPaletteItem);
}

/** Full detail row for a single plant, or null if not found. */
export async function fetchPlantDetail(db: Client, slug: string) {
  const { data } = await db.from('plants').select(DETAIL_FIELDS).eq('slug', slug).single();
  return data;
}
