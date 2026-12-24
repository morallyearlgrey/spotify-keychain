begin;
alter table public.spotify_connections add column if not exists refresh_lease_until timestamptz;
create or replace function public.acquire_spotify_refresh(p_user_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare acquired uuid;
begin
 update public.spotify_connections set refresh_lease_until=now()+interval '20 seconds'
 where user_id=p_user_id and expires_at<now()+interval '60 seconds'
 and (refresh_lease_until is null or refresh_lease_until<now())
 returning user_id into acquired;
 return acquired is not null;
end $$;
revoke all on function public.acquire_spotify_refresh(uuid) from public,anon,authenticated;
grant execute on function public.acquire_spotify_refresh(uuid) to service_role;
commit;

