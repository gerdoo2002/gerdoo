begin;
-- Independent public community tables. Existing profiles, memories and reviews remain private.

create table public.gerdoo_memory_photos (
  memory_id uuid primary key references public.memories(id) on delete cascade,
  photo text not null check(length(photo) <= 280000 and photo ~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$')
);
create table public.gerdoo_public_memories (
  memory_id uuid primary key references public.memories(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  city text not null check(city in ('yazd','ahvaz')),
  title text not null check(length(title) between 1 and 80),
  body text not null check(length(body) between 1 and 900),
  entry_date date not null,
  username text not null check(username ~ '^(?=[a-z0-9_.]{3,24}$)[a-z0-9_]+([.][a-z0-9_]+)*$'),
  avatar text check(avatar is null or (length(avatar) <= 100000 and avatar ~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$')),
  photo text check(photo is null or (length(photo) <= 280000 and photo ~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$')),
  age smallint check(age is null or age between 18 and 120),
  residence text check(residence is null or length(residence) <= 80),
  published_at timestamptz not null default now()
);
create index gerdoo_public_memories_city_time on public.gerdoo_public_memories(city,published_at desc,memory_id);
create table public.gerdoo_public_memory_likes (
  memory_id uuid not null references public.gerdoo_public_memories(memory_id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  primary key(memory_id,owner_id)
);
create table public.gerdoo_public_memory_comments (
  id uuid primary key default gen_random_uuid(),
  memory_id uuid not null references public.gerdoo_public_memories(memory_id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  username text not null check(username ~ '^(?=[a-z0-9_.]{3,24}$)[a-z0-9_]+([.][a-z0-9_]+)*$'),
  body text not null check(length(btrim(body)) between 1 and 140),
  created_at timestamptz not null default now()
);
create index gerdoo_memory_comments_time on public.gerdoo_public_memory_comments(memory_id,created_at desc);
alter table public.gerdoo_memory_photos enable row level security;
alter table public.gerdoo_public_memories enable row level security;
alter table public.gerdoo_public_memory_likes enable row level security;
alter table public.gerdoo_public_memory_comments enable row level security;
revoke all on public.gerdoo_memory_photos,public.gerdoo_public_memories,public.gerdoo_public_memory_likes,public.gerdoo_public_memory_comments from public,anon,authenticated;
-- Private media is read only by the author. Public content is a separate, explicit snapshot.
create function public.gerdoo_memory_state(p_memory_id uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not exists(select 1 from public.memories where id=p_memory_id and user_id=auth.uid()) then raise exception 'not authorized' using errcode='42501'; end if;
 return jsonb_build_object('photo',(select photo from public.gerdoo_memory_photos where memory_id=p_memory_id),
 'published',exists(select 1 from public.gerdoo_public_memories where memory_id=p_memory_id and owner_id=auth.uid()));
end $$;
create function public.gerdoo_memory_set_photo(p_memory_id uuid,p_photo text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from public.memories where id=p_memory_id and user_id=auth.uid()) then raise exception 'not authorized' using errcode='42501'; end if;
 -- Deliberately require withdrawal before a public snapshot can be changed.
 if exists(select 1 from public.gerdoo_public_memories where memory_id=p_memory_id) then raise exception 'unpublish first' using errcode='23514'; end if;
 if p_photo is null then delete from public.gerdoo_memory_photos where memory_id=p_memory_id;
 else insert into public.gerdoo_memory_photos(memory_id,photo) values(p_memory_id,p_photo) on conflict(memory_id) do update set photo=excluded.photo; end if;
end $$;
create function public.gerdoo_memory_publish(p_memory_id uuid,p_avatar text,p_show_age boolean,p_show_residence boolean,p_consent boolean)
returns void language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); handle text:=split_part(auth.jwt()->>'email','@',1); m public.memories%rowtype; p public.profiles%rowtype;
begin
 if u is null or p_consent is distinct from true or coalesce(auth.jwt()->>'email','') !~ '^(?=[a-z0-9_.]{3,24}@)[a-z0-9_]+([.][a-z0-9_]+)*@accounts[.]gerdoo[.]invalid$' then raise exception 'explicit consent and account required' using errcode='42501'; end if;
 select * into m from public.memories where id=p_memory_id and user_id=u for update;
 if not found then raise exception 'not authorized' using errcode='42501'; end if;
 select * into p from public.profiles where user_id=u;
 if p.age is null or p.age < 18 or p.age > 120 then raise exception 'adult profile required' using errcode='42501'; end if;
 insert into public.gerdoo_public_memories(memory_id,owner_id,city,title,body,entry_date,username,avatar,photo,age,residence)
 values(m.id,u,m.city,m.title,m.body,m.entry_date,handle,p_avatar,(select photo from public.gerdoo_memory_photos where memory_id=m.id),
 case when p_show_age then p.age end,case when p_show_residence then nullif(left(btrim(p.residence),80),'') end)
 on conflict(memory_id) do nothing;
end $$;
create function public.gerdoo_memory_unpublish(p_memory_id uuid)
returns void language sql security definer set search_path='' as $$
 delete from public.gerdoo_public_memories where memory_id=p_memory_id and owner_id=auth.uid();
$$;
-- A private edit never becomes a new public text automatically.
create function public.gerdoo_memory_invalidate_public() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if (old.title,old.body,old.city,old.entry_date) is distinct from (new.title,new.body,new.city,new.entry_date) then
 delete from public.gerdoo_public_memories where memory_id=old.id; end if; return new;
end $$;
create trigger gerdoo_memory_private_change after update of title,body,city,entry_date on public.memories for each row execute function public.gerdoo_memory_invalidate_public();
create function public.gerdoo_memory_feed(p_city text,p_offset integer default 0)
returns table(memory_id uuid,city text,title text,body text,entry_date date,username text,avatar text,photo text,age smallint,residence text,published_at timestamptz,likes integer,comments integer,liked boolean,mine boolean)
language sql stable security definer set search_path='' as $$
 select m.memory_id,m.city,m.title,m.body,m.entry_date,m.username,m.avatar,m.photo,m.age,m.residence,m.published_at,
 (select count(*)::integer from public.gerdoo_public_memory_likes l where l.memory_id=m.memory_id),
 (select count(*)::integer from public.gerdoo_public_memory_comments c where c.memory_id=m.memory_id),
 exists(select 1 from public.gerdoo_public_memory_likes l where l.memory_id=m.memory_id and l.owner_id=auth.uid()),
 coalesce(m.owner_id=auth.uid(),false)
 from public.gerdoo_public_memories m where m.city=p_city order by m.published_at desc,m.memory_id limit 6 offset greatest(0,least(coalesce(p_offset,0),10000));
$$;
create function public.gerdoo_memory_like(p_memory_id uuid,p_liked boolean)
returns integer language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); result integer;
begin
 if u is null then raise exception 'account required' using errcode='42501'; end if;
 if p_liked then insert into public.gerdoo_public_memory_likes(memory_id,owner_id) values(p_memory_id,u) on conflict do nothing;
 else delete from public.gerdoo_public_memory_likes where memory_id=p_memory_id and owner_id=u; end if;
 select count(*)::integer into result from public.gerdoo_public_memory_likes where memory_id=p_memory_id;
 return result;
end $$;
create function public.gerdoo_memory_comments(p_memory_id uuid,p_offset integer default 0)
returns table(id uuid,username text,body text,created_at timestamptz,mine boolean)
language sql stable security definer set search_path='' as $$
 select c.id,c.username,c.body,c.created_at,coalesce(c.owner_id=auth.uid(),false)
 from public.gerdoo_public_memory_comments c where c.memory_id=p_memory_id order by c.created_at desc,c.id limit 20 offset greatest(0,least(coalesce(p_offset,0),10000));
$$;
create function public.gerdoo_memory_comment_add(p_memory_id uuid,p_body text,p_consent boolean)
returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); handle text:=split_part(auth.jwt()->>'email','@',1); result uuid;
begin
 if u is null or p_consent is distinct from true or coalesce(auth.jwt()->>'email','') !~ '^(?=[a-z0-9_.]{3,24}@)[a-z0-9_]+([.][a-z0-9_]+)*@accounts[.]gerdoo[.]invalid$' then raise exception 'account and consent required' using errcode='42501'; end if;
 if exists(select 1 from public.gerdoo_public_memory_comments where owner_id=u and created_at>now()-interval '3 seconds') then raise exception 'slow down' using errcode='23514'; end if;
 insert into public.gerdoo_public_memory_comments(memory_id,owner_id,username,body) values(p_memory_id,u,handle,btrim(p_body)) returning id into result; return result;
end $$;
create function public.gerdoo_memory_comment_delete(p_comment_id uuid)
returns void language sql security definer set search_path='' as $$ delete from public.gerdoo_public_memory_comments where id=p_comment_id and owner_id=auth.uid(); $$;
revoke all on function public.gerdoo_memory_state(uuid),public.gerdoo_memory_set_photo(uuid,text),public.gerdoo_memory_publish(uuid,text,boolean,boolean,boolean),public.gerdoo_memory_unpublish(uuid),public.gerdoo_memory_invalidate_public(),public.gerdoo_memory_feed(text,integer),public.gerdoo_memory_like(uuid,boolean),public.gerdoo_memory_comments(uuid,integer),public.gerdoo_memory_comment_add(uuid,text,boolean),public.gerdoo_memory_comment_delete(uuid) from public,anon,authenticated;
grant execute on function public.gerdoo_memory_feed(text,integer),public.gerdoo_memory_comments(uuid,integer) to anon,authenticated;
grant execute on function public.gerdoo_memory_state(uuid),public.gerdoo_memory_set_photo(uuid,text),public.gerdoo_memory_publish(uuid,text,boolean,boolean,boolean),public.gerdoo_memory_unpublish(uuid),public.gerdoo_memory_like(uuid,boolean),public.gerdoo_memory_comment_add(uuid,text,boolean),public.gerdoo_memory_comment_delete(uuid) to authenticated;

-- Public snapshots are opt-in; existing private reviews remain untouched.

create table if not exists public.gerdoo_public_reviews (
  owner_id uuid not null references auth.users(id) on delete cascade,
  city text not null check (city in ('yazd','ahvaz')),
  place_id text not null check (char_length(place_id) between 1 and 120),
  rating smallint not null check (rating between 1 and 5),
  body text not null check (char_length(body) between 1 and 300),
  pros text not null default '' check (char_length(pros)<=100),
  cons text not null default '' check (char_length(cons)<=100),
  username text not null check (username ~ '^(?=[a-z0-9_.]{3,24}$)[a-z0-9_]+([.][a-z0-9_]+)*$'),
  avatar text not null default '' check (char_length(avatar)<=90000 and (avatar='' or avatar ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$')),
  published_at timestamptz not null default now(),
  primary key (owner_id, city, place_id)
);
alter table public.gerdoo_public_reviews enable row level security;
revoke all on public.gerdoo_public_reviews from anon, authenticated, public;
create index if not exists gerdoo_public_reviews_place on public.gerdoo_public_reviews(city,place_id,published_at desc);
create or replace function public.gerdoo_invalidate_review_snapshot() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op='INSERT' then
    delete from public.gerdoo_public_reviews where owner_id=new.user_id and city=new.city and place_id=new.place_id;
    return new;
  end if;
  if tg_op='DELETE' then
    delete from public.gerdoo_public_reviews where owner_id=old.user_id and city=old.city and place_id=old.place_id;
    return old;
  end if;
  if (old.user_id,old.city,old.place_id,old.rating,old.body,old.pros,old.cons) is distinct from (new.user_id,new.city,new.place_id,new.rating,new.body,new.pros,new.cons) then
    delete from public.gerdoo_public_reviews where owner_id=old.user_id and city=old.city and place_id=old.place_id;
  end if;
  return new;
end;
$$;
revoke all on function public.gerdoo_invalidate_review_snapshot() from public, anon, authenticated;
drop trigger if exists gerdoo_review_snapshot_invalidated on public.reviews;
create trigger gerdoo_review_snapshot_invalidated after insert or update or delete on public.reviews
for each row execute function public.gerdoo_invalidate_review_snapshot();

create or replace function public.gerdoo_publish_review(p_city text,p_place text,p_rating integer,p_body text,p_pros text,p_cons text,p_avatar text,p_consent boolean)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare
  u uuid := auth.uid();
  em text := auth.jwt()->>'email';
  un text;
  src public.reviews%rowtype;
begin
  if u is null or p_consent is distinct from true then raise exception 'consent_required' using errcode='42501'; end if;
  if em is null or em !~ '^(?=[a-z0-9_.]{3,24}@)[a-z0-9_]+([.][a-z0-9_]+)*@accounts[.]gerdoo[.]invalid$' then raise exception 'invalid_account' using errcode='42501'; end if;
  un := split_part(em,'@',1);
  -- Do not publish any stale snapshot if pending private-review synchronization failed.
  select * into src from public.reviews r
  where r.user_id=u and r.city=p_city and r.place_id=p_place
  order by created_at desc nulls last limit 1 for update;
  if not found or (src.rating,src.body,coalesce(src.pros,''),coalesce(src.cons,'')) is distinct from (p_rating,p_body,coalesce(p_pros,''),coalesce(p_cons,'')) then raise exception 'review_not_synced' using errcode='22023'; end if;
  p_avatar := coalesce(p_avatar,'');
  if char_length(p_avatar)>90000 or (p_avatar<>'' and p_avatar !~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$') then
    raise exception 'invalid_avatar' using errcode='22023';
  end if;
  insert into public.gerdoo_public_reviews(owner_id,city,place_id,rating,body,pros,cons,username,avatar)
  values(u,src.city,src.place_id,src.rating,src.body,coalesce(src.pros,''),coalesce(src.cons,''),un,p_avatar)
  on conflict(owner_id,city,place_id) do update set
    rating=excluded.rating,body=excluded.body,pros=excluded.pros,cons=excluded.cons,username=excluded.username,avatar=excluded.avatar,published_at=now();
  return true;
end;
$$;
create or replace function public.gerdoo_unpublish_review(p_city text,p_place text)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'sign_in_required' using errcode='42501'; end if;
  delete from public.gerdoo_public_reviews where owner_id=auth.uid() and city=p_city and place_id=p_place;
  return true;
end;
$$;
create or replace function public.gerdoo_public_place_reviews(p_city text,p_place text,p_offset integer default 0)
returns table(username text,avatar text,rating smallint,body text,pros text,cons text,published_at timestamptz,mine boolean)
language sql stable security definer set search_path = ''
as $$
  select r.username,r.avatar,r.rating,r.body,r.pros,r.cons,r.published_at,coalesce(r.owner_id=auth.uid(),false)
  from public.gerdoo_public_reviews r where r.city=p_city and r.place_id=p_place
  order by r.published_at desc,r.username
  limit 20 offset greatest(0,least(coalesce(p_offset,0),100000));
$$;
create or replace function public.gerdoo_my_review_public(p_city text,p_place text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists(select 1 from public.gerdoo_public_reviews r where r.owner_id=auth.uid() and r.city=p_city and r.place_id=p_place);
$$;
revoke all on function public.gerdoo_publish_review(text,text,integer,text,text,text,text,boolean) from public,anon,authenticated;
revoke all on function public.gerdoo_unpublish_review(text,text) from public,anon,authenticated;
revoke all on function public.gerdoo_my_review_public(text,text) from public,anon,authenticated;
revoke all on function public.gerdoo_public_place_reviews(text,text,integer) from public,anon,authenticated;
grant execute on function public.gerdoo_publish_review(text,text,integer,text,text,text,text,boolean),public.gerdoo_unpublish_review(text,text),public.gerdoo_my_review_public(text,text) to authenticated;
grant execute on function public.gerdoo_public_place_reviews(text,text,integer) to anon,authenticated;

-- Apply after the public memories and public reviews migrations.
-- Owner access is assigned manually to the exact verified owner account. No client-side admin secrets.

create table if not exists public.gerdoo_admin_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  granted_at timestamptz not null default now()
);
alter table public.gerdoo_admin_members enable row level security;
revoke all on public.gerdoo_admin_members from public, anon, authenticated;
-- Do not activate unless the human owner explicitly confirms the exact Gerdoo username:
-- insert into public.gerdoo_admin_members(user_id)
-- select id from auth.users where lower(email) = lower('EXACT_USERNAME@accounts.gerdoo.invalid')
-- on conflict do nothing;

create or replace function public.gerdoo_admin_is_member()
returns boolean language sql stable security definer set search_path = ''
as $$
  select auth.uid() is not null and exists (
    select 1 from public.gerdoo_admin_members a where a.user_id = auth.uid()
  );
$$;
revoke all on function public.gerdoo_admin_is_member() from public, anon;
grant execute on function public.gerdoo_admin_is_member() to authenticated;

create or replace function public.gerdoo_admin_dashboard(p_kind text default 'users', p_offset integer default 0)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  v_offset integer := greatest(0, coalesce(p_offset,0));
  v_total bigint;
  v_items jsonb;
  v_counts jsonb;
begin
  if not public.gerdoo_admin_is_member() then
    raise exception 'Admin authorization required' using errcode='42501';
  end if;
  select jsonb_build_object(
    'users',(select count(*) from auth.users u where lower(u.email) ~ '^(?=[a-z0-9_.]{3,24}@)[a-z0-9_]+([.][a-z0-9_]+)*@accounts[.]gerdoo[.]invalid$'),
    'reviews',(select count(*) from public.gerdoo_public_reviews),
    'memories',(select count(*) from public.gerdoo_public_memories),
    'comments',(select count(*) from public.gerdoo_public_memory_comments)
  ) into v_counts;
  if p_kind='users' then
    select count(*) into v_total from auth.users u where lower(u.email) ~ '^(?=[a-z0-9_.]{3,24}@)[a-z0-9_]+([.][a-z0-9_]+)*@accounts[.]gerdoo[.]invalid$';
    select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at desc, t.username),'[]'::jsonb) into v_items from (
      select split_part(lower(u.email),'@',1) as username, u.created_at,
        (select count(*) from public.reviews r where r.user_id=u.id) as review_count,
        (select count(*) from public.gerdoo_public_reviews r where r.owner_id=u.id) as public_review_count,
        (select count(*) from public.gerdoo_public_memories m where m.owner_id=u.id) as public_memory_count,
        (select count(*) from public.gerdoo_public_memory_comments c where c.owner_id=u.id) as public_comment_count
      from auth.users u
      where lower(u.email) ~ '^(?=[a-z0-9_.]{3,24}@)[a-z0-9_]+([.][a-z0-9_]+)*@accounts[.]gerdoo[.]invalid$'
      order by u.created_at desc, username
      limit 25 offset v_offset
    ) t;
  elsif p_kind='reviews' then
    select count(*) into v_total from public.gerdoo_public_reviews;
    select coalesce(jsonb_agg(to_jsonb(t) order by t.published_at desc,t.username,t.city,t.place_id),'[]'::jsonb) into v_items from (
      select username,city,place_id,rating,body,pros,cons,published_at
      from public.gerdoo_public_reviews
      order by published_at desc,username,city,place_id
      limit 25 offset v_offset
    ) t;
  elsif p_kind='memories' then
    select count(*) into v_total from public.gerdoo_public_memories;
    select coalesce(jsonb_agg(to_jsonb(t) order by t.published_at desc,t.memory_id),'[]'::jsonb) into v_items from (
      select memory_id,username,city,title,body,published_at,photo
      from public.gerdoo_public_memories order by published_at desc,memory_id limit 25 offset v_offset
    ) t;
  elsif p_kind='comments' then
    select count(*) into v_total from public.gerdoo_public_memory_comments;
    select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at desc,t.id),'[]'::jsonb) into v_items from (
      select c.id,c.memory_id,c.username,c.body,c.created_at,m.title
      from public.gerdoo_public_memory_comments c
      join public.gerdoo_public_memories m on m.memory_id=c.memory_id
      order by c.created_at desc,c.id limit 25 offset v_offset
    ) t;
  else
    raise exception 'Unknown dashboard section' using errcode='22023';
  end if;
  return jsonb_build_object('counts',v_counts,'items',v_items,'total',v_total,'offset',v_offset);
end;
$$;
revoke all on function public.gerdoo_admin_dashboard(text,integer) from public, anon;
grant execute on function public.gerdoo_admin_dashboard(text,integer) to authenticated;

create or replace function public.gerdoo_admin_unpublish(
  p_kind text, p_key text, p_city text default null, p_place text default null
)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare v_deleted bigint;
begin
  if not public.gerdoo_admin_is_member() then
    raise exception 'Admin authorization required' using errcode='42501';
  end if;
  if p_kind='reviews' then
    -- Remove only the publicly visible snapshot; the private review and aggregate vote remain.
    delete from public.gerdoo_public_reviews where username=p_key and city=p_city and place_id=p_place;
  elsif p_kind='memories' then
    delete from public.gerdoo_public_memories where memory_id=p_key::uuid;
  elsif p_kind='comments' then
    delete from public.gerdoo_public_memory_comments where id=p_key::uuid;
  else
    raise exception 'Unknown moderation action' using errcode='22023';
  end if;
  get diagnostics v_deleted = row_count;
  return v_deleted > 0;
end;
$$;
revoke all on function public.gerdoo_admin_unpublish(text,text,text,text) from public, anon;
grant execute on function public.gerdoo_admin_unpublish(text,text,text,text) to authenticated;

commit;
