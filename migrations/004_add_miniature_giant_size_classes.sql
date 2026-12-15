-- Migration 004 — Add miniature and giant size classes to books
-- Run in Supabase SQL Editor

-- size_class gains 'miniature' (about 10 cm or less) and 'giant' (about 40 cm, folio / coffee-table books).
alter table books.books
  drop constraint if exists books_size_class_check;

alter table books.books
  add constraint books_size_class_check
  check (size_class in ('miniature', 'pocket', 'standard', 'large', 'xlarge', 'giant'));
