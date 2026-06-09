// Plant companion/antagonist relationships: fetch + materialization into the
// two shapes the UI needs.
//
// The DB stores each relationship once and directed (plant_id, other_plant_id,
// relationship). Two callers need it two ways:
//   * the catalog detail page wants ONE plant's related plants, split into
//     companion/antagonist lists with display fields + notes (directed);
//   * the planner wants a symmetric slug→{companions,antagonists} map over the
//     whole catalog (bidirectional).
//
// This module owns both the fragile FK-disambiguation strings (in fetchCompatRows)
// and the materialization logic (the pure toCompanion* transforms, tested here).

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/utils/supabase/database.types';
import type { CompanionMap } from './companionConflicts';

type Client = SupabaseClient<Database>;

export type Relationship = 'companion' | 'antagonist';

/** The related plant, with the display fields both queries now select. */
export interface CompatPlantRef {
  slug: string;
  common_name: string;
  emoji: string;
}

/** A normalized compatibility row. `plant` (the current plant's slug) is null on
 *  the detail query, where the plant is implied by the filter. */
export interface CompatRow {
  relationship: Relationship;
  plant: string | null;
  other: CompatPlantRef | null;
  notes: string | null;
}

export interface CompanionDetailEntry {
  slug: string;
  common_name: string;
  emoji: string;
  notes: string | null;
}

export interface CompanionDetail {
  companions: CompanionDetailEntry[];
  antagonists: CompanionDetailEntry[];
}

/** Bidirectional view: a symmetric slug→{companions,antagonists} map over a set
 *  of rows. Each directed row is inserted both ways (the planner doesn't care
 *  which direction a relationship happens to be stored), deduped so reciprocal
 *  rows don't double-insert. Rows missing either endpoint are skipped. */
export function toCompanionMap(rows: CompatRow[]): CompanionMap {
  const map: CompanionMap = {};
  const ensure = (slug: string) => (map[slug] ??= { companions: [], antagonists: [] });
  const seen = new Set<string>();
  for (const row of rows) {
    if (!row.plant || !row.other) continue;
    const a = row.plant;
    const b = row.other.slug;
    const bucket = row.relationship === 'companion' ? 'companions' : 'antagonists';
    for (const [x, y] of [[a, b], [b, a]] as [string, string][]) {
      const key = `${x}|${row.relationship}|${y}`;
      if (seen.has(key)) continue;
      seen.add(key);
      ensure(x)[bucket].push(y);
    }
  }
  return map;
}

/** Directed view: one plant's rows split into companion/antagonist lists. */
export function toCompanionDetail(rows: CompatRow[]): CompanionDetail {
  const companions: CompanionDetailEntry[] = [];
  const antagonists: CompanionDetailEntry[] = [];
  for (const row of rows) {
    if (!row.other) continue;
    const entry: CompanionDetailEntry = {
      slug: row.other.slug,
      common_name: row.other.common_name,
      emoji: row.other.emoji,
      notes: row.notes,
    };
    (row.relationship === 'companion' ? companions : antagonists).push(entry);
  }
  return { companions, antagonists };
}

// --- Fetch layer ---------------------------------------------------------
// The single place the fragile FK-disambiguation strings live. Both variants
// normalize PostgREST's loosely-typed FK-join result into CompatRow[].

/** Fetch compatibility rows. With `plantId`, returns that plant's rows (detail);
 *  without it, the whole catalog (for the bidirectional map). */
export async function fetchCompatRows(
  client: Client,
  opts?: { plantId?: string },
): Promise<CompatRow[]> {
  if (opts?.plantId) {
    const { data } = await client
      .from('plant_compatibility')
      .select(
        'relationship, notes, other:plants!plant_compatibility_other_plant_id_fkey(slug, common_name, emoji)',
      )
      .eq('plant_id', opts.plantId);
    const rows = (data ?? []) as unknown as Array<{
      relationship: Relationship;
      notes: string | null;
      other: CompatPlantRef | null;
    }>;
    return rows.map((r) => ({ relationship: r.relationship, plant: null, other: r.other, notes: r.notes }));
  }
  const { data } = await client
    .from('plant_compatibility')
    .select(
      'relationship, plant:plants!plant_compatibility_plant_id_fkey(slug), other:plants!plant_compatibility_other_plant_id_fkey(slug, common_name, emoji)',
    );
  const rows = (data ?? []) as unknown as Array<{
    relationship: Relationship;
    plant: { slug: string } | null;
    other: CompatPlantRef | null;
  }>;
  return rows.map((r) => ({ relationship: r.relationship, plant: r.plant?.slug ?? null, other: r.other, notes: null }));
}

/** One plant's companions/antagonists for the catalog detail page. */
export async function getCompanionDetail(client: Client, plantId: string): Promise<CompanionDetail> {
  return toCompanionDetail(await fetchCompatRows(client, { plantId }));
}

/** The symmetric companion map over the whole catalog for the planner. */
export async function getCompanionMap(client: Client): Promise<CompanionMap> {
  return toCompanionMap(await fetchCompatRows(client));
}
