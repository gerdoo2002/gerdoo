-- Run in this project's Supabase SQL editor as project owner.
-- Publishes only per-place aggregate numbers. No individual review, author, or account data is returned.
begin;
create or replace function public.gerdoo_rating_summary()
returns table(city text, place_id text, average_rating numeric, review_count integer)
language sql stable security definer set search_path = ''
as $$
  select d.city::text, d.place_id::text, round(avg(d.rating)::numeric, 1), count(*)::integer
  from (
    select distinct on (r.user_id, r.city, r.place_id)
      r.user_id, r.city, r.place_id, r.rating
    from public.reviews r
    where r.rating between 1 and 5 and r.city in ('yazd', 'ahvaz')
    order by r.user_id, r.city, r.place_id, r.created_at desc nulls last, r.id desc
  ) d
  group by d.city, d.place_id;
$$;
revoke all on function public.gerdoo_rating_summary() from public;
grant execute on function public.gerdoo_rating_summary() to anon, authenticated;
commit;
