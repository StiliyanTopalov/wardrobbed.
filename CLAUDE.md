# CLAUDE.md — конвенции за wardrobbed

Спецификацията е в `SPEC.md` — тя е източникът на истина. Работим на етапи; не започвай следващ етап без одобрение.

**Текущ етап:** 1 — Гардероб (планиране). Етап 0 приет на 2026-12-19.

**Инфраструктура:** Supabase проект `nldgnpcitedbtqmwelup` (свързан с CLI) · Vercel проект `wardrobbed` → https://wardrobbed.vercel.app (засега deploy ръчно с `vercel deploy --prod`; GitHub auto-deploy не е свързан) · GitHub `StiliyanTopalov/wardrobbed.`

## Структура

```
app/                  Expo Router routes
  _layout.tsx         root: providers + центрирана колона (max 480px)
  login.tsx           вход с email + парола
  (tabs)/             5-те таба: index (Днес), wardrobe, inspo, outfits, profile
src/
  theme.ts            ВСИЧКИ дизайн токени (цветове, отстъпи, радиуси, шрифтове)
  components/         преизползваеми UI компоненти
  lib/
    supabase.ts       единственият Supabase клиент
    auth.tsx          AuthProvider / useAuth
    taxonomy.ts       enum-и на таксономията + български етикети
supabase/
  migrations/         SQL миграции (схема, RLS, buckets)
  functions/          Edge Functions (Deno); _shared/prompts/ за AI промптовете
public/               index.html шаблон, manifest.json, PWA икони
```

## Конвенции

- UI текстовете са на **български**; кодът, имената и commit-ите са на английски.
- TypeScript `strict`, без `any`. Import alias: `@/` → `src/`.
- Никакви стилови стойности на ръка — само от `@/theme`.
- Таксономията живее на 2 места: `src/lib/taxonomy.ts` и check constraints в SQL. Промяна → и двете + нова миграция.
- **Сигурност:** никакви тайни във frontend-а (само `EXPO_PUBLIC_*` са в bundle-а). Claude/Search/Google ключове → Supabase secrets. RLS на всяка таблица. Buckets са private; файловете са под `{user_id}/...`; показване чрез signed URLs.
- AI отговорите се валидират със zod; несъществуващи `item_id` се изхвърлят. `match_score` се смята в кода.
- `user_edited_fields` на item никога не се презаписват от AI.
- Питай преди: платени услуги, големи зависимости, промяна на модела на данните след Етап 1, необратими действия.

## Команди

- `npm run web` — dev · `npm run typecheck` · `npm run lint` · `npm run build:web`
- `npm run db:push` — миграции към свързания Supabase проект · `npm run db:types` — генерира типове

## Бележки

- Web output е `single` (SPA), не `static` — supabase-js ползва storage при init и не е SSR-safe. HTML шаблонът е `public/index.html`.
- Потребителят е само един; регистрацията в Supabase е изключена, user-ът е създаден ръчно от dashboard-а.
