import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import type { z } from 'zod';

import { HttpError } from './http.ts';

let client: Anthropic | null = null;
function getClient(): Anthropic {
  // Ключът идва от Supabase secret ANTHROPIC_API_KEY (SDK-то го чете от env).
  client ??= new Anthropic();
  return client;
}

export function modelFor(kind: 'fast' | 'smart'): string {
  const name = Deno.env.get(kind === 'fast' ? 'CLAUDE_MODEL_FAST' : 'CLAUDE_MODEL_SMART');
  if (!name) throw new Error(`Missing CLAUDE_MODEL_${kind.toUpperCase()}`);
  return name;
}

type CallOptions<S extends z.ZodType> = {
  model: string;
  system: string;
  content: Anthropic.ContentBlockParam[];
  schema: S;
  maxTokens?: number;
  effort?: 'low' | 'medium' | 'high';
  /** Вика се след ВСЕКИ отговор (и неуспешните), за логване в ai_usage. */
  onUsage: (inputTokens: number, outputTokens: number) => void;
};

/**
 * Една заявка със structured output (JSON по zod схема).
 * При невалиден/непарснат отговор → 1 повторен опит, после грешка към клиента.
 */
export async function callStructured<S extends z.ZodType>(
  opts: CallOptions<S>,
): Promise<z.infer<S>> {
  for (let attempt = 1; attempt <= 2; attempt++) {
    let response;
    try {
      response = await getClient().messages.parse({
        model: opts.model,
        max_tokens: opts.maxTokens ?? 4000,
        system: opts.system,
        messages: [{ role: 'user', content: opts.content }],
        output_config: {
          format: zodOutputFormat(opts.schema),
          effort: opts.effort ?? 'low',
        },
      });
    } catch (err) {
      throw mapApiError(err);
    }

    opts.onUsage(response.usage.input_tokens, response.usage.output_tokens);

    if (response.stop_reason === 'refusal') {
      throw new HttpError(422, 'refused', 'AI отказа да обработи тази снимка.');
    }

    const parsed = opts.schema.safeParse(response.parsed_output);
    if (response.stop_reason !== 'max_tokens' && parsed.success) {
      return parsed.data;
    }
    console.warn(`structured output invalid (attempt ${attempt})`, response.stop_reason);
  }

  throw new HttpError(502, 'invalid_ai_output', 'AI върна невалиден отговор.');
}

function mapApiError(err: unknown): HttpError {
  if (err instanceof Anthropic.RateLimitError) {
    return new HttpError(503, 'ai_busy', 'AI услугата е претоварена. Опитай пак след малко.');
  }
  if (
    err instanceof Anthropic.AuthenticationError ||
    err instanceof Anthropic.PermissionDeniedError
  ) {
    console.error('Anthropic auth error — check ANTHROPIC_API_KEY', err.message);
    return new HttpError(500, 'ai_config', 'AI ключът не е настроен правилно.');
  }
  if (err instanceof Anthropic.BadRequestError) {
    console.error('Anthropic bad request', err.message);
    const lowCredit = /credit balance/i.test(err.message);
    return new HttpError(
      lowCredit ? 402 : 400,
      lowCredit ? 'ai_no_credit' : 'ai_bad_request',
      lowCredit ? 'Няма кредит в Anthropic акаунта.' : 'AI отхвърли заявката.',
    );
  }
  if (err instanceof Anthropic.APIError) {
    console.error(`Anthropic API error ${err.status}`, err.message);
    return new HttpError(502, 'ai_error', 'Грешка от AI услугата.');
  }
  if (err instanceof Anthropic.APIConnectionError) {
    return new HttpError(504, 'ai_unreachable', 'AI услугата не отговаря.');
  }
  console.error(err);
  return new HttpError(500, 'internal', 'Вътрешна грешка.');
}
