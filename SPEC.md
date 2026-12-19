# SPEC — Дигитален гардероб с AI стилист (работно име: „Garderob“)

> Този документ е за Claude Code. Прочети го целия, преди да пишеш код.
> Работим на етапи (виж „Етапи“). Не минавай на следващ етап, преди текущият да е тестван и одобрен от мен.

---

## 1. Контекст и цел

Личен дигитален гардероб (в стила на приложението Fitted) с AI функции. **Засега единственият потребител съм аз.** Ще го ползвам, тествам и подобрявам. Ако се окаже полезно, по-късно може да стане публичен продукт, затова кодът трябва да е чист и разширяем, но **без да усложняваме неща, които един потребител не му трябват** (роли, екипи, плащания, onboarding и т.н.).

Основни способности:
1. Дигитализиране на дрехите ми: снимка → махнат фон → AI етикети (категория, цвят, кройка, прилягане…).
2. Сглобяване и запазване на аутфити.
3. **Inspo → моят гардероб:** качвам снимка на аутфит от интернет, AI казва кое имам, кое е близко, кое липсва, и сглобява най-близката версия от моите дрехи.
4. **Аутфит за деня** според времето, повода и какво съм носил наскоро.
5. Добавяне на дреха чрез **снимка на етикета** (търсене на продукта онлайн по марка + артикулен номер).
6. **Импорт от Gmail** на онлайн поръчки на дрехи.
7. Статистика (cost per wear, неносени дрехи, дупки в гардероба).

За мен: студент по киберсигурност и уеб дизайнер. Разбирам код, но искам ти да вършиш изпълнението. Обяснявай решенията накратко.

---

## 2. Технологичен стек

| Слой | Избор | Бележки |
|---|---|---|
| App | **Expo (последна стабилна SDK) + Expo Router + TypeScript** | Основна цел: **web** (PWA). Втора цел: Android APK. iOS по-късно. |
| UI | React Native компоненти, работещи и в web | Без тежки UI библиотеки. Дизайн токени в един файл (`theme.ts`), за да мога да преработя визията. |
| Жестове/канвас | `react-native-gesture-handler` + `react-native-reanimated` | За конструктора на аутфити (drag, scale, rotate, z-order). Провери, че работят в web. |
| Backend | **Supabase**: Postgres, Auth, Storage, Edge Functions (Deno) | Безплатният план е достатъчен. |
| AI | **Claude API** (Anthropic), извикван **само от Edge Functions** | Модели в env променливи: `CLAUDE_MODEL_FAST` (напр. `claude-haiku-5-5`) за етикетиране; `CLAUDE_MODEL_SMART` (напр. `claude-sonnet-5-5`) за inspo и препоръки. |
| Махане на фон | `@imgly/background-removal` в браузъра (web) | Работи локално, безплатно. Абстрахирай зад интерфейс `removeBackground(image): Promise<Blob>`, за да може по-късно да се смени за native (напр. remove.bg API). |
| Времето | **Open-Meteo API** | Безплатно, без ключ. Град по подразбиране: София (настройваем). |
| Търсене на продукт (етап 5) | SerpAPI или Brave Search API | Платени/лимитирани. **Питай ме преди да регистрираме услуга.** |
| Gmail (етап 6) | Google OAuth 2.0, scope `gmail.readonly`, приложение в **Testing mode** | До 100 тест потребители без одит. Токенът изтича на 7 дни — ок за мен. |
| Хостинг | **Vercel** (`npx expo export -p web`) | Безплатен поддомейн `*.vercel.app`, без собствен домейн. |

---

## 3. Сигурност (задължително)

- **Никакви API ключове във frontend кода.** Claude, Search, Google client secret → само в Supabase Edge Function secrets.
- **RLS включен на всички таблици**: `user_id = auth.uid()` за select/insert/update/delete.
- Storage bucket-ите са **private**; снимките се показват чрез signed URLs.
- Edge Functions проверяват JWT на потребителя, преди да викат Claude.
- Валидирай всеки AI отговор със **zod** схема. Ако AI върне `item_id`, който не съществува в гардероба ми → изхвърли го.
- Преди качване: смали снимките до макс. 1280px по дългата страна и компресирай (JPEG/WebP ~0.8). Пази и оригинала (за повторна обработка).
- Gmail refresh токенът се пази криптиран в базата (или в Supabase Vault), никога в клиента.
- Rate limit в Edge Functions (напр. макс. 60 AI заявки/час), за да няма изненадваща сметка.
- `.env` файловете са в `.gitignore`. Направи `.env.example`.

---

## 4. Модел на данните

### 4.1 Таксономия (enum-и в TypeScript + check constraints в Postgres)

**category:** `top`, `bottom`, `outerwear`, `dress`, `footwear`, `bag`, `accessory`

**subcategory** (примерни, разширяеми):
- top: `tshirt`, `shirt`, `polo`, `sweater`, `hoodie`, `sweatshirt`, `tank`, `blouse`
- bottom: `jeans`, `trousers`, `chinos`, `shorts`, `skirt`, `joggers`, `cargo`
- outerwear: `jacket`, `blazer`, `coat`, `puffer`, `bomber`, `leather_jacket`, `overshirt`, `vest`
- footwear: `sneakers`, `boots`, `loafers`, `derby`, `sandals`, `heels`
- accessory: `cap`, `beanie`, `belt`, `scarf`, `sunglasses`, `watch`, `jewelry`

**silhouette** (кройка — личи от формата на дрехата):
- bottoms: `skinny`, `slim`, `straight`, `tapered`, `wide_leg`, `baggy`, `balloon`, `barrel`, `flare`, `bootcut`, `carrot`
- tops/outerwear: `fitted`, `regular`, `boxy`, `dropped_shoulder`, `cropped_boxy`, `longline`
- dress/skirt: `a_line`, `bodycon`, `slip`, `pleated`, `wrap`

**length:** `cropped`, `regular`, `longline`, `ankle`, `full`, `mini`, `midi`, `maxi`

**rise** (само за bottom): `low`, `mid`, `high`

**fit** (прилягане спрямо МОЕТО тяло): `skinny`, `slim`, `regular`, `relaxed`, `oversized`

**pattern:** `solid`, `stripes`, `checks`, `graphic`, `print`, `logo`, `denim_wash`, `other`

**formality:** число 1–5 (1 = спорт/вкъщи, 3 = smart casual, 5 = официално)

**season:** масив от `spring`, `summer`, `autumn`, `winter`

### 4.2 Логика за `fit`
`silhouette` и `length` се определят от AI по снимката. `fit` зависи от тялото, затова:
1. Ако имам въведен размер на дрехата и обичайния ми размер в профила → изчисли: размер ≥2 над моя → `oversized`, 1 над → `relaxed`, равен → `regular`, 1 под → `slim`.
2. Иначе → AI предположение, маркирано като ниско доверие.
3. Аз винаги мога да поправя с едно докосване. Поправеното от мен има приоритет и **не се презаписва** от AI.

### 4.3 Таблици

```
profiles
  id (uuid, = auth.users.id), display_name, city (default 'Sofia'),
  lat, lon, size_top (text, напр. 'M'), size_bottom (text, напр. '32' или 'M'),
  size_shoes (text), height_cm (int, optional), style_notes (text),
  created_at

items
  id uuid pk, user_id uuid fk,
  image_path text            -- с махнат фон (PNG/WebP с прозрачност)
  original_image_path text
  name text                  -- кратко, напр. „Черно oversize сако“
  category, subcategory, silhouette, length, rise, fit, pattern,
  colors text[]              -- основни цветове, първият е доминиращ
  material text, brand text, size text,
  formality smallint, season text[],
  price numeric, currency text default 'BGN', purchase_date date,
  source text check in ('photo','tag','email','manual'),
  product_url text, external_ref text   -- артикулен номер / order id
  notes text,
  ai_tags jsonb              -- суровият AI отговор + confidence по поле
  user_edited_fields text[]  -- кои полета съм поправил ръчно
  archived boolean default false,
  created_at, updated_at

outfits
  id, user_id, name, occasion text, season text[],
  source text check in ('manual','ai_daily','inspo'),
  inspiration_id uuid null, cover_image_path text null,
  created_at

outfit_items
  outfit_id, item_id, x real, y real, scale real, rotation real, z int
  -- позиции в конструктора, нормализирани 0..1 спрямо канваса

wear_logs
  id, user_id, date, outfit_id null, item_ids uuid[], created_at

inspirations
  id, user_id, image_path, source_url text null,
  analysis jsonb             -- разпознатите парчета
  match_result jsonb         -- резултат от сравнението
  match_score int            -- 0..100
  created_at

wishlist
  id, user_id, description, search_keywords text[], reason text,
  unlocks_outfits int null, inspiration_id null, created_at

gmail_connections (етап 6)
  user_id, email, refresh_token_encrypted, last_sync_at, created_at

import_candidates (етап 6)
  id, user_id, source ('email'|'tag'), raw jsonb, parsed jsonb,
  image_url text, status ('pending','accepted','rejected','returned'),
  created_at
```

Storage buckets: `items`, `inspirations`, `outfit-covers` (всички private).

---

## 5. AI функции (Edge Functions)

Общо за всички:
- Входът е JWT + payload; изходът е **строго JSON**, валидиран със zod.
- Промптовете са в отделни файлове (`supabase/functions/_shared/prompts/*.ts`), за да ги подобряваме лесно.
- Изпращай на Claude снимки като base64 (смалени). Гардеробът се праща **като компактен JSON с етикети, не като снимки** (при <500 дрехи се побира в контекста).
- Казвай на модела да върне само JSON по дадена схема; при невалиден JSON → 1 повторен опит, после грешка към клиента.
- Логвай токените/цената на всяка заявка в таблица `ai_usage` (date, function, model, input_tokens, output_tokens).

### 5.1 `tag-item`
**Вход:** снимка на дреха (с махнат фон), опционално марка/размер.
**Изход:**
```json
{
  "name": "Светли wide-leg дънки с висока талия",
  "category": "bottom", "subcategory": "jeans",
  "silhouette": "wide_leg", "length": "full", "rise": "high",
  "fit_guess": "relaxed",
  "colors": ["light_blue"], "pattern": "denim_wash",
  "material": "denim", "formality": 2,
  "season": ["spring","autumn","winter"],
  "confidence": { "silhouette": 0.85, "fit_guess": 0.4, "...": 0.9 }
}
```
Цветовете — от фиксиран списък (~25 имена: black, white, off_white, grey, charcoal, navy, light_blue, blue, denim_dark, beige, cream, camel, brown, dark_brown, olive, khaki, green, burgundy, red, pink, purple, yellow, orange, silver, gold, multicolor). Показвай ги на български в UI.

### 5.2 `analyze-inspo` + `match-inspo` (може и една функция)
**Стъпка 1 — анализ на inspo снимката:** списък от видимите парчета в същата таксономия + `importance` (0–1: колко е ключово за визията) + общ стил (напр. „smart casual, минималистичен, неутрални цветове“).

**Стъпка 2 — сравнение с гардероба** (вход: анализът + компактният JSON на гардероба):
```json
{
  "match_score": 78,
  "style_summary": "Минималистичен smart casual с широк панталон и boxy горнище",
  "pieces": [
    {
      "inspo_piece": "черно oversize сако",
      "importance": 0.9,
      "status": "have",            // "have" | "similar" | "missing"
      "item_id": "uuid",
      "differences": null
    },
    {
      "inspo_piece": "кафяви лоуфъри",
      "importance": 0.5,
      "status": "missing",
      "item_id": null,
      "differences": null,
      "search_keywords": ["brown leather loafers men", "кафяви мокасини"],
      "alternative_item_id": "uuid"   // най-близкото, което имам, ако има
    },
    {
      "inspo_piece": "светли wide-leg дънки",
      "importance": 0.8,
      "status": "similar",
      "item_id": "uuid",
      "differences": "Твоите са straight, не wide-leg — визията ще е по-стегната."
    }
  ],
  "recreated_outfit_item_ids": ["uuid","uuid","uuid"],
  "tips": ["Подвий леко крачола, за да се доближиш до силуета."]
}
```
`match_score` = претеглена сума по `importance` (have = 1, similar = 0.5–0.8 според разликата, missing = 0). **Изчислявай го в кода**, а не на доверие от AI, за да е консистентно.

Бутон „Запази като аутфит“ (source = `inspo`) и „Добави липсващото в wishlist“.

### 5.3 `daily-outfit`
**Вход:** времето (Open-Meteo: мин/макс температура, валеж, вятър за днес), повод (`work`, `casual`, `date`, `going_out`, `sport`, `formal`, свободен текст), гардероб JSON, носено през последните 7 дни (от `wear_logs`).
**Изход:** 3 аутфита, всеки с `item_ids`, кратко име и 1–2 изречения защо. Правила: не повтаряй парче от последните 2 дни, освен ако няма алтернатива; съобразявай слоевете с температурата; завали ли → без велурени/светли обувки.
Бутон „Нося това днес“ → запис в `wear_logs`.

### 5.4 `item-from-tag` (етап 5)
1. Claude чете снимката на етикета → `{brand, article_number, size, composition, country}`.
2. Ако има марка + артикулен номер → търсене (Search API) → вземи 3–5 кандидата (заглавие, снимка, URL, цена).
3. Показвам кандидатите; избирам един → продуктовата снимка + данни се зареждат, `tag-item` се пуска върху продуктовата снимка, а официалното име на кройката от сайта (напр. „Relaxed Fit“, „Wide High Jeans“) се ползва за `silhouette`/`fit`.
4. Ако нищо не е намерено → fallback: „Снимай самата дреха“ (размерът и материята от етикета се запазват).

### 5.5 `gmail-import` (етап 6)
- OAuth поток (Testing mode), scope `gmail.readonly`.
- Търсене с Gmail query, напр.: `newer_than:2y (subject:(order OR поръчка OR потвърждение OR "your order") ) from:(zara.com OR hm.com OR bershka.com OR pullandbear.com OR answear.bg OR remixshop.com OR nike.com OR adidas.com OR asos.com OR shein.com OR mango.com OR uniqlo.com OR reserved.com OR aboutyou.com)` — списъкът с магазини да е конфигурируем.
- За всеки имейл: HTML → текст + извличане на продуктовите снимки → Claude (`CLAUDE_MODEL_FAST`) връща списък продукти `{name, brand, size, color, price, currency, image_url, order_date, order_id}` или празен списък, ако не е поръчка на дрехи.
- Разпознавай имейли за връщане/възстановена сума → маркирай съответните кандидати като `returned`.
- Дедупликация по `order_id + name + size`.
- Резултатът отива в `import_candidates`; аз преглеждам екран „Намерени покупки“ и приемам/отхвърлям (с „Приеми всички“).
- Инкрементален sync (само нови имейли след `last_sync_at`).

---

## 6. Екрани (UI на български)

Навигация: долен таб бар с 5 таба.

1. **Днес** (начален екран)
   - Времето + избор на повод (чипове).
   - 3 AI предложения (карти с колаж от дрехите). „Нося това“ / „Друго“ / отвори в конструктора.
2. **Гардероб**
   - Грид с дрехите (прозрачен фон върху неутрален фон на картата).
   - Филтри: категория, цвят, сезон, кройка, прилягане; търсене по текст; сортиране (нови, най-носени, неносени).
   - FAB „+“ → **Добави дреха**: `Снимай дреха` / `Снимай етикет` (етап 5) / `От галерията` (множествен избор, batch обработка с прогрес).
   - **Детайл на дреха:** голяма снимка, всички етикети като редактируеми чипове (AI полетата с ниско доверие са маркирани), цена, марка, размер, колко пъти е носена, cost per wear, в кои аутфити участва, „Създай аутфит с това“.
3. **Inspo**
   - Качване на снимка (галерия / paste на URL на снимка в web).
   - Резултат: inspo снимката горе, `match_score` като голямо число, списък с парчетата (✅ / ≈ / ❌ с моята дреха до всяко), пресъздаденият аутфит, съвети, бутони „Запази аутфита“ и „Липсващото → wishlist“.
   - История на предишните inspo.
4. **Аутфити**
   - Грид със запазените аутфити.
   - **Конструктор:** канвас (съотношение 3:4), долу хоризонтален избор на дрехи по категории; добавяне с докосване; drag / pinch-scale / rotate; бутони „напред/назад“ за z-order; „Запази“ → генерирай cover снимка на канваса.
5. **Профил / Статистика**
   - Профил: размери, град, стилови бележки.
   - Статистика: брой дрехи по категория, най-носени, неносени 60+ дни, среден cost per wear, обща стойност на гардероба, AI „дупки в гардероба“ (кои 3 покупки отключват най-много нови комбинации — етап 7).
   - Wishlist.
   - Настройки: Gmail връзка (етап 6), AI разход за месеца (от `ai_usage`).

Дизайн насоки: минималистично, неутрални цветове, много въздух, дрехите са героят. Всички цветове, радиуси, отстъпи и шрифтове в `theme.ts`. Светла тема е достатъчна засега. Мобилен layout първо; в desktop браузър — центрирана колона макс. ~480px.

PWA: `manifest` (име, икони, `display: standalone`, theme color), за да се инсталира на Home Screen.

---

## 7. Етапи

Всеки етап завършва с: работещ deploy на Vercel, кратко резюме какво е направено, как да го тествам, и git commit.

### Етап 0 — Setup
- Expo проект (TypeScript, Expo Router), ESLint + Prettier, структура на папките.
- Supabase: миграции за всички таблици от т. 4.3, RLS политики, buckets.
- Auth: вход с email (magic link или парола) — само аз.
- `theme.ts`, празен таб бар с 5-те екрана.
- Deploy на web към Vercel + PWA manifest.
- `README.md` (как се пуска локално, env променливи, deploy) и `CLAUDE.md` (кратки конвенции на проекта за следващите сесии).
- **Списък с неща, които аз трябва да направя ръчно** (акаунти, ключове) — дай ми го в началото на етапа, стъпка по стъпка.
- ✅ Приемане: влизам от телефона през vercel.app адреса и виждам празните табове; приложението се инсталира на Home Screen.

### Етап 1 — Гардероб
- Добавяне от снимка/галерия → смаляване → махане на фон → upload → `tag-item` → екран за преглед и корекция → запис.
- Batch добавяне на няколко снимки.
- Грид, филтри, търсене, детайл, редакция, архивиране.
- Логика за `fit` по т. 4.2.
- ✅ Приемане: добавям 10 дрехи за под 5 минути; етикетите са смислени и поправими.

### Етап 2 — Конструктор и аутфити
- Канвас с жестове, z-order, запис на позициите, cover снимка.
- Списък с аутфити, редакция, изтриване.
- „Нося това днес“ → `wear_logs`.
- ✅ Приемане: сглобявам и запазвам аутфит от телефона без бъгове с жестовете (и в mobile Safari/Chrome).

### Етап 3 — Inspo
- `analyze-inspo` / `match-inspo`, екран с резултата, запазване на аутфит, wishlist, история.
- ✅ Приемане: 5 различни inspo снимки дават смислени резултати; `item_id`-тата винаги са реални мои дрехи.

### Етап 4 — Аутфит за деня
- Open-Meteo, поводи, `daily-outfit`, екран „Днес“.
- ✅ Приемане: предложенията отчитат температурата и не повтарят вчерашното.

### Етап 5 — Добавяне чрез етикет
- `item-from-tag` със Search API (питай ме преди регистрация), избор на кандидат, fallback.
- ✅ Приемане: работи за поне Zara/H&M/Nike етикет; при неуспех гладко минава към снимане на дрехата.

### Етап 6 — Gmail импорт
- OAuth (Testing mode), `gmail-import`, екран „Намерени покупки“, дедупликация, връщания, инкрементален sync.
- ✅ Приемане: импортира реалните ми поръчки от последните 2 години, без дубликати и без върнатите.

### Етап 7 — Статистика и дупки в гардероба
- Статистиките от т. 6; AI анализ кои покупки отключват най-много комбинации (с `unlocks_outfits`).

### По-късно (не прави сега)
- Swipe за стилов профил, обратна връзка за огледално селфи, списък за пътуване, споделяне, iOS build, публичен launch (тогава: Gmail → препращане на имейли вместо OAuth, onboarding, многопотребителски лимити).

---

## 8. Как да работиш

- Започни с **Етап 0**. Преди да пишеш код, дай ми кратък план за етапа (5–10 точки) и списъка с ръчни стъпки за мен.
- **Питай ме преди:** регистрация на платена услуга, добавяне на голяма зависимост, промяна на модела на данните след Етап 1, нещо необратимо (изтриване на данни, force push).
- Малки, логически commit-и с ясни съобщения.
- Пиши TypeScript строго (`strict: true`), без `any`, освен ако не е обосновано.
- Тествай в web (mobile viewport) след всяка значима промяна. Където е разумно — unit тестове за чистата логика (fit изчисление, match_score, валидиране на AI отговори).
- Ако нещо в тази спецификация е неясно или има по-добър начин — кажи ми, преди да се отклониш.
- Поддържай `CLAUDE.md` актуален: структура, конвенции, команди, текущ етап.

## 9. Очакван разход (само аз)
- Vercel, Supabase, Open-Meteo: 0 €.
- Claude API: ~1–3 € на месец при нормално ползване (етикетиране евтин модел, inspo/daily по-умен модел).
- Search API (етап 5): безплатен/малък план.
