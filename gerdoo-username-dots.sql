-- Already deployed: December 31, 2026. Existing account IDs and data unchanged.
-- Apply once on deployments with the original username restrictions.
begin;
alter table public.gerdoo_public_memories drop constraint gerdoo_public_memories_username_check, add constraint gerdoo_public_memories_username_check check(username ~ '^(?=[a-z0-9_.]{3,24}$)[a-z0-9_]+([.][a-z0-9_]+)*$');
alter table public.gerdoo_public_memory_comments drop constraint gerdoo_public_memory_comments_username_check, add constraint gerdoo_public_memory_comments_username_check check(username ~ '^(?=[a-z0-9_.]{3,24}$)[a-z0-9_]+([.][a-z0-9_]+)*$');
alter table public.gerdoo_public_reviews drop constraint gerdoo_public_reviews_username_check, add constraint gerdoo_public_reviews_username_check check(username ~ '^(?=[a-z0-9_.]{3,24}$)[a-z0-9_]+([.][a-z0-9_]+)*$');
alter table public.gerdoo_community_notifications drop constraint gerdoo_community_notifications_actor_check, add constraint gerdoo_community_notifications_actor_check check(actor ~ '^(?=[a-z0-9_.]{3,24}$)[a-z0-9_]+([.][a-z0-9_]+)*$');
do $migration$
declare r record; before_pattern constant text := '^[a-z0-9_]{3,24}@accounts[.]gerdoo[.]invalid$'; after_pattern constant text := '^(?=[a-z0-9_.]{3,24}@)[a-z0-9_]+([.][a-z0-9_]+)*@accounts[.]gerdoo[.]invalid$'; updated integer:=0; fn text;
begin
 for r in select p.oid,p.proname from pg_proc p join pg_namespace n on p.pronamespace=n.oid where n.nspname='public' and p.prokind='f' and p.proname in ('gerdoo_admin_dashboard','gerdoo_memory_comment_add_v2','gerdoo_memory_comment_like','gerdoo_memory_publish','gerdoo_notification_emit','gerdoo_publish_review') loop
  fn:=pg_get_functiondef(r.oid);
  if position(before_pattern in fn)=0 then raise exception 'Unexpected function state: %',r.proname; end if;
  execute replace(fn,before_pattern,after_pattern); updated:=updated+1;
 end loop;
 if updated<>6 then raise exception 'Expected six functions; got %',updated; end if;
 if not ('a.b@accounts.gerdoo.invalid' ~ after_pattern and 'reyhaneh@accounts.gerdoo.invalid' ~ after_pattern and 'a_b@accounts.gerdoo.invalid' ~ after_pattern and 'a..b@accounts.gerdoo.invalid' !~ after_pattern and '.abc@accounts.gerdoo.invalid' !~ after_pattern and 'abc.@accounts.gerdoo.invalid' !~ after_pattern and 'ab@accounts.gerdoo.invalid' !~ after_pattern and 'a.b@outside.example' !~ after_pattern) then raise exception 'Validation failed'; end if;
end $migration$;
commit;
