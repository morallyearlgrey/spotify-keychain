begin;

alter table public.display_settings
  add column if not exists display_colors jsonb not null default '{"now_playing":{"primary":"#101714","secondary":"#1ed760"},"playlist":{"primary":"#101714","secondary":"#1ed760"},"jam":{"primary":"#101714","secondary":"#1ed760"}}'::jsonb,
  add column if not exists playlist_id text not null default '',
  add column if not exists playlist_artwork_url text;

-- A single lease coordinates browser/device requests against Spotify's quota.
create or replace function public.acquire_playback_poll(p_user_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare acquired uuid;
begin
  insert into public.playback_snapshots(user_id) values(p_user_id) on conflict(user_id) do nothing;
  update public.playback_snapshots set lease_until = now() + interval '20 seconds'
  where user_id = p_user_id
    and (lease_until is null or lease_until < now())
    and fetched_at < now() - case
      when payload->>'is_playing' = 'true' then interval '2.5 seconds'
      else interval '5 seconds' end
  returning user_id into acquired;
  return acquired is not null;
end $$;
revoke all on function public.acquire_playback_poll(uuid) from public, anon, authenticated;
grant execute on function public.acquire_playback_poll(uuid) to service_role;

-- Artwork analysis finishes after the metadata response. Update only the
-- color of the still-current track, without overwriting newer progress.
create or replace function public.set_playback_artwork_color(
  p_user_id uuid, p_track_id text, p_artwork text, p_color text
) returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_color !~ '^#[0-9a-fA-F]{6}$' then
    raise exception 'invalid artwork color';
  end if;
  update public.playback_snapshots
  set payload = jsonb_set(payload, '{background_color}', to_jsonb(p_color))
  where user_id = p_user_id
    and payload->>'track_id' = p_track_id
    and payload->>'artwork' = p_artwork;
end $$;
revoke all on function public.set_playback_artwork_color(uuid,text,text,text) from public, anon, authenticated;
grant execute on function public.set_playback_artwork_color(uuid,text,text,text) to service_role;

commit;
