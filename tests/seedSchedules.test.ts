/**
 * @jest-environment node
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { insertMissingSchedules } from '@/lib/seed/schedules';
import type { Database, TableInsert } from '@/lib/supabase/database.types';

type Row = TableInsert<'schedules'>;

/** Supabase returns at most this many rows per request ("Max rows" in the API settings). */
const API_MAX_ROWS = 1000;

/** An in-memory schedules table that caps every read the way the Supabase API does. */
function fakeDb(table: Row[], maxRows = API_MAX_ROWS) {
  const select = () => {
    let from = 0;
    let to = Number.POSITIVE_INFINITY;
    const builder = {
      in: () => builder,
      order: () => builder,
      range: (start: number, end: number) => {
        from = start;
        to = end;
        return builder;
      },
      then: (resolve: (result: { data: Row[]; error: null }) => unknown) =>
        resolve({ data: table.slice(from, Math.min(to + 1, from + maxRows)), error: null }),
    };
    return builder;
  };
  const insert = async (rows: Row[]) => {
    table.push(...rows);
    return { error: null };
  };
  return { from: () => ({ select, insert }) } as unknown as SupabaseClient<Database>;
}

const departures = (count: number): Row[] =>
  Array.from({ length: count }, (_, i) => ({
    station_id: 's1',
    line: 'Bogor Line',
    direction: `Train ${i}`,
    day_type: 'weekday',
    departure_time: '05:00:00',
  }));

describe('insertMissingSchedules', () => {
  it('adds nothing when a timetable larger than one API page is already stored', async () => {
    const table = departures(2407);

    expect(await insertMissingSchedules(fakeDb(table), ['s1'], departures(2407))).toBe(0);
    expect(table).toHaveLength(2407);
  });

  it('still reads everything when the API page is smaller than expected', async () => {
    const table = departures(250);

    expect(await insertMissingSchedules(fakeDb(table, 100), ['s1'], departures(250))).toBe(0);
  });

  it('inserts only the missing departures, once each', async () => {
    const table = departures(2);

    const added = await insertMissingSchedules(fakeDb(table), ['s1'], [...departures(3), ...departures(3)]);

    expect(added).toBe(1);
    expect(table).toHaveLength(3);
  });
});
