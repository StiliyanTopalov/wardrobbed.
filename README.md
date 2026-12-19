# wardrobbed

Личен дигитален гардероб с AI стилист. Пълна спецификация: [SPEC.md](SPEC.md).

**Стек:** Expo + Expo Router + TypeScript (web/PWA първо, Android после) · Supabase (Postgres, Auth, Storage, Edge Functions) · Claude API (само от Edge Functions) · Vercel.

## Локално пускане

Изисква Node.js LTS (с npm).

```bash
npm install
cp .env.example .env          # попълни EXPO_PUBLIC_SUPABASE_URL и EXPO_PUBLIC_SUPABASE_ANON_KEY
npm run web                   # http://localhost:8081
```

Отвори DevTools → mobile viewport (напр. iPhone 14), за да тестваш като на телефон.

## Env променливи

| Име                                        | Къде             | Бележка                                        |
| ------------------------------------------ | ---------------- | ---------------------------------------------- |
| `EXPO_PUBLIC_SUPABASE_URL`                 | `.env` + Vercel  | публично                                       |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY`            | `.env` + Vercel  | публично; достъпът се пази от RLS              |
| `ANTHROPIC_API_KEY`                        | Supabase secrets | **само** в Edge Functions (Етап 1+)            |
| `CLAUDE_MODEL_FAST` / `CLAUDE_MODEL_SMART` | Supabase secrets | напр. `claude-haiku-5-5` / `claude-sonnet-5-5` |

Supabase secrets се задават с:

```bash
npx supabase secrets set ANTHROPIC_API_KEY=... CLAUDE_MODEL_FAST=claude-haiku-5-5 CLAUDE_MODEL_SMART=claude-sonnet-5-5
```

## База данни (Supabase)

```bash
npx supabase login                       # веднъж
npx supabase link --project-ref <ref>    # ref е в URL-а на проекта
npm run db:push                          # прилага supabase/migrations/*
npm run db:types                         # генерира src/lib/database.types.ts
```

Нова промяна в схемата → нов файл в `supabase/migrations/` (никога не редактирай приложена миграция).

## Deploy (Vercel)

Repo-то е свързано с Vercel; всеки push в `main` deploy-ва автоматично. Настройките са във `vercel.json` (build: `npx expo export -p web`, output: `dist`, SPA rewrites). В Vercel → Settings → Environment Variables добави двете `EXPO_PUBLIC_*` променливи.

Ръчно: `npm run build:web` и `npx vercel deploy --prod`.

## Edge Functions

```bash
npm run check:functions     # deno type-check
npm run deploy:functions    # deploy (JWT се проверява в кода → --no-verify-jwt)
```

Secrets (веднъж): `ANTHROPIC_API_KEY`, `CLAUDE_MODEL_FAST`, `CLAUDE_MODEL_SMART`, `AI_RATE_LIMIT_PER_HOUR`.

## Скриптове

- `npm run web` — dev сървър за web
- `npm test` — unit тестове (Jest)
- `npm run lint` / `npm run typecheck` / `npm run format`
- `npm run build:web` — production web build в `dist/`
