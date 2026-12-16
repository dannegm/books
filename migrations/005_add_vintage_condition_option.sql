-- Migration 005 — Add 'Vintage' to the condition option list
-- Run in Supabase SQL Editor

-- Condition options are seeded per workspace (src/services/provision-account.js), so
-- existing workspaces need the new value inserted. Appended after their last option;
-- skipped for workspaces that already have it.
insert into books.option_lists (workspace_id, field, value, sort_order)
select w.id, 'condition', 'Vintage',
       coalesce((select max(o.sort_order) from books.option_lists o where o.workspace_id = w.id and o.field = 'condition'), 0) + 1
from books.workspaces w
where not exists (
  select 1 from books.option_lists o
  where o.workspace_id = w.id and o.field = 'condition' and o.value = 'Vintage'
);
