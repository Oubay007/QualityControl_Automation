-- OF availability enforcement (race-safe safety net).
--
-- The Production page already blocks creating an OF whose article or machine is
-- assigned to an In Progress OF. A guarding re-query happens right before the
-- insert, but two browsers creating OFs at the exact same instant can still
-- both pass that check. The partial unique indexes below make that impossible:
-- the database itself refuses a second In Progress OF for the same article or
-- machine, no matter how many requests race.
--
-- Run once in the Supabase SQL editor (Dashboard -> SQL editor). Idempotent.

-- An article can be "In Progress" on at most one OF at a time.
create unique index if not exists ofs_one_active_article
  on public.ofs (article_id)
  where status = 'in_progress';

-- A machine can likewise run at most one In Progress OF at a time.
create unique index if not exists ofs_one_active_machine
  on public.ofs (machine_id)
  where status = 'in_progress';

-- OF numbers should be unique throughout the life of the table.
create unique index if not exists ofs_number_unique
  on public.ofs (of_number);