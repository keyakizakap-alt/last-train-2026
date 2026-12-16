-- train_limit の集計行が増え続けないように、最終更新から3日を過ぎた行を少しずつ削除する。
-- 202612150001_train.sql の適用後に一度だけ適用する。
begin;
alter table public.train_limit
  add column if not exists at timestamptz not null default now();
create index if not exists train_limit_at on public.train_limit (at);

create or replace function public.train_take() returns boolean
language plpgsql security definer set search_path = '' as $$
declare n int; t timestamp := timezone('UTC', now());
begin
  if auth.uid() is null then return false; end if;
  -- 呼び出しのおよそ2%で古い集計を掃除する（索引つきの範囲削除）
  if random() < 0.02 then
    delete from public.train_limit where at < now() - interval '3 days';
  end if;
  insert into public.train_limit as l (bucket, hits, at)
  values (auth.uid()::text || ':' || date_trunc('minute', t)::text, 1, now())
  on conflict (bucket) do update set hits = l.hits + 1, at = now()
  returning hits into n;
  if n > 6 then return false; end if;
  insert into public.train_limit as l (bucket, hits, at)
  values ('day:' || t::date, 1, now())
  on conflict (bucket) do update set hits = l.hits + 1, at = now()
  returning hits into n;
  return n <= 200;
end; $$;

revoke all on function public.train_take() from public, anon;
grant execute on function public.train_take() to authenticated;
commit;
