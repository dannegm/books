-- Migration 006 — Add own cover design to books
-- Run in Supabase SQL Editor

-- Design of a cover made in the app for books without a cover image (cover_source = 'none'):
-- { bg, bg2, text_color, accent_color, font, font_scale, align, valign, decor, show_author }.
alter table books.books
  add column if not exists cover_design jsonb;
