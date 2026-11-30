import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getStation } from '@/lib/data/stations';
import { ApiError, handleRouteError } from '@/lib/api/errors';
import { idParamsSchema, type IdRouteContext } from '@/lib/api/validation';

export const dynamic = 'force-dynamic';

/** One station. */
export async function GET(_request: Request, { params }: IdRouteContext) {
  try {
    const { id } = idParamsSchema.parse(await params);
    const db = await createSupabaseServerClient();
    const station = await getStation(db, id);
    if (!station) throw new ApiError(404, 'NOT_FOUND', 'Stasiun tidak ditemukan.');
    return NextResponse.json({ station });
  } catch (err) {
    return handleRouteError(err);
  }
}
