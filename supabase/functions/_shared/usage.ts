import type { SupabaseClient } from '@supabase/supabase-js';

import { HttpError } from './http.ts';

const DEFAULT_LIMIT = 60;

/** Макс. N AI заявки на час на потребител (брои се от ai_usage). */
export async function enforceRateLimit(supabase: SupabaseClient, userId: string): Promise<void> {
  const limit = Number(Deno.env.get('AI_RATE_LIMIT_PER_HOUR') ?? DEFAULT_LIMIT) || DEFAULT_LIMIT;
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count, error } = await supabase
    .from('ai_usage')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('created_at', since);
  if (error) throw error;
  if ((count ?? 0) >= limit) {
    throw new HttpError(429, 'rate_limited', `Лимитът от ${limit} AI заявки на час е достигнат.`);
  }
}

export async function logUsage(
  supabase: SupabaseClient,
  row: { userId: string; fn: string; model: string; inputTokens: number; outputTokens: number },
): Promise<void> {
  const { error } = await supabase.from('ai_usage').insert({
    user_id: row.userId,
    function: row.fn,
    model: row.model,
    input_tokens: row.inputTokens,
    output_tokens: row.outputTokens,
  });
  // Логът не бива да чупи отговора към потребителя.
  if (error) console.error('ai_usage insert failed', error);
}
