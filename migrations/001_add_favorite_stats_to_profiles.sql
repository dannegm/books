-- Migration 001 — Add favorite_stats to profiles
-- Run in Supabase SQL Editor

-- Per-user list of stat keys (max 4, enforced in the app) pinned to the home page.
alter table books.profiles
  add column if not exists favorite_stats text[] not null default '{}';
