begin;
alter table public.display_settings
  drop constraint if exists display_settings_mode_check;
alter table public.display_settings
  add constraint display_settings_mode_check
  check (mode in ('now_playing', 'cassette', 'playlist', 'jam'));
commit;
