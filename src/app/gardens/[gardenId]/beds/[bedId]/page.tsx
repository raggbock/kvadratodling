import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/utils/supabase/server';
import { getCompanionMap } from '@/lib/companions';
import BedPlanner from './BedPlanner';

export default async function BedPage({
  params,
}: {
  params: Promise<{ gardenId: string; bedId: string }>;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const { gardenId, bedId } = await params;
  const { data: bed } = await supabase
    .from('beds')
    .select('id, name, rows, cols, width_cm, length_cm, garden:gardens(name), planting_slots(id, row, col, plant:plants(slug, common_name))')
    .eq('id', bedId)
    .eq('garden_id', gardenId)
    .single();

  if (!bed) notFound();

  const garden = bed.garden as unknown as { name: string } | null;
  if (!garden) notFound();

  const { data: dbPlants } = await supabase
    .from('plants')
    .select('slug, common_name, emoji, plants_per_sqft')
    .eq('is_active', true)
    .order('common_name');

  const palette = (dbPlants ?? []).map((p) => ({
    slug: p.slug,
    name: p.common_name,
    emoji: p.emoji,
    plantsPerSqft: Number(p.plants_per_sqft),
  }));

  // Symmetric companion map over the whole catalog — the planner doesn't care
  // which way a relationship happens to be stored. See lib/companions.ts.
  const companionMap = await getCompanionMap(supabase);

  const slots = bed.planting_slots as unknown as {
    row: number;
    col: number;
    plant: { slug: string; common_name: string } | null;
  }[];
  const initialSlots = slots.map((s) => {
    const paletteMatch = s.plant ? palette.find((p) => p.slug === s.plant!.slug) : null;
    return {
      row: s.row,
      col: s.col,
      plantSlug: s.plant?.slug ?? null,
      plantEmoji: paletteMatch?.emoji ?? null,
      plantName: s.plant?.common_name ?? null,
    };
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-2 text-sm text-text-subtle">
        <Link href="/gardens" className="hover:text-brand-emphasis">
          Mina odlingar
        </Link>{' '}
        /{' '}
        <Link href={`/gardens/${gardenId}`} className="hover:text-brand-emphasis">
          {garden.name}
        </Link>{' '}
        /
      </div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-text-default">{bed.name}</h1>
          <p className="mt-1 text-sm text-text-subtle">
            {bed.width_cm ?? bed.cols * 30}×{bed.length_cm ?? bed.rows * 30} cm
            &mdash; {bed.cols} × {bed.rows} rutor
            {((bed.width_cm ?? bed.cols * 30) > bed.cols * 30 ||
              (bed.length_cm ?? bed.rows * 30) > bed.rows * 30) && (
              <span className="ml-2 text-xs text-status-warning">
                (planeras som {bed.cols * 30}×{bed.rows * 30} cm — resten är utanför rutnätet)
              </span>
            )}
          </p>
        </div>
        <Link
          href={`/gardens/${gardenId}`}
          className="inline-flex items-center gap-1.5 rounded-md border border-border-default bg-surface-default px-3 py-2 text-sm font-medium text-text-default hover:bg-surface-subtle"
        >
          ← Tillbaka till {garden.name}
        </Link>
      </div>

      <BedPlanner
        bedId={bedId}
        rows={bed.rows}
        cols={bed.cols}
        initialSlots={initialSlots}
        palette={palette}
        companions={companionMap}
      />
    </div>
  );
}
