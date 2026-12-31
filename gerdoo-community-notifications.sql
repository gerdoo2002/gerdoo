-- Add public comment threads, comment likes, and private notifications.
-- Apply after gerdoo-community-schema.sql. Existing content stays untouched.
begin;
alter table public.gerdoo_public_memory_comments
  add column if not exists parent_id uuid references public.gerdoo_public_memory_comments(id) on delete set null;
create index if not exists gerdoo_comment_parent_idx on public.gerdoo_public_memory_comments(parent_id);

create table if not exists public.gerdoo_public_memory_comment_likes (
  comment_id uuid not null references public.gerdoo_public_memory_comments(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  primary key(comment_id,owner_id)
);
create table if not exists public.gerdoo_community_notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references auth.users(id) on delete cascade,
  actor_id uuid not null references auth.users(id) on delete cascade,
  actor text not null check(actor ~ '^(?=[a-z0-9_.]{3,24}$)[a-z0-9_]+([.][a-z0-9_]+)*$'),
  kind text not null check(kind in ('memory_like','memory_comment','comment_reply','comment_like')),
  memory_id uuid not null references public.gerdoo_public_memories(memory_id) on delete cascade,
  comment_id uuid references public.gerdoo_public_memory_comments(id) on delete cascade,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  check(recipient_id <> actor_id),
  check((kind='memory_like' and comment_id is null) or (kind<>'memory_like' and comment_id is not null))
);
create unique index if not exists gerdoo_notification_dedupe on public.gerdoo_community_notifications(recipient_id,actor_id,kind,memory_id,(coalesce(comment_id,'00000000-0000-0000-0000-000000000000'::uuid)));
create index if not exists gerdoo_notifications_recipient_time on public.gerdoo_community_notifications(recipient_id,created_at desc,id);
create index if not exists gerdoo_notifications_unread on public.gerdoo_community_notifications(recipient_id) where read_at is null;
alter table public.gerdoo_public_memory_comment_likes enable row level security;
alter table public.gerdoo_community_notifications enable row level security;
revoke all on public.gerdoo_public_memory_comment_likes,public.gerdoo_community_notifications from public,anon,authenticated;

-- Internal only: derive actor's public handle from verified account, never return IDs/e-mail.
create or replace function public.gerdoo_notification_emit(p_recipient uuid,p_actor uuid,p_kind text,p_memory uuid,p_comment uuid)
returns void language plpgsql security definer set search_path='' as $$
declare handle text;
begin
  if p_recipient is null or p_actor is null or p_recipient=p_actor then return; end if;
  select split_part(u.email,'@',1) into handle from auth.users u
    where u.id=p_actor and u.email ~ '^(?=[a-z0-9_.]{3,24}@)[a-z0-9_]+([.][a-z0-9_]+)*@accounts[.]gerdoo[.]invalid$';
  if not found then return; end if;
  insert into public.gerdoo_community_notifications(recipient_id,actor_id,actor,kind,memory_id,comment_id)
    values(p_recipient,p_actor,handle,p_kind,p_memory,p_comment) on conflict do nothing;
end $$;

create or replace function public.gerdoo_notification_on_memory_like()
returns trigger language plpgsql security definer set search_path='' as $$
declare recipient uuid;
begin
  select m.owner_id into recipient from public.gerdoo_public_memories m where m.memory_id=new.memory_id;
  perform public.gerdoo_notification_emit(recipient,new.owner_id,'memory_like',new.memory_id,null);
  return new;
end $$;

create or replace function public.gerdoo_notification_on_comment()
returns trigger language plpgsql security definer set search_path='' as $$
declare recipient uuid; parent_owner uuid;
begin
  select m.owner_id into recipient from public.gerdoo_public_memories m where m.memory_id=new.memory_id;
  if new.parent_id is not null then
    select c.owner_id into parent_owner from public.gerdoo_public_memory_comments c
      where c.id=new.parent_id and c.memory_id=new.memory_id;
    perform public.gerdoo_notification_emit(parent_owner,new.owner_id,'comment_reply',new.memory_id,new.id);
  end if;
  -- The memory author learns about comments, except if already notified as reply target.
  if recipient is distinct from parent_owner then
    perform public.gerdoo_notification_emit(recipient,new.owner_id,'memory_comment',new.memory_id,new.id);
  end if;
  return new;
end $$;

create or replace function public.gerdoo_notification_on_comment_like()
returns trigger language plpgsql security definer set search_path='' as $$
declare recipient uuid; target_memory uuid;
begin
  select c.owner_id,c.memory_id into recipient,target_memory
    from public.gerdoo_public_memory_comments c where c.id=new.comment_id;
  perform public.gerdoo_notification_emit(recipient,new.owner_id,'comment_like',target_memory,new.comment_id);
  return new;
end $$;

drop trigger if exists gerdoo_notify_memory_like on public.gerdoo_public_memory_likes;
create trigger gerdoo_notify_memory_like after insert on public.gerdoo_public_memory_likes
for each row execute function public.gerdoo_notification_on_memory_like();
drop trigger if exists gerdoo_notify_comment on public.gerdoo_public_memory_comments;
create trigger gerdoo_notify_comment after insert on public.gerdoo_public_memory_comments
for each row execute function public.gerdoo_notification_on_comment();
drop trigger if exists gerdoo_notify_comment_like on public.gerdoo_public_memory_comment_likes;
create trigger gerdoo_notify_comment_like after insert on public.gerdoo_public_memory_comment_likes
for each row execute function public.gerdoo_notification_on_comment_like();

create or replace function public.gerdoo_memory_comments_v2(p_memory_id uuid,p_offset integer default 0)
returns table(id uuid,username text,body text,created_at timestamptz,mine boolean,parent_id uuid,parent_username text,like_count integer,liked boolean)
language sql stable security definer set search_path='' as $$
 select c.id,c.username,c.body,c.created_at,coalesce(c.owner_id=auth.uid(),false),c.parent_id,p.username,
   (select count(*)::integer from public.gerdoo_public_memory_comment_likes l where l.comment_id=c.id),
   exists(select 1 from public.gerdoo_public_memory_comment_likes l where l.comment_id=c.id and l.owner_id=auth.uid())
 from public.gerdoo_public_memory_comments c
 left join public.gerdoo_public_memory_comments p on p.id=c.parent_id and p.memory_id=c.memory_id
 where c.memory_id=p_memory_id order by c.created_at desc,c.id
 limit 20 offset greatest(0,least(coalesce(p_offset,0),10000));
$$;

create or replace function public.gerdoo_memory_comment_add_v2(p_memory_id uuid,p_body text,p_consent boolean,p_parent_id uuid default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); handle text:=split_part(auth.jwt()->>'email','@',1); result uuid;
begin
 if u is null or p_consent is distinct from true or coalesce(auth.jwt()->>'email','') !~ '^(?=[a-z0-9_.]{3,24}@)[a-z0-9_]+([.][a-z0-9_]+)*@accounts[.]gerdoo[.]invalid$' then raise exception 'account and consent required' using errcode='42501'; end if;
 -- Comments and replies are public snapshots, never private messages. Only existing parents within this memory accepted.
 if p_parent_id is not null and not exists(select 1 from public.gerdoo_public_memory_comments c where c.id=p_parent_id and c.memory_id=p_memory_id) then
   raise exception 'invalid parent comment' using errcode='22023';
 end if;
 if p_body is null or length(btrim(p_body)) not between 1 and 140 then raise exception 'invalid comment' using errcode='22023'; end if;
 -- Serialize the user's v2 writes to enforce rate limit even with parallel requests.
 perform pg_advisory_xact_lock(hashtextextended(u::text,0));
 if exists(select 1 from public.gerdoo_public_memory_comments where owner_id=u and created_at>now()-interval '3 seconds') then raise exception 'slow down' using errcode='23514'; end if;
 insert into public.gerdoo_public_memory_comments(memory_id,owner_id,username,body,parent_id)
 values(p_memory_id,u,handle,btrim(p_body),p_parent_id) returning id into result;
 return result;
end $$;

-- Preserve the original RPC contract for old clients and share the same write limiter.
create or replace function public.gerdoo_memory_comment_add(p_memory_id uuid,p_body text,p_consent boolean)
returns uuid language sql security definer set search_path='' as $$
 select public.gerdoo_memory_comment_add_v2(p_memory_id,p_body,p_consent,null);
$$;
revoke all on function public.gerdoo_memory_comment_add(uuid,text,boolean) from public,anon,authenticated;
grant execute on function public.gerdoo_memory_comment_add(uuid,text,boolean) to authenticated;

create or replace function public.gerdoo_memory_comment_like(p_comment_id uuid,p_liked boolean)
returns integer language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); result integer;
begin
 if u is null or coalesce(auth.jwt()->>'email','') !~ '^(?=[a-z0-9_.]{3,24}@)[a-z0-9_]+([.][a-z0-9_]+)*@accounts[.]gerdoo[.]invalid$' then raise exception 'account required' using errcode='42501'; end if;
 if p_liked is null then raise exception 'invalid like' using errcode='22023'; end if;
 if not exists(select 1 from public.gerdoo_public_memory_comments where id=p_comment_id) then raise exception 'comment unavailable' using errcode='22023'; end if;
 if p_liked then insert into public.gerdoo_public_memory_comment_likes(comment_id,owner_id) values(p_comment_id,u) on conflict do nothing;
 else delete from public.gerdoo_public_memory_comment_likes where comment_id=p_comment_id and owner_id=u; end if;
 select count(*)::integer into result from public.gerdoo_public_memory_comment_likes where comment_id=p_comment_id;
 return result;
end $$;

create or replace function public.gerdoo_notifications()
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid:=auth.uid(); unread integer; items jsonb;
begin
 if u is null then raise exception 'account required' using errcode='42501'; end if;
 select count(*)::integer into unread from public.gerdoo_community_notifications n where n.recipient_id=u and n.read_at is null;
 select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at desc,t.id),'[]'::jsonb) into items from (
  select n.id,n.kind,n.actor,n.memory_id,m.city,m.title,n.comment_id,n.created_at,(n.read_at is not null) as read
  from public.gerdoo_community_notifications n join public.gerdoo_public_memories m on m.memory_id=n.memory_id
  where n.recipient_id=u order by n.created_at desc,n.id limit 50
 ) t;
 return jsonb_build_object('unread',unread,'items',items);
end $$;

create or replace function public.gerdoo_notification_read(p_id uuid default null)
returns integer language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); affected integer;
begin
 if u is null then raise exception 'account required' using errcode='42501'; end if;
 update public.gerdoo_community_notifications set read_at=now()
 where recipient_id=u and read_at is null and (p_id is null or id=p_id);
 get diagnostics affected = row_count;
 return affected;
end $$;

create or replace function public.gerdoo_memory_public_get(p_memory_id uuid)
returns table(memory_id uuid,city text,title text,body text,entry_date date,username text,avatar text,photo text,age smallint,residence text,published_at timestamptz,likes integer,comments integer,liked boolean,mine boolean)
language sql stable security definer set search_path='' as $$
 select m.memory_id,m.city,m.title,m.body,m.entry_date,m.username,m.avatar,m.photo,m.age,m.residence,m.published_at,
 (select count(*)::integer from public.gerdoo_public_memory_likes l where l.memory_id=m.memory_id),
 (select count(*)::integer from public.gerdoo_public_memory_comments c where c.memory_id=m.memory_id),
 exists(select 1 from public.gerdoo_public_memory_likes l where l.memory_id=m.memory_id and l.owner_id=auth.uid()),
 coalesce(m.owner_id=auth.uid(),false)
 from public.gerdoo_public_memories m where m.memory_id=p_memory_id;
$$;

revoke all on function public.gerdoo_notification_emit(uuid,uuid,text,uuid,uuid),public.gerdoo_notification_on_memory_like(),public.gerdoo_notification_on_comment(),public.gerdoo_notification_on_comment_like(),
public.gerdoo_memory_comments_v2(uuid,integer),public.gerdoo_memory_comment_add_v2(uuid,text,boolean,uuid),public.gerdoo_memory_comment_like(uuid,boolean),public.gerdoo_notifications(),public.gerdoo_notification_read(uuid),public.gerdoo_memory_public_get(uuid) from public,anon,authenticated;
grant execute on function public.gerdoo_memory_comments_v2(uuid,integer),public.gerdoo_memory_public_get(uuid) to anon,authenticated;
grant execute on function public.gerdoo_memory_comment_add_v2(uuid,text,boolean,uuid),public.gerdoo_memory_comment_like(uuid,boolean),public.gerdoo_notifications(),public.gerdoo_notification_read(uuid) to authenticated;
commit;
