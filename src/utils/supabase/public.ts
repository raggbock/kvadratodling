import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

/**
 * Cookie-less Supabase client for PUBLIC data (plants, plant_compatibility —
 * RLS allows anon SELECT). Unlike `./server`, it never calls `cookies()`, so
 * pages that use it stay static / ISR-cacheable instead of being forced into
 * per-request rendering. Never use it for user-owned rows.
 */
export function createPublicClient() {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
