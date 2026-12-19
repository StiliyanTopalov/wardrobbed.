-- Новите Supabase проекти не дават автоматично DML права на ролите от Data API.
-- Без тях всяка заявка връща "permission denied for table ..." още преди RLS.
-- Даваме на authenticated точно това, което RLS политиките позволяват;
-- anon остава без достъп. RLS продължава да ограничава до собствените редове.

grant select, insert, update, delete on
  public.profiles,
  public.items,
  public.outfits,
  public.outfit_items,
  public.wear_logs,
  public.inspirations,
  public.wishlist,
  public.import_candidates
to authenticated;

-- ai_usage: само четене (rate limit) и запис (лог) — като политиките.
grant select, insert on public.ai_usage to authenticated;

-- item_wear_stats (view) вече има select; gmail_connections е ограничена нарочно.
