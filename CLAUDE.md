# CLAUDE.md — конвенции за wardrobbed

Спецификацията е в `SPEC.md` — тя е източникът на истина. Работим на етапи; не започвай следващ етап без одобрение.

**Текущ етап:** 1 — Гардероб (имплементиран, чака тест и одобрение). Етап 0 приет на 2026-12-19.

**Инфраструктура:** Supabase проект `nldgnpcitedbtqmwelup` (свързан с CLI) · Vercel проект `wardrobbed` → https://wardrobbed.vercel.app (засега deploy ръчно с `vercel deploy --prod`; GitHub auto-deploy не е свързан) · GitHub `StiliyanTopalov/wardrobbed.`

## Структура

```
app/                    Expo Router routes
  _layout.tsx           root: providers + центрирана колона (max 480px)
  login.tsx             вход с email + парола
  (app)/                всичко зад вход (guard в (app)/_layout.tsx) + AddQueueProvider
    (tabs)/             5-те таба: index (Днес), wardrobe, inspo, outfits, profile
    add/index.tsx       опашка за добавяне (batch) · add/[id].tsx преглед/корекция
    item/[id].tsx       детайл/редакция/архив на дреха
src/
  theme.ts              ВСИЧКИ дизайн токени
  components/           UI: ItemForm, ItemImage, OptionSheet, Chip, ScreenHeader…
  features/add/         AddQueue (обработка по една снимка) + pickPhotos
  lib/
    supabase.ts         единственият клиент (типизиран с database.types.ts)
    taxonomy.ts         реекспорт на стойностите + български етикети
    fit.ts              логика за fit (SPEC 4.2) — чисти функции + тестове
    itemDraft.ts        чернова на дреха, сливане с AI, user_edited_fields
    items.ts            заявки за дрехи + извикване на tag-item
    storage.ts          upload + кеширани signed URLs
    images/             canvas обработка, removeBackground (web: imgly от CDN)
    __tests__/          Jest тестове за чистата логика
supabase/
  migrations/           SQL миграции (схема, RLS, buckets, item_wear_stats view)
  functions/
    _shared/            taxonomy.ts (ЕДИНСТВЕН източник), tagItem.ts (zod схема),
                        claude.ts, auth.ts, usage.ts (rate limit + ai_usage), prompts/
    tag-item/           Edge Function + deno.json (import map, фиксирани версии)
public/                 index.html шаблон, manifest.json, PWA икони
```

## Конвенции

- UI текстовете са на **български**; кодът, имената и commit-ите са на английски.
- TypeScript `strict`, без `any`. Import alias: `@/` → `src/`.
- Никакви стилови стойности на ръка — само от `@/theme`.
- Таксономията живее на 2 места: `supabase/functions/_shared/taxonomy.ts` (споделен от app и Edge Functions, без импорти) и check constraints в SQL. Промяна → и двете + нова миграция.
- `_shared/*.ts` файловете, ползвани и от app-а, импортират само bare `zod` (в Deno се мапва през deno.json) и относителни пътища с `.ts`.
- Edge Functions: JWT се проверява в кода (`requireUser`), deploy с `--no-verify-jwt`. Без service role — заявките минават с JWT-то на потребителя през RLS. Всяка AI заявка: rate limit → `callStructured` (zod structured output, 1 повторен опит) → `logUsage`.
- `@imgly/background-removal` (AGPL!) се зарежда от jsDelivr с фиксирана версия, защото Metro не бундълва onnxruntime-web. npm пакетът е само devDependency за типовете.
- React lint забранява setState в effect — ползвай "adjust state on prop change" или setState в async callback.
- **Сигурност:** никакви тайни във frontend-а (само `EXPO_PUBLIC_*` са в bundle-а). Claude/Search/Google ключове → Supabase secrets. RLS на всяка таблица. Buckets са private; файловете са под `{user_id}/...`; показване чрез signed URLs.
- AI отговорите се валидират със zod; несъществуващи `item_id` се изхвърлят. `match_score` се смята в кода.
- `user_edited_fields` на item никога не се презаписват от AI.
- Питай преди: платени услуги, големи зависимости, промяна на модела на данните след Етап 1, необратими действия.

## Команди

- `npm run web` — dev · `npm run typecheck` · `npm run lint` · `npm run build:web`
- `npm test` — Jest · `npm run check:functions` — deno check на tag-item
- `npm run db:push` — миграции към свързания проект · `npm run db:types` — генерира `src/lib/database.types.ts`
- `npm run deploy:functions` — deploy на всички Edge Functions
- Deploy на web: `vercel deploy --prod` (GitHub auto-deploy още не е свързан)

## Бележки

- Web output е `single` (SPA), не `static` — supabase-js ползва storage при init и не е SSR-safe. HTML шаблонът е `public/index.html`.
- Потребителят е само един; регистрацията в Supabase е изключена, user-ът е създаден ръчно от dashboard-а.
