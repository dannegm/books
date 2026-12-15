-- Migration 003 — Add special traits to books
-- Run in Supabase SQL Editor

-- Special traits of this physical copy (signed, damaged, dust jacket, bookmark, slipcase, boxset,
-- annotated, extra content…). Free list of ids defined in the app (src/constants/book-traits.js);
-- boxset_name is the name of the box set when the 'boxset' trait is on.
alter table books.books
  add column if not exists traits text[] not null default '{}',
  add column if not exists boxset_name text;
