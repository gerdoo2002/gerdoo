-- Owner-approved anonymous aggregate engagement only. No account or visitor IDs.
begin;
create table if not exists public.gerdoo_traffic_time_daily (
 day date not null,
 page text not null check (page in ('language','entry','city','home','explore_all','explore_history','explore_nature','explore_food','explore_shopping','explore_hidden','search','place','planner','saved','passport','more','stories','season','services','city_guide','place_guide')),
 city text not null check (city in ('none','yazd','ahvaz','isfahan')),
 lang text not null check (lang in ('none','fa','en','ar')),
 seconds bigint not null default 0 check(seconds>=0),
 timed_views bigint not null default 0 check(timed_views>=0),
 primary key(day,page,city,lang)
);
alter table public.gerdoo_traffic_time_daily enable row level security;
revoke all on public.gerdoo_traffic_time_daily from public,anon,authenticated;
create or replace function public.gerdoo_traffic_time_record(p_page text,p_city text,p_lang text,p_seconds integer,p_first boolean)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if p_page is null or p_page not in ('language','entry','city','home','explore_all','explore_history','explore_nature','explore_food','explore_shopping','explore_hidden','search','place','planner','saved','passport','more','stories','season','services','city_guide','place_guide')
 or p_city is null or p_city not in ('none','yazd','ahvaz','isfahan')
 or p_lang is null or p_lang not in ('none','fa','en','ar')
 or p_seconds is null or p_seconds not between 1 and 90 or p_first is null then return false; end if;
 insert into public.gerdoo_traffic_time_daily(day,page,city,lang,seconds,timed_views)
 values ((now() at time zone 'Asia/Tehran')::date,p_page,p_city,p_lang,p_seconds,case when p_first then 1 else 0 end)
 on conflict(day,page,city,lang) do update
 set seconds=gerdoo_traffic_time_daily.seconds+excluded.seconds,timed_views=gerdoo_traffic_time_daily.timed_views+excluded.timed_views;
 return true;
end;$$;
revoke all on function public.gerdoo_traffic_time_record(text,text,text,integer,boolean) from public;
grant execute on function public.gerdoo_traffic_time_record(text,text,text,integer,boolean) to anon,authenticated;
create or replace function public.gerdoo_traffic_time_summary(p_days integer default 7)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare n integer:=case when p_days in (7,30,90) then p_days else 7 end;
 today date:=(now() at time zone 'Asia/Tehran')::date;
 result jsonb;
begin
 if not public.gerdoo_admin_is_member() then raise exception 'Forbidden' using errcode='42501'; end if;
 with groups as (
 select page as name, sum(seconds) as total_seconds, sum(timed_views) as samples,
 case when sum(timed_views)>0 then round(sum(seconds)::numeric/sum(timed_views),0) else null end as avg_seconds
 from public.gerdoo_traffic_time_daily where day between today-n+1 and today group by page
 ) select jsonb_build_object('pages',coalesce(jsonb_agg(to_jsonb(groups) order by avg_seconds desc nulls last),'[]'::jsonb),'days',n) into result from groups;
 return result;
end;$$;
revoke all on function public.gerdoo_traffic_time_summary(integer) from public,anon;
grant execute on function public.gerdoo_traffic_time_summary(integer) to authenticated;
commit;
