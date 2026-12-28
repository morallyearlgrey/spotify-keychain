begin;

alter table public.display_settings
  add column if not exists playlist_code_mode text not null default 'share'
    check (playlist_code_mode in ('share', 'collaborate')),
  add column if not exists playlist_invite_url text not null default ''
    check (char_length(playlist_invite_url) <= 1000),
  add column if not exists playlist_cover_jpeg text
    check (length(playlist_cover_jpeg) <= 250000),
  add column if not exists playlist_has_custom_cover boolean
    generated always as (playlist_cover_jpeg is not null) stored;

-- Save identifiable invitations separately without changing the existing display mode.
update public.display_settings
set playlist_invite_url = playlist_url
where playlist_invite_url = ''
  and playlist_url like 'https://open.spotify.com/%'
  and playlist_url ~ '[?&]pt=[^&#]+'
  and char_length(playlist_url) <= 1000;

create or replace function public.pocket_settings_version() returns trigger language plpgsql set search_path = '' as $$
begin
  new.version := old.version + 1;
  new.updated_at := now();
  if new.playlist_url is distinct from old.playlist_url
     or new.playlist_invite_url is distinct from old.playlist_invite_url
  then new.playlist_updated_at := now();
  end if;
  if new.jam_url is distinct from old.jam_url then new.jam_updated_at := now(); end if;
  return new;
end $$;

commit;
