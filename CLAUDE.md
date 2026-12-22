# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

Step 1 (scaffold) written, awaiting owner testing (`pnpm install`, then `pnpm dev`). Auth = email OTP on a single `/login` page. What exists: `books-plan.md` (the full spec — **read it in full before any implementation work**), `.env`/`.env.example`, `.gitignore`, prettier config. This file is a condensed operating guide; when it disagrees with the plan, the plan wins and this file should be updated. The project name **`books`** is final (also the Supabase schema name).

## What books is

Sibling of `../stuffbox` and `../filapp`, specialised for **physical books**: inventory, registry, ISBN barcode scanning, and a **visual bookshelf**. The home (`/`) is the bookshelf: fuzzy search + tabs **Libros / Autores / Stands / +** (the `+` opens **Series** and **Tags**) + A–Z index rail. **Libros** = 3-column cover grid with vertical scroll; **Autores** = cards with author avatars; **Stands** = vertical stack of stands, each repisa a horizontally scrolling row of books; **Series** = bookworms-style numbered rows; **Tags** = cards. Display modes **Portada / Lista / Espina** (spines with title/author on a color computed from the cover). Visual language (colors, fonts, cards) comes from **bookworms**. Books live in a **stand (librero) → shelf (repisa) → position**, arranged with a drag-and-drop visual editor (desktop + mobile). Loans, reading log, wishlist. Spanish UI, English code. **Vite + React SPA**, responsive + PWA. Enriched by **Open Library** (ISBN metadata) and **bookworms** (covers + digital copies).

Naming: code `stands` / `shelves` = UI "libreros" / "repisas".

## Reference projects (read from them; port, don't reinvent)

- `../filapp` — **closest reference** (Vite 8 + React 19, Base UI, TanStack Router, nuqs, fuse.js, PWA). Copy nearly verbatim: `ui/index-rail.jsx`, `ui/segmented-tabs.jsx`, `ui/drawer.jsx`, `SwipeViews`, `helpers/fuzzy-search.js`, `helpers/highlight.js` (+ component), `helpers/scroll.js` (`glideToElement`), `helpers/pwa.js`, app shell/`BottomTabs`, `alphabet-letter` utility. Its `CLAUDE.md` ("Índice A–Z", "Vista principal") describes the behavior to replicate. Swap `lucide-react` for Phosphor.
- `../bins` — Vite + React SPA with Supabase + RLS, direct CRUD, admin, settings, sidebar.
- `../stuffbox` — feature/code donor but it is **Next**: strip `'use client'`, `next/*`, `@supabase/ssr`, `src/proxy.js`, the `ClientComponent` gate, Phosphor `/ssr` imports; `process.env.NEXT_PUBLIC_*` → `import.meta.env.VITE_*`. Port: auth + provisioning, workspaces/invites, tags, `image-pipeline.js`, `photo-crop.js` + crop dialog + `CroppedPhoto`, `uploads.js`, `use-item-photos.js`, barcode scanner (`scan-sku-dialog.jsx`, `barcode.js`), `ai.js`, settings/cache, admin, `/migrate` skill.
- `../bookworms` (Vite SPA) — **design reference** (warm paper palette with burnt-orange `brand`, Merriweather / Noto Sans / Radley, `AuthorCard`, `SerieRow`/`SerieCard`, empty states, skeletons; tokens in `src/css/shadcn.css`, `fonts.css`, `utils.css`) and donor of `BookCover`, `AuthorAvatar`, `useAuthorAvatar`, `getAuthorPicture`, `checkPixel`, `keyCase`. Plus `../endpoints/src/endpoints/bookworms` — catalog API `https://endpoints.hckr.mx/bookworms`, header `x-dnn-apikey`: `/search/books?q=`, `/book/:libid`, file `request`/`validate`/`download`, `sendto-kindle`, `settings`.
- `../endpoints` — photo proxy `/stuffbox/photo/:sizeId/:ratio/*` (reused unchanged) and `proxys/custom` (`x-proxy-target`).
- `../pinia`, `../aura`, `../skills` — as in stuffbox.

## Shared infrastructure (same credentials and proxies as stuffbox)

- **Supabase:** same project/keys, **schema `books`** (`createClient(url, key, { db: { schema: 'books' } })`; schema must be in the dashboard's *Exposed schemas*). Plain supabase-js auth, session in localStorage — no SSR helpers, no middleware.
- **R2:** same bucket/credentials; keys `books/{workspace_id}/uploads/{photo_id}.jpg` (`R2_KEY_PREFIX=books`). The optimize function lists and deletes **only under that prefix** — never touch stuffbox objects.
- **Photo proxy / OpenRouter / ntfy:** same keys. `.env` is seeded from stuffbox and bookworms — never print, log, or commit its values. Only `VITE_*` vars reach the browser; secrets (`R2_*`, `OPENROUTER_*`) must never get that prefix.

## Commands

Package manager **pnpm**, Node 24. Standard Vite scripts once scaffolded. No automated tests by design. `/api` functions need `vercel dev` (plain `vite` doesn't serve them). Phone camera testing needs HTTPS (`server.host: true` + basic-ssl).

## Development process (owner's standing rule)

One feature at a time → implement → **stop** → owner tests manually → confirm → next. **Never run `git add`/`commit`/`push`** — the owner handles git. **Never self-verify** (no builds, typechecks, test runs, browsers, screenshots): state what changed and what to test, then stop. Keep this file and `books-plan.md` in sync.

## Design language (from bookworms; replaces stuffbox's theme)

Warm paper palette (oklch tokens from `../bookworms/src/css/shadcn.css`, light + warm dark), **`brand` burnt orange `oklch(0.52 0.17 44)`** as the accent (not `primary`), `--radius: 0.625rem`. Fonts: **Merriweather** (titles/names/numerals), **Noto Sans** (UI/body), **Radley** (accent), self-hosted via `@fontsource` for offline PWA. Recipes: cards `rounded-2xl bg-muted/25 hover:bg-muted/55`, count pills with `BookOpen`, hairline rows `border-border/60 hover:bg-brand/5`, brand "grow" bar on series/tag cards, dashed-border empty states, content-shaped skeletons. `--aspect-book: 340 / 510`.

## Architecture & conventions

- Vite 8 + React 19, **plain JS/JSX, no TypeScript ever**. TanStack Router (code-based, `src/router.jsx`), TanStack Query factories in `src/queries/*.js` (`myQuery = (opts) => ({ queryKey, queryFn, ...opts })`, `mutationFn` calls Supabase directly), nuqs for URL state, Tailwind v4 via `@tailwindcss/vite`, shadcn on Base UI, Phosphor icons, `motion`, `vite-plugin-pwa`, `@dnd-kit/core` + `sortable` for the editor.
- CRUD direct client → Supabase under **RLS** (`books.is_workspace_member`, `books.requesting_user_is_admin`, two permissive policies per table, `workspace_id` on every table, no `anon` grants). Server code only for secrets: Vercel functions `api/uploads/presign.js` and `api/uploads/optimize.js`.
- Open Library and bookworms are called **directly from the browser**; bookworms with `x-dnn-apikey`. Fall back to `/proxys/custom` only if CORS/rate limits require it.
- Conventions: `export const`, `$` prefix for refs (no `Ref` suffix), `async/await` never `.then()`, kebab-case files, PascalCase components, camelCase `use…` hooks, `src/{components,ui,helpers,services,hooks,constants,queries,providers,css}`, `cn()` with objects (never ternaries/template-literal classes), runtime values via CSS vars (`bg-(--x)` + `style={{ '--x': v }}`), `[&>svg]:size-X`, `size-X` over `w/h`, `rem` over `px`, Tailwind scale over arbitrary values, explicit color on every `shadow-*`, named early-return Loading/Empty/Error via `match()`, **mobile-first** (`sm:`/`lg:` layered up), dark mode via semantic tokens, `data-block="BlockName"` on new important blocks, event bus (`BusProvider`) instead of prop drilling.
- UI primitives: `DropdownMenu` not `<select>`, `Tooltip` not `title`, `useConfirm()` not `window.confirm`, `ResponsiveDialog` (Dialog on desktop, vaul Drawer on mobile) for forms.
- Navigation: mobile bottom nav (Estantería / Escanear / Deseos / Ajustes), desktop sidebar. Stands is a **tab** of the home, not a nav item.

## Domain rules (books-specific)

- **One `books` row = one title/edition you own**, with `quantity` (inventory count, default 1) for repeated copies (or a wishlist entry). `isbn13` is indexed but **not unique**; scanning an existing ISBN asks "sumar a la cantidad" vs "nueva entrada" vs "abrir el existente".
- **Location = `stands` → `shelves` → `books.shelf_id` + `books.shelf_order`.** Exactly two fixed levels (not a generic tree); `shelves.sort_order` is top → bottom. Deleting a stand cascades to its shelves; deleting a shelf sets its books' `shelf_id` to null ("sin ubicar") — layout changes never delete books. `shelf_order` is a double with **midpoint insertion** so a move is one single-row UPDATE of `(shelf_id, shelf_order)`; renormalize a shelf only when gaps get tiny. Batch scanning keeps the last shelf sticky and appends at the end.
- **Home tabs:** `view` ∈ `books|authors|stands|series|tags` (nuqs). **Libros** = 3-column cover grid (`grid-cols-3`, wider screens 4/6/8), vertical scroll, by title ignoring leading articles. **Autores** = a book under **each** author, letter by **surname**, `AuthorCard` grid with avatars (`author_cache` → Open Library author photo → `endpoints /facet/random?username=` → acronym; lazy, ~4 concurrent, persisted). **Series** (under `+`) = `SerieRow` list by `series_name` ordered by `series_index`, then "Sin serie". **Tags** (under `+`) = `SerieCard`-style cards, a book under each tag, then "Sin etiquetas". **Stands** = vertical stack of stand sections; each **repisa is a horizontally scrolling row** (vertical scroll between repisas, horizontal along books; `touch-action: pan-x pan-y`, page owns vertical), plus a final "Sin ubicar" row; no rail. `+` segment takes the label of the chosen Series/Tags view. `IndexRail` on all but Stands; empty letters dimmed; `#` last. Tapping an author/serie/tag opens `/author/$key`, `/serie/$key`, `/tag/$id` (header + 3-col cover grid).
- **Display modes** (`Portada / Lista / Espina`, persisted in local settings, **default Portada**): all virtualized. Spine = rotated title/author on `spine_color`, text color by WCAG contrast, width from `pages` (clamped), tiny deterministic height variation from `hash(id)`.
- **`spine_color`** is computed client-side from the cover (downsampled canvas, bucket, ignore near-white/black/low-saturation, most populous bucket) when a cover is chosen/changed, cached in `books.spine_color`; if the canvas is tainted (CORS) or there is no cover, fall back to a deterministic color from a hash of the title — never fail.
- **Fuzzy search:** `fuse.js`, accent/case-insensitive, weighted (title > authors > series > tags > rest), digits ⇒ exact ISBN match, matches highlighted (`highlight.js`). Index built client-side from the workspace's full book list (paginate `.range()` — Supabase caps at 1000 rows per request). Search composes with tabs and tag filters.
- **Tags:** free-form, workspace-scoped, many per book, `kind` ∈ `genre|type|other` only for grouping chips in filters/pickers. Open Library `subjects` produce **suggestions** in the review sheet; never auto-create tags without a tap.
- **Visual editor** (`/stand/$id?edit=1`, same page as the detail view): dnd-kit drag within/across shelves of the stand and from the searchable **"Sin ubicar" tray**; touch uses a ~250 ms long-press so scrolling still works; edge auto-scroll; shelves scroll horizontally on overflow (books keep real width). **Mobile fallback always available:** tap to select (multi), tap a "mover aquí" gap. Optimistic via TanStack Query with rollback. Cross-stand moves use a two-level (librero → repisa) chooser, also used by the review sheet and book detail.
- **Cover = one component, one size (`<BookCover>`), provenance in the DB.** Every cover is `aspect-book` (340/510, 2:3) everywhere, whatever the source; sources are forced into 2:3 with cover-fit. `books.cover_source` ∈ `bookworms|openlibrary|upload|none` + `cover_ref`: **bookworms covers are sprite sheets, not URLs** — `cover_ref` = bookworms `cover_id`, image `${VITE_BUCKET_URL}/covers/${floor(cover_id/12)}.webp` (4×3 sheet), CSS `background-size: 400% 300%` and `background-position: -{x·100}% -{y·100}%` with `x = cover_id % 4`, `y = floor(cover_id/4) % 3`; Open Library = `covers.openlibrary.org/b/{id|isbn}/{ref}-L.jpg?default=false`; `upload` = my own photo in R2 (`cover_r2_key` under `books/{workspace_id}/covers/`, framing in `cover_crop`, crop editor locked to 2:3); `none` = bookworms' gradient placeholder picked by `hash(book.id)` with the title. Default priority at save `upload` > `bookworms` > `openlibrary` > `none`; the user's choice from the cover picker is persisted. External covers are hotlinked, never copied. No Firebase vendor, no `VITE_COVER_VENDOR`. **Evidence photos (`book_photos`) are a separate thing:** proof of the physical copy only (condition, dedication, damage, receipt), never the cover (no `kind` field). They crop **exactly like stuffbox**: original stored untouched, square-masked at render, framing saved as `crop_x`/`crop_y`/`zoom`/`rotation`/`flip_x`/`flip_y` (all client-side; the proxy only downsizes; react-easy-crop UI only, never its canvas export), defaults centered/cover, no crop step on capture. Port `photo-crop.js` and the editor as-is.
- **ISBN pipeline** (`src/helpers/isbn.js`): strip → validate checksum → ISBN-10↔13 → accept only 978/979. Resolve in parallel with per-source failure isolation and an 8 s timeout: `isbn_cache` → Open Library → bookworms match. Metadata always lands in an **editable review sheet, never auto-saved**.
- **bookworms match is conservative:** high title similarity **and** ≥1 author match, else offer candidates; never auto-link on a weak match. `bookworms_libid` set ⇒ "Disponible en digital" + Descargar ePub / Enviar a Kindle via bookworms' request → wait ~5 s → validate → download flow (terminal "No disponible" state; honor its repository-online setting). Shown only when `VITE_BOOKWORMS_API_KEY` is configured.
- `status` ∈ `owned|wishlist|lent|sold|lost`; reading state is **per user** in `book_reading` (`want|reading|read|dnf`, no row = sin marcar), never on the shared `books` row; an open loan (`returned_at IS NULL`) ⇒ `status='lent'`, synced in the same mutation.
- No moves/packing, no QR labels, no maps in v1.

## Schema workflow

`db.sql` = canonical self-contained schema; `migrations/NNN_slug.sql` = idempotent increments (`ADD COLUMN IF NOT EXISTS`). Update both together via the `/migrate` skill (copy from `../stuffbox/.agents/skills/migrate`, schema `books`). Never hand-edit `db.sql` outside that flow.

## Spanish output

Any Spanish text (UI, copy, errors, replies) must be neutral Latin American / Mexican Spanish (tú-form). **Never** Rioplatense voseo.

## Build status (2026-12-13)

Steps 1–10 of `books-plan.md` §15 were implemented in one pass at the owner's request (a deviation from the one-feature-at-a-time rule), **never run or verified** — expect first-run fixes. Nothing has been run against the database yet, so everything (including `book_contents`, `books.quantity`, per-user `book_reading`) is part of the base schema, **migration 000 = `db.sql`**; `migrations/` is empty and the next incremental migration will be `001`. API functions: `api/uploads/{presign,optimize}.js` (need `vercel dev`; they verify the Supabase session, optimize requires `is_super_admin`).

## Stand design

`stands.style` (jsonb, in `db.sql` = migration 000) holds `{ preset, ...overrides }`: wall (solid/plaster/concrete/wallpaper patterns), frame, shelf, back (`open|solid|slats`), tone, extras (crown, lighting). Rendered purely with CSS by `components/stands/stand-frame.jsx` (`StandFrame`, `Plank`) from `helpers/stand-style.js` (presets, materials, `resolveStyle`, `buildSkinVars`); edited in `stand-design-dialog.jsx`. The `skin-*` utilities live in `css/utilities.css`.

## Cover extractor, shapes and deck

- **Extractor** (`components/covers/cover-extractor-dialog.jsx`): photo → AI finds the 4 corners (`api/ai/cover-corners.js`, draggable) → perspective warp (`helpers/cover-image.js`) → treatment: original / *mejora fiel* (canvas, non-generative) / *redibujar con IA* (`api/ai/restore-cover.js`, optional Open Library reference). AI results are saved with `cover_treatment='ai'`, `cover_ai_model`, `cover_original_r2_key` and always show an "IA" badge (`BookCover`). Server env: `OPENROUTER_API_KEY`, optional `OPENROUTER_VISION_MODEL`, `OPENROUTER_IMAGE_MODEL`.
- **Shapes/sizes:** `books.cover_shape|cover_aspect|size_class|width_mm|height_mm|depth_mm` (`helpers/book-shape.js`). Covers keep their real proportion inside the 2:3 cell; size scales width on shelves and spine height/width.
- **Deck** (`/deck`, `pages/deck.jsx`, `ui/deck.jsx` from stuffbox): like/dislike swipes stored in `book_ratings` (workspace-visible), undo supported.

## Catalogs, editions, spine and management screens

- All DB changes stay in `db.sql` (migration 000) until the owner says otherwise; `migrations/` is empty.
- `publishers`, `translators`, `book_translators`; `books.publisher_id` (+ `publisher` text kept as display name), `edition`, `edition_year`, `original_title`, `original_language`, `spine` jsonb. Quality ratings (`translation_rating`, `edition_rating` + notes) live in the private `book_reading`, so entity averages are per user. Pages `/publisher/$id`, `/translator/$id`; home `+` menu has Editoriales / Traductores.
- Editor: books and shelves reorder by drag (shelf handle), animated overlay/drop; `shelf_order` midpoint ordering unchanged.
- Management screens ported from stuffbox: `/collaborators`, `/workspace/settings`, `/admin/users`, `/admin/workspaces` (admin pages check `is_super_admin` in-component).

## Authors and series tables

`authors`, `series`, `book_authors` and `books.series_id` (in `db.sql`, migration 000). `books.authors text[]` and `books.series_name` stay as the display/search denormalization; saving a book matches names accent/case-insensitively and creates missing entries (`ensureCatalogEntry`). Author/series pages (`/author/$key`, `/serie/$key`) show editable notes (+ country / total volumes). `author_cache` still holds author photos. No rename UI yet (renaming an entity would need to rewrite the books' text columns).

## Stuffbox import

`pnpm import:stuffbox --location=<id> [--workspace=<id>] [--apply] [--copy-photos]` (`scripts/import-from-stuffbox.mjs`): dry-run by default; direct children of the root location become repisas; infers the books workspace from shared members; signs in with an email OTP using the app's publishable key (RLS applies; no service role key).

## Account, settings and admin (stuffbox parity)

Routes: `/profile`, `/settings` (home of grouped rows), `/settings/device`, `/workspaces`, `/workspace/new`, `/workspace/$id`, `/workspace/settings`, `/collaborators`, `/admin` (overview) with `/admin/{workspaces,users,settings}`. `useUserSetting(key, default)` (hooks/use-settings.js) syncs per-user settings through `user_settings`. Shared UI ported from stuffbox into `src/ui` (calendar, date-picker, checkbox, tabs, card, color-picker, stepper-input, number-scrubber, input-group, select-search, responsive-dropdown-menu, responsive-popover…). Book form: ISBN hero first with autocomplete (`components/books/isbn-hero.jsx`, `resolveIsbn`). Statistics are a chart dashboard (`components/stats/*`, SVG/CSS only). Skeuomorphic surfaces live in `css/utilities.css` (`surface-paper`, `surface-raised`, `surface-inset`, `ledge`, `grain`…).
