-- Dedicated Supabase Preview project only. Requires its existing pg_cron extension.
-- Fail the migration rather than retaining temporary photographs without a purge.
begin;
create table public.surface_staged_photos (
  owner_id uuid not null,
  bundle_id uuid not null,
  slot text not null check (slot in ('front','back','frontAngle1','frontAngle2','backAngle1','backAngle2')),
  sha256 text not null check (sha256 ~ '^[a-f0-9]{64}$'),
  mime text not null check (mime in ('image/jpeg','image/png','image/webp')),
  image_base64 text not null check (length(image_base64) between 4 and 2184536),
  expires_at timestamptz not null check (expires_at <= now() + interval '31 minutes'),
  primary key (owner_id,bundle_id,slot)
);
create index surface_staged_photos_expires_idx on public.surface_staged_photos(expires_at);
alter table public.surface_staged_photos enable row level security;
revoke all on table public.surface_staged_photos from public, anon, authenticated;
grant select,insert,update,delete on table public.surface_staged_photos to service_role;
create function public.stage_surface_photo(
  p_owner uuid, p_bundle uuid, p_slot text, p_hash text, p_mime text, p_image text,
  p_expiry timestamptz
) returns void language plpgsql set search_path = '' as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_owner::text, 0));
  delete from public.surface_staged_photos where owner_id=p_owner and expires_at<=now();
  if not exists (select 1 from public.surface_staged_photos where owner_id=p_owner and bundle_id=p_bundle)
    and (select count(distinct bundle_id) from public.surface_staged_photos where owner_id=p_owner)>=4 then
    raise exception 'surface_bundle_limit';
  end if;
  insert into public.surface_staged_photos(owner_id,bundle_id,slot,sha256,mime,image_base64,expires_at)
    values(p_owner,p_bundle,p_slot,p_hash,p_mime,p_image,p_expiry)
    on conflict(owner_id,bundle_id,slot) do update set
      sha256=excluded.sha256,mime=excluded.mime,image_base64=excluded.image_base64,expires_at=excluded.expires_at;
end;
$$;
revoke all on function public.stage_surface_photo(uuid,uuid,text,text,text,text,timestamptz) from public,anon,authenticated;
grant execute on function public.stage_surface_photo(uuid,uuid,text,text,text,text,timestamptz) to service_role;
select cron.schedule('gempredict-preview-expired-surface-photos','*/5 * * * *',
  'delete from public.surface_staged_photos where expires_at <= now()');
commit;
