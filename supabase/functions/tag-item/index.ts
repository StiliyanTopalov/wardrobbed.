/**
 * tag-item: снимка на дреха (с махнат фон) → AI етикети по таксономията.
 * Вход:  { image_base64, media_type, brand?, size? }
 * Изход: { tags: TagItemResult, model }
 */
import { z } from 'zod';

import { requireUser } from '../_shared/auth.ts';
import { callStructured, modelFor } from '../_shared/claude.ts';
import { corsHeaders, errorResponse, HttpError, json } from '../_shared/http.ts';
import { TAG_ITEM_SYSTEM, tagItemUserText } from '../_shared/prompts/tagItem.ts';
import { normalizeTagResult, TagItemModelSchema } from '../_shared/tagItem.ts';
import { enforceRateLimit, logUsage } from '../_shared/usage.ts';

// ~1.5 MB base64 ≈ 1.1 MB изображение; клиентът праща ~768px, ~100 KB.
const MAX_BASE64_LENGTH = 1_500_000;

const InputSchema = z.object({
  image_base64: z.string().min(100).max(MAX_BASE64_LENGTH),
  media_type: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  brand: z.string().max(80).nullish(),
  size: z.string().max(20).nullish(),
});

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: { code: 'method', message: 'POST only' } }, 405);

  try {
    const { userId, supabase } = await requireUser(req);

    const parsedInput = InputSchema.safeParse(await req.json().catch(() => null));
    if (!parsedInput.success) throw new HttpError(400, 'bad_input', 'Невалидни входни данни.');
    const input = parsedInput.data;

    await enforceRateLimit(supabase, userId);

    const model = modelFor('fast');
    const usage = { input: 0, output: 0 };
    try {
      const raw = await callStructured({
        model,
        system: TAG_ITEM_SYSTEM,
        schema: TagItemModelSchema,
        effort: 'low',
        content: [
          {
            type: 'image',
            source: { type: 'base64', media_type: input.media_type, data: input.image_base64 },
          },
          { type: 'text', text: tagItemUserText({ brand: input.brand, size: input.size }) },
        ],
        onUsage: (i, o) => {
          usage.input += i;
          usage.output += o;
        },
      });
      return json({ tags: normalizeTagResult(raw), model });
    } finally {
      if (usage.input || usage.output) {
        await logUsage(supabase, {
          userId,
          fn: 'tag-item',
          model,
          inputTokens: usage.input,
          outputTokens: usage.output,
        });
      }
    }
  } catch (err) {
    return errorResponse(err);
  }
});
