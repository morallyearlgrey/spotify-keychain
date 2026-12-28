begin;

-- A delayed cover analysis may only change the palette for the current artwork.
create or replace function public.set_playback_artwork_palette(
  p_user_id uuid, p_track_id text, p_artwork text, p_background text, p_stripes text[]
) returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_background is null or p_background !~ '^#[0-9a-fA-F]{6}$'
    or cardinality(p_stripes) is distinct from 3
    or exists (
      select from unnest(p_stripes) as stripe where stripe is null or stripe !~ '^#[0-9a-fA-F]{6}$'
    )
  then
    raise exception 'invalid cassette palette';
  end if;

  update public.playback_snapshots
  set payload = payload || jsonb_build_object(
    'background_color', p_background,
    'cassette_stripes', p_stripes
  )
  where user_id = p_user_id
    and payload->>'track_id' = p_track_id
    and payload->>'artwork' = p_artwork;
end $$;

revoke all on function public.set_playback_artwork_palette(uuid,text,text,text,text[]) from public, anon, authenticated;
grant execute on function public.set_playback_artwork_palette(uuid,text,text,text,text[]) to service_role;

commit;
