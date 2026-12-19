import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { HttpError } from './http.ts';

function publicKey(): string {
  // Нов формат ключове (publishable) или legacy anon — което е налично.
  const legacy = Deno.env.get('SUPABASE_ANON_KEY');
  if (legacy) return legacy;
  const keys = Deno.env.get('SUPABASE_PUBLISHABLE_KEYS');
  if (keys) {
    const parsed = JSON.parse(keys) as Record<string, string>;
    const first = Object.values(parsed)[0];
    if (first) return first;
  }
  throw new Error('No Supabase public key in env');
}

export type AuthedContext = {
  userId: string;
  /** Клиент с JWT-то на потребителя → всички заявки минават през RLS. */
  supabase: SupabaseClient;
};

/**
 * Проверява JWT-то на потребителя (подпис + валидност) чрез Supabase Auth.
 * Не ползваме service role: всичко става с правата на потребителя.
 */
export async function requireUser(req: Request): Promise<AuthedContext> {
  const header = req.headers.get('Authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) throw new HttpError(401, 'unauthorized', 'Липсва вход.');

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, publicKey(), {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) throw new HttpError(401, 'unauthorized', 'Невалидна сесия.');

  return { userId: data.user.id, supabase };
}
