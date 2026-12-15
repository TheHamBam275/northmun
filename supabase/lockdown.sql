-- Run at deploy time, right after the new site is live (the old client writes straight to kv and would break).
drop policy if exists "anon insert northmun" on public.kv;
drop policy if exists "anon update northmun" on public.kv;
do $$ declare p record; begin
  for p in select policyname from pg_policies where schemaname='public' and tablename='kv' and cmd in ('INSERT','UPDATE','DELETE','ALL') loop
    execute format('drop policy %I on public.kv', p.policyname);
  end loop;
end $$;
revoke insert, update, delete on public.kv from anon, authenticated;
-- scrub codes out of the readable shared rows
update public.kv set value = jsonb_set(value,'{codes}',coalesce((select jsonb_agg(e - 'code') from jsonb_array_elements(value->'codes') e),'[]'::jsonb)), version = version + 1 where key = 'northmun-portal-v5' and jsonb_typeof(value->'codes') = 'array';
update public.kv set value = value - 'chairCodes', version = version + 1 where key = 'northmun-weekly-v1';
