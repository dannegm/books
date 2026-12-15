-- Migration 002 — Add ai_review to books
-- Run in Supabase SQL Editor

-- AI review of the translation and the edition (shared with the workspace; each person's own
-- stars and notes stay in book_reading). Shape: { translation:{rating,review}, edition:{rating,review},
-- confidence, basedOn, caveats, sources[], model, web, generated_at }.
alter table books.books
  add column if not exists ai_review jsonb;
