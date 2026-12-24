begin;
create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default 'Listener' check (char_length(display_name) between 1 and 60),
 spotify_id text not null default '', spotify_name text not null default '', avatar_url text,
 created_at timestamptz not null default now()
);
create table if not exists public.spotify_connections (
 user_id uuid primary key references auth.users(id) on delete cascade,
 access_token text not null, refresh_token text not null, expires_at timestamptz not null,
 scope text not null default '', retry_after timestamptz
);
create table if not exists public.display_settings (
 user_id uuid primary key references auth.users(id) on delete cascade,
 mode text not null default 'now_playing' check(mode in ('now_playing','playlist','jam')),
 playlist_url text not null default '', playlist_title text not null default '', jam_url text not null default '',
 playlist_updated_at timestamptz, jam_updated_at timestamptz,
 brightness integer not null default 200 check(brightness between 0 and 255),
 version integer not null default 1, updated_at timestamptz not null default now()
);
create table if not exists public.playback_snapshots (
 user_id uuid primary key references auth.users(id) on delete cascade,
 payload jsonb, fetched_at timestamptz not null default '1970-01-01', lease_until timestamptz
);
create table if not exists public.keychain_state (
 id integer primary key default 1 check(id = 1),
 user_id uuid not null unique references auth.users(id) on delete cascade,
 credential_hash text not null unique, last_seen timestamptz,
 applied_version integer not null default 0, firmware_version text
);
alter table public.profiles enable row level security;
alter table public.spotify_connections enable row level security;
alter table public.display_settings enable row level security;
alter table public.playback_snapshots enable row level security;
alter table public.keychain_state enable row level security;
revoke all on public.profiles, public.spotify_connections, public.display_settings, public.playback_snapshots, public.keychain_state from anon, authenticated;
grant select on public.profiles, public.display_settings, public.playback_snapshots to authenticated;
grant all on public.profiles, public.spotify_connections, public.display_settings, public.playback_snapshots, public.keychain_state to service_role;
create policy pocket_profile_read on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy pocket_settings_read on public.display_settings for select to authenticated using ((select auth.uid()) = user_id);
create policy pocket_playback_read on public.playback_snapshots for select to authenticated using ((select auth.uid()) = user_id);
-- Credentials have no browser-readable policies. Device access is through authenticated server routes.
create or replace function public.pocket_settings_version() returns trigger language plpgsql set search_path = '' as $$
begin
 new.version := old.version + 1; new.updated_at := now();
 if new.playlist_url is distinct from old.playlist_url then new.playlist_updated_at := now(); end if;
 if new.jam_url is distinct from old.jam_url then new.jam_updated_at := now(); end if;
 return new;
end $$;
create trigger pocket_settings_version before update on public.display_settings for each row execute function public.pocket_settings_version();
create or replace function public.acquire_playback_poll(p_user_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare acquired uuid;
begin
 insert into public.playback_snapshots(user_id) values(p_user_id) on conflict(user_id) do nothing;
 update public.playback_snapshots set lease_until = now() + interval '20 seconds'
 where user_id = p_user_id
 and (lease_until is null or lease_until < now())
 and fetched_at < now() - interval '15 seconds'
 returning user_id into acquired;
 return acquired is not null;
end $$;
revoke all on function public.acquire_playback_poll(uuid) from public, anon, authenticated;
grant execute on function public.acquire_playback_poll(uuid) to service_role;
commit;

