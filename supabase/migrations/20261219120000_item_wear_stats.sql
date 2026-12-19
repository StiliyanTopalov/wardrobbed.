-- Брой носения и последно носене за всяка дреха (за сортиране и cost per wear).
-- security_invoker = true → view-то се изпълнява с правата на потребителя, т.е. RLS важи.

create view public.item_wear_stats
with (security_invoker = true)
as
select
  i.id                      as item_id,
  count(w.id)::int          as wear_count,
  max(w.date)               as last_worn
from public.items i
left join public.wear_logs w
  on w.user_id = i.user_id and i.id = any (w.item_ids)
group by i.id;

grant select on public.item_wear_stats to authenticated;
