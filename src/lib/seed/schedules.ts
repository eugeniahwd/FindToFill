import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, TableInsert } from '../supabase/database.types';

// Used by scripts/seed.ts (ts-node), so imports here are relative, not "@/".

const BATCH_SIZE = 500;

type ScheduleInsert = TableInsert<'schedules'>;

const keyOf = (s: ScheduleInsert) => [s.station_id, s.line, s.direction, s.day_type, s.departure_time].join('|');

/**
 * Every stored departure of these stations. The API returns at most a page per request
 * (1000 rows by default), so read until a page comes back empty.
 */
async function readAllSchedules(db: SupabaseClient<Database>, stationIds: string[]) {
  const all: ScheduleInsert[] = [];
  for (;;) {
    const { data, error } = await db
      .from('schedules')
      .select('station_id, line, direction, day_type, departure_time')
      .in('station_id', stationIds)
      .order('id')
      .range(all.length, all.length + BATCH_SIZE - 1);
    if (error) throw new Error(`schedules: ${error.message}`);
    if (data.length === 0) return all;
    all.push(...data);
  }
}

/** Inserts the departures that are not in the table yet and returns how many were added. */
export async function insertMissingSchedules(
  db: SupabaseClient<Database>,
  stationIds: string[],
  rows: ScheduleInsert[],
): Promise<number> {
  const seen = new Set((await readAllSchedules(db, stationIds)).map(keyOf));

  const toInsert = rows.filter((row) => {
    const key = keyOf(row);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  for (let i = 0; i < toInsert.length; i += BATCH_SIZE) {
    const { error: insertError } = await db.from('schedules').insert(toInsert.slice(i, i + BATCH_SIZE));
    if (insertError) throw new Error(`schedules: ${insertError.message}`);
  }
  return toInsert.length;
}
