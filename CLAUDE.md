# CLAUDE.md — конвенции за wardrobbed

Спецификацията е в `SPEC.md` — тя е източникът на истина. Работим на етапи; не започвай следващ етап без одобрение.

**Текущ етап:** 2 — Конструктор и аутфити (имплементиран, чака тест и одобрение). Етап 0 приет на 2026-12-19, Етап 1 — на 2026-12-20.

**Инфраструктура:** Supabase проект `nldgnpcitedbtqmwelup` (свързан с CLI) · Vercel проект `wardrobbed` → https://wardrobbed.vercel.app (засега deploy ръчно с `vercel deploy --prod`; GitHub auto-deploy не е свързан) · GitHub `StiliyanTopalov/wardrobbed.`

## Структура

```
app/                    Expo Router routes
  _layout.tsx           root: providers + центрирана колона (max 480px)
  login.tsx             вход с email + парола
  (app)/                всичко зад вход (guard в (app)/_layout.tsx) + AddQueueProvider
    (tabs)/             5-те таба: index (Днес), wardrobe, inspo, outfits, profile
    add/index.tsx       опашка за добавяне (batch) · add/[id].tsx преглед/корекция
    item/[id].tsx       детайл/редакция/архив на дреха + аутфитите ѝ + „Носих днес“
    builder.tsx         конструктор (?outfit=<id> редакция, ?item=<id> старт с дреха)
    outfit/[id].tsx     детайл на аутфит: „Нося това днес“, редакция, изтриване
src/
  theme.ts              ВСИЧКИ дизайн токени
  components/           UI: ItemForm, ItemImage, OptionSheet, Chip, ScreenHeader,
                        OutfitCanvas (показване + редакция с жестове)…
  features/add/         AddQueue (обработка по една снимка) + pickPhotos
  lib/
    supabase.ts         единственият клиент (типизиран с database.types.ts)
    taxonomy.ts         реекспорт на стойностите + български етикети
    fit.ts              логика за fit (SPEC 4.2) — чисти функции + тестове
    itemDraft.ts        чернова на дреха, сливане с AI, user_edited_fields
    items.ts            заявки за дрехи + извикване на tag-item
    storage.ts          upload + кеширани signed URLs
    useItemImages.ts    item_id → signed URL (за канваса и пикера)
    outfitCanvas.ts     позиции, z-order, hitTest, жестове от докосвания — чисти функции
    outfits.ts          аутфити (запис с позиции + cover) и wear_logs
    images/             canvas обработка, removeBackground (web: imgly от CDN),
                        renderCover (web: canvas; native: null засега)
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
- Канвас: позициите в outfit_items са център (x,y ∈ 0..1), scale спрямо кутия 0.45×ширина, rotation в градуси, z 0..n-1. `OutfitCanvas`, `renderCover` и `hitTest` ползват един и същ `boxFor` — промяна там ги мени и трите.
- Жестовете в канваса са manual gesture + собствена математика (`startTracking`/`trackMove`): Pinch/Rotation на gesture-handler в web се активират късно. Cover-ът е под нов път при всеки запис (иначе кешираният signed URL показва старото).
- **iOS Safari** (проверено на iPhone, 2026-12-20): моделът isnet_fp16 не се зарежда → на iOS ползваме isnet_quint8; multipart upload (FormData+Blob) пада с „Load failed“ → `uploadImage` праща ArrayBuffer, последователно, с повторни опити; canvas не кодира WebP → cutout-ът е PNG. Ако махането на фон се провали, дрехата се записва със снимката както е.
- React lint забранява setState в effect — ползвай "adjust state on prop change" или setState в async callback.
- **Сигурност:** никакви тайни във frontend-а (само `EXPO_PUBLIC_*` са в bundle-а). Claude/Search/Google ключове → Supabase secrets. RLS на всяка таблица. Buckets са private; файловете са под `{user_id}/...`; показване чрез signed URLs.
- **Всяка нова таблица в миграция:** `enable row level security` + политики + изричен `grant ... to authenticated`. Този Supabase проект НЕ дава DML права автоматично — без grant заявките връщат „permission denied for table“ още преди RLS.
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
