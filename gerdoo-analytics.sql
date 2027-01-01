-- Additive migration: aggregated daily traffic; no identity, raw referrer, URL, cookies, or IP columns.
begin;
create table if not exists public.gerdoo_traffic_daily (
 day date not null,
 page text not null check (page in ('language','entry','city','home','explore_all','explore_history','explore_nature','explore_food','explore_shopping','explore_hidden','search','place','planner','saved','passport','more','stories','season','services','city_guide','place_guide')),
 city text not null check (city in ('none','yazd','ahvaz','isfahan')),
 lang text not null check (lang in ('none','fa','en','ar')),
 source text not null check (source in ('none','direct','google','other_search','instagram','telegram','social','referral','internal')),
 views bigint not null default 0 check (views>=0),
 visits bigint not null default 0 check (visits>=0),
 primary key(day,page,city,lang,source)
);
alter table public.gerdoo_traffic_daily enable row level security;
revoke all on public.gerdoo_traffic_daily from public,anon,authenticated;
create or replace function public.gerdoo_traffic_record(p_page text,p_city text,p_lang text,p_source text,p_entry boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
 if p_page is null or p_page not in ('language','entry','city','home','explore_all','explore_history','explore_nature','explore_food','explore_shopping','explore_hidden','search','place','planner','saved','passport','more','stories','season','services','city_guide','place_guide') or
    p_city is null or p_city not in ('none','yazd','ahvaz','isfahan') or
    p_lang is null or p_lang not in ('none','fa','en','ar') or p_source is null or
    p_source not in ('none','direct','google','other_search','instagram','telegram','social','referral','internal') or
    p_entry is null then return false; end if;
 insert into public.gerdoo_traffic_daily(day,page,city,lang,source,views,visits)
 values ((now() at time zone 'Asia/Tehran')::date,p_page,p_city,p_lang,case when p_entry then p_source else 'none' end,1,case when p_entry then 1 else 0 end)
 on conflict(day,page,city,lang,source) do update set
 views=gerdoo_traffic_daily.views+1,visits=gerdoo_traffic_daily.visits+excluded.visits;
 return true;
end; $$;
revoke all on function public.gerdoo_traffic_record(text,text,text,text,boolean) from public;
grant execute on function public.gerdoo_traffic_record(text,text,text,text,boolean) to anon,authenticated;
create or replace function public.gerdoo_traffic_summary(p_days integer default 7)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare n integer := case when p_days in (7,30,90) then p_days else 7 end;
 today date := (now() at time zone 'Asia/Tehran')::date;
 result jsonb;
begin
 if not public.gerdoo_admin_is_member() then raise exception 'Forbidden' using errcode='42501'; end if;
 with data as (select * from public.gerdoo_traffic_daily where day between today-n+1 and today),
 totals as (select coalesce(sum(views),0) as views,coalesce(sum(visits),0) as visits from data),
 days as (select d::date as day from generate_series((today-n+1)::timestamp,today::timestamp,interval '1 day') d),
 daily as (select days.day,coalesce(sum(data.views),0) views,coalesce(sum(data.visits),0) visits from days left join data on data.day=days.day group by days.day),
 source_rows as (select source as name,sum(visits) count from data where visits>0 group by source),
 page_rows as (select page as name,sum(views) count from data group by page),
 city_rows as (select city as name,sum(views) count from data where city<>'none' group by city),
 lang_rows as (select lang as name,sum(views) count from data where lang<>'none' group by lang)
 select jsonb_build_object('views',totals.views,'visits',totals.visits,'days',n,
 'daily',coalesce((select jsonb_agg(to_jsonb(daily) order by day) from daily),'[]'::jsonb),
 'sources',coalesce((select jsonb_agg(to_jsonb(source_rows) order by count desc) from source_rows),'[]'::jsonb),
 'pages',coalesce((select jsonb_agg(to_jsonb(page_rows) order by count desc) from page_rows),'[]'::jsonb),
 'cities',coalesce((select jsonb_agg(to_jsonb(city_rows) order by count desc) from city_rows),'[]'::jsonb),
 'languages',coalesce((select jsonb_agg(to_jsonb(lang_rows) order by count desc) from lang_rows),'[]'::jsonb)) into result from totals;
 return result;
end; $$;
revoke all on function public.gerdoo_traffic_summary(integer) from public,anon;
grant execute on function public.gerdoo_traffic_summary(integer) to authenticated;
commit;
