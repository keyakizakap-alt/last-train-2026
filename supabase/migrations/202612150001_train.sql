begin;
create table public.train_saves(
 owner uuid primary key references auth.users(id) on delete cascade,
 state jsonb not null check (jsonb_typeof(state)='object' and octet_length(state::text)<2048)
);
alter table public.train_saves enable row level security;
revoke all on public.train_saves from public,anon,authenticated;
grant select,insert,update on public.train_saves to authenticated;
create policy own_game on public.train_saves for all to authenticated
using ((select auth.uid())=owner) with check ((select auth.uid())=owner);
create table public.train_limit(bucket text primary key, hits int not null);
alter table public.train_limit enable row level security;
revoke all on public.train_limit from public,anon,authenticated;
create function public.train_take() returns boolean language plpgsql security definer set search_path='' as $$
declare n int; t timestamp:=timezone('UTC',now());
begin
 if auth.uid() is null then return false; end if;
 insert into public.train_limit values (auth.uid()::text||':'||date_trunc('minute',t)::text,1)
 on conflict(bucket) do update set hits=public.train_limit.hits+1 returning hits into n;
 if n>6 then return false; end if;
 insert into public.train_limit values ('day:'||t::date,1)
 on conflict(bucket) do update set hits=public.train_limit.hits+1 returning hits into n;
 return n<=200;
end; $$;
revoke all on function public.train_take() from public,anon;
grant execute on function public.train_take() to authenticated;
commit;
