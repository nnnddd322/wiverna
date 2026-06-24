import type { PostgrestSingleResponse } from '@supabase/supabase-js';

/**
 * Unwraps a Supabase query response, throwing on error.
 * Replaces the repeated `if (error) throw error; return data;` pattern.
 */
export async function supabaseQuery<T>(
  query: PromiseLike<PostgrestSingleResponse<T>>
): Promise<T> {
  const { data, error } = await query;
  if (error) throw error;
  return data as T;
}
