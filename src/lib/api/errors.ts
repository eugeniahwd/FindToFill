import { NextResponse } from 'next/server';
import { z, ZodError } from 'zod';
import { SupabaseConfigError } from '@/lib/supabase/env';
import { ApiError, type ApiErrorBody, type ApiErrorCode } from './apiError';

export { ApiError, type ApiErrorBody, type ApiErrorCode };

// Built-in validation messages reach users through VALIDATION_ERROR, so they are Indonesian too.
z.config(z.locales.id());

export function errorResponse(status: number, code: ApiErrorCode, message: string): NextResponse<ApiErrorBody> {
  return NextResponse.json({ error: { code, message } }, { status });
}

/** Maps any thrown value to { error: { code, message } } without leaking stack traces or internals. */
export function handleRouteError(err: unknown): NextResponse<ApiErrorBody> {
  if (err instanceof ApiError) {
    return errorResponse(err.status, err.code, err.message);
  }
  if (err instanceof ZodError) {
    const issue = err.issues[0];
    const path = issue?.path.join('.');
    const message = issue ? (path ? `${path}: ${issue.message}` : issue.message) : 'Data tidak valid.';
    return errorResponse(400, 'VALIDATION_ERROR', message);
  }
  if (err instanceof SupabaseConfigError) {
    return errorResponse(503, 'SERVICE_UNAVAILABLE', 'Server belum dikonfigurasi.');
  }

  // Log only the error type, never request data or personal data.
  console.error('Unhandled route error:', err instanceof Error ? err.name : typeof err);
  return errorResponse(500, 'INTERNAL_ERROR', 'Terjadi kesalahan. Coba lagi.');
}

/** Converts a Supabase/PostgREST error into an ApiError. Database details are not exposed. */
export function fromDatabaseError(error: { code?: string; message?: string }): ApiError {
  switch (error.code) {
    case '23505':
      return new ApiError(409, 'CONFLICT', 'Data ini sudah ada.');
    case '23503':
      return new ApiError(400, 'VALIDATION_ERROR', 'Data yang dirujuk tidak ditemukan.');
    case '23514':
    case '22P02':
      return new ApiError(400, 'VALIDATION_ERROR', 'Data tidak valid.');
    case '42501':
      return new ApiError(403, 'FORBIDDEN', 'Kamu tidak punya izin untuk ini.');
    case 'PGRST116':
      return new ApiError(404, 'NOT_FOUND', 'Data tidak ditemukan.');
    default:
      // Network failure or paused free-tier project.
      if (!error.code || error.message?.includes('fetch failed')) {
        return new ApiError(503, 'SERVICE_UNAVAILABLE', 'Database sedang tidak dapat dihubungi. Coba lagi sebentar.');
      }
      return new ApiError(500, 'INTERNAL_ERROR', 'Terjadi kesalahan. Coba lagi.');
  }
}
