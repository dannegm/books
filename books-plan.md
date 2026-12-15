# BOOKS — Plan (Vite + React SPA, PWA)

> Sibling of `stuffbox` and `filapp`, focused on **physical books**: inventory, registry, ISBN barcode scanning, and a **visual bookshelf** — the app opens as a shelf of your books, with search, A–Z index scrolling, tags, and a drag-and-drop editor to arrange books on the repisas of each librero. Same Supabase project, same R2 bucket, same photo proxy, same credentials. Enriched with **Open Library** (metadata by ISBN) and **bookworms** (covers + digital-copy suggestions).
> The name **`books` is final** (also the Supabase schema name). This is the spec; one feature at a time → implement → stop → owner tests → next.

## Reference projects (paths on the owner's machine)

- **filapp** — `../filapp` — **closest reference**: Vite 8 + React 19 SPA, Base UI, TanStack Router, nuqs, fuse.js, PWA. Donor for the home shell: `src/ui/index-rail.jsx` (A–Z rail), `src/ui/segmented-tabs.jsx` (draggable sliding tabs), `src/helpers/fuzzy-search.js`, `src/helpers/highlight.js` + highlight component, `src/helpers/scroll.js` (`glideToElement`), `src/ui/drawer.jsx`, `src/helpers/pwa.js`, `SwipeViews`, app shell/`BottomTabs`, the `alphabet-letter` fisheye utility in `css/utilities.css`. Its `CLAUDE.md` §"Índice A–Z" and "Vista principal" describe the behavior to replicate.
- **bins** — `../bins` — Vite + React SPA with Supabase + RLS, direct CRUD, admin (nuqs tables), settings, sidebar.
- **stuffbox** — `../stuffbox` — feature/code donor (it is Next, so port, don't copy blindly): auth screens, workspaces + invites, photo pipeline + crop editor, R2 uploads service, barcode scanner, AI service, tags, settings/cache services, admin, `/migrate` skill. See §3 "Porting".
- **bookworms** — `../bookworms` (Vite SPA, TanStack Router) + `../endpoints/src/endpoints/bookworms` (API `https://endpoints.hckr.mx/bookworms`): catalog search, covers, digital download, Kindle. **Also the design reference** (colors, typography, cards for authors/series, empty/loading states) and the donor of `BookCover` (`src/components/book/book-cover*.jsx`), `AuthorAvatar`/`useAuthorAvatar`, `getAuthorPicture` (`services/openlibrary.js`), `checkPixel`, `keyCase`/`toAcronym`.
- **endpoints** — `../endpoints` — photo-resize proxy (`/stuffbox/photo/...`, reused unchanged) and `proxys/custom`.
- **pinia / aura / skills** — as in stuffbox.

---

## 1. What books is

A personal (and shareable) **library**: which physical books I own, **which librero and repisa each one is on**, who I lent them to, what I've read. Adding a book must be nearly effortless: **scan the ISBN barcode → metadata and cover fill themselves.**

**The home screen is the bookshelf** (§8): all my books, searchable, browsable through the tabs **Libros / Autores / Stands / +** (the **+** opens **Series** and **Tags**) with an A–Z index rail, and displayable as covers, list, or **spines**. The **Stands** tab shows each physical librero in detail and opens a **visual editor** to arrange books on its repisas.

No generic location tree, no moves, no packing: where a book lives is exactly **librero → repisa → position** (§5).

UI language **Spanish** (neutral Latin American / Mexican). Code, identifiers, DB columns, comments **English**. No i18n layer. **Naming:** `stands` (code) = "libreros" (UI); `shelves` (code) = "repisas" (UI).

## 2. Platforms: responsive web + PWA

One Vite SPA, **mobile-first**, desktop and mobile from the same code, installable as a **PWA** (`vite-plugin-pwa`, pattern from FILapp). Native wrappers out of scope.

- **Navigation:** mobile = bottom nav (Estantería / Escanear / Deseos / Ajustes — Stands is a tab of the Estantería, not a nav item) in the FILapp app-shell style; desktop (`lg:`) = sidebar (bins/stuffbox style). Same routes.
- **Camera/barcode needs a secure context** (`localhost` or HTTPS). Phone testing on the LAN: `server.host: true` + HTTPS (`@vitejs/plugin-basic-ssl`) or a tunnel.
- **Scanner:** native `BarcodeDetector` where available, `@zxing/browser` + `@zxing/library` fallback (iOS Safari). Port `../stuffbox/src/components/items/scan-sku-dialog.jsx` + `src/helpers/barcode.js`; EAN-13 978/979 only; ISBN-10 accepted when typed.
- **Desktop:** USB/Bluetooth scanners type digits + Enter into a plain ISBN input; manual entry always available.

## 3. Architecture & stack

- **Vite 8 + React 19, plain JavaScript (JSX), no TypeScript ever.** pnpm, Node 24. SPA, no SSR — no `<ClientComponent>` gate, no Server Components.
- **Router:** TanStack Router (as bookworms/filapp). **State:** TanStack Query factories in `src/queries/*.js`. **URL state:** nuqs. Tailwind v4 (`@tailwindcss/vite`), shadcn/ui on Base UI, Phosphor icons (default entry), `@supabase/supabase-js`, `motion`, `color`.
- **Auth:** plain Supabase Auth (email OTP code: `signInWithOtp({ shouldCreateUser: true })` + `verifyOtp({ type: 'email' })` on a single `/login` page, localStorage session); no `@supabase/ssr`, no middleware. `AuthProvider` + `ensureAccountProvisioned` (ported) on every authenticated session.
- **CRUD:** direct client → Supabase under **RLS**. No API layer.
- **Server-side only for secrets — Vercel serverless functions in `/api`:**

```
POST /api/uploads/presign    # R2 secret → presigned PUT urls
POST /api/uploads/optimize   # R2 secret → list + delete unreferenced objects under books/
```

  Read `R2_*` from server env (no `VITE_` prefix). Escape hatch: move to `../endpoints` as a `books` router.
- **External data, called directly from the browser:** Open Library (public, CORS-enabled) and bookworms (`x-dnn-apikey`, same model as the bookworms SPA). If CORS/rate limits bite, route via `endpoints` **`/proxys/custom`** (`x-proxy-target`).
- Conventions identical to stuffbox/filapp: JS only, `export const`, `$` ref prefix, `async/await` never `.then()`, kebab-case files, `src/{components,ui,helpers,services,hooks,constants,queries,providers,css}`, `cn()` with objects, CSS-var runtime values, `rem`, explicit `shadow-*` colors, named Loading/Empty/Error via `match()`, mobile-first, dark mode via semantic tokens, `data-block` on important blocks, event bus for cross-tree flows (selection ↔ actions, editor).

### Design language (ported from bookworms — replaces stuffbox's violet/amber theme)

- **Palette:** bookworms' warm "paper" tokens, light and dark, copied from `../bookworms/src/css/shadcn.css` (`@theme inline` + `:root`/`.dark`, oklch): background `oklch(0.963 0.022 80)`, foreground `oklch(0.14 0.022 60)`, card/popover `oklch(0.940 0.025 78)`, muted/secondary `oklch(0.905 0.021 72)`, muted-foreground `oklch(0.56 0.052 65)`, border `oklch(0.36 0.044 60 / 15%)`, **brand burnt orange `oklch(0.52 0.17 44)`** (`oklch(0.65 0.18 45)` in dark; dark background `oklch(0.10 0.012 60)`, card `oklch(0.17 0.014 58)`). `--radius: 0.625rem`. `brand` (not `primary`) is the accent color: underline bars, index numbers, hover tints (`bg-brand/5`), avatar fallbacks (`bg-brand/15 text-brand`), focus ring (`--ring` = brand/40%). The spine/cover gradients are the only saturated colors on screen.
- **Typography:** **Merriweather** (titles, names, numerals — `font-merriweather`), **Noto Sans** (UI/body/captions — `font-noto`), **Radley** (serif accent for hero/headline moments — `font-radley`). Self-hosted with `@fontsource` packages (not the Google `@import` bookworms uses) so the PWA works offline.
- **Recipes:** card `rounded-2xl bg-muted/25 hover:bg-muted/55 transition-colors`; count pill `inline-flex items-center gap-1 text-[11px] text-muted-foreground bg-background/70 border border-border/50 px-2.5 py-0.5 rounded-full` with a `BookOpen` icon; hairline list rows `border-b border-border/60 hover:bg-brand/5`; hover arrow `→` in brand sliding in; "grow" brand bar (`h-[2px] w-5 → w-9`) above series/tag names; dashed-border **empty states** (icon square + "Sin resultados" + hint, `font-noto`); content-shaped **Skeletons** (cover skeleton uses `aspect-book`).
- **Book proportions:** `--aspect-book: 340 / 510` (2:3) → `aspect-book` utility; every cover in the app uses it (§6.1).
- Dark mode via the same tokens (warm dark), semantic classes only. Port `css/fonts.css`, `css/shadcn.css`, `css/utils.css` (`flex-center`, `aspect-book`), `css/animations.css` as the base theme.

### Porting (Next/other → this Vite app)

From stuffbox drop/replace: `'use client'`, `next/*`, `@supabase/ssr`, `src/proxy.js`, `ClientComponent`, Phosphor `/ssr` import path; `process.env.NEXT_PUBLIC_*` → `import.meta.env.VITE_*`; App Router layout → code-based routes; Route Handlers → `/api` functions. Framework-agnostic code (helpers, services, hooks, queries, `src/ui`, providers) ports as-is. From filapp (already Vite): copy nearly verbatim; swap `lucide-react` icons for Phosphor to match stuffbox's primary set.

## 4. Shared infrastructure ("same credentials and proxies")

- **Supabase:** same project/keys, **schema `books`** (`db: { schema: 'books' }`; add `books` to *Exposed schemas*). Auth users are shared project-wide; `books.profiles` is its own table created by `ensureAccountProvisioned` — existing stuffbox users sign in with the same email/password.
- **R2:** same bucket and credentials; keys **`books/{workspace_id}/uploads/{photo_id}.jpg`**; `optimize` lists/deletes **only under `books/`**.
- **Photo proxy:** reuse `endpoints` `GET /stuffbox/photo/:sizeId/:ratio/*` unchanged. Port `src/helpers/photos.js` as-is. (A `/books/photo` alias in `endpoints` is a 3-line change, not needed now.)
- **OpenRouter / ntfy:** same keys; AI stays BYOK client-side via ported `src/services/ai.js`.
- **Env:** `.env` seeded from stuffbox/bookworms; client vars use `VITE_`. See `.env.example`.

## 5. Data model (schema `books`)

Id strategy as in stuffbox: `workspaces`, `stands`, `shelves`, `books` get client-generated `nanoid(8)` text PKs; others `uuid`. **Reused from stuffbox unchanged** (schema renamed): `profiles`, `workspaces`, `workspace_members`, `workspace_invites`, `option_lists`, `app_settings`, `workspace_settings`, `user_settings`, and the same RLS (`books.is_workspace_member`, `books.requesting_user_is_admin`, two policies per table, no `anon` grants; every table carries `workspace_id` so the policy stays one-liner). **Not carried over:** `locations`, `location_photos`, `moves`, `movement_log`, packing.

### `stands` (libreros — a physical bookcase)

`id` PK · `workspace_id` (cascade) · `name` ("Librero sala") · `color` · `icon` jsonb `{library,name}` (nullable) · `sort_order` · `created_at`.

### `shelves` (repisas — a row inside a stand)

`id` PK · `workspace_id` (cascade) · `stand_id` → stands (**cascade**) · `name` (nullable label: "Novelas", "Manga") · `sort_order` int (**top → bottom**) · `created_at`. A stand's repisas are just this ordered list (no 2D grid in v1). Deleting a stand deletes its repisas; deleting a repisa **sets its books' `shelf_id` to null** (books are never deleted by layout changes; they return to the "sin ubicar" tray).

### `books` (one row = one physical copy, or a wishlist entry)

`id` PK · `workspace_id` (cascade) · **`shelf_id` → shelves (nullable, `ON DELETE SET NULL`)** · **`shelf_order` double precision (position left → right inside the repisa)** · `status` `'owned'|'wishlist'|'lent'|'sold'|'lost'` default `'owned'` · `title` · `subtitle` · `authors` text[] · `isbn13` (nullable, normalized, indexed, **not unique**) · `isbn10` · `publisher` · `published_year` int · `language` · `pages` int · `description` · `edition` · `format` (ref → option_lists) · `condition` (ref → option_lists) · `series_name` · `series_index` numeric · `subjects` text[] · `purchase_price` numeric · `purchase_currency` · `acquired_month`/`acquired_year` · `reading_status` `'unread'|'reading'|'read'|'dnf'` default `'unread'` · `started_at`/`finished_at` date · `rating` smallint 1–5 · `notes` · `quantity` int default 1 · **cover (§6.1):** `cover_source` `'bookworms'|'openlibrary'|'upload'|'none'` · `cover_ref` text (provider-specific reference) · `cover_r2_key` text (only for `upload`) · `cover_crop` jsonb `{crop_x,crop_y,zoom,rotation,flip_x,flip_y}` (only for `upload`) · **`spine_color`** text hex (nullable; computed from the cover, §8.4) · `openlibrary_key` · `bookworms_libid` · `digital_available` bool · timestamps.

`shelf_order` uses **midpoint insertion** (drop between neighbors A and B ⇒ `(A+B)/2`; at the ends ±1), so a move is **one single-row UPDATE** of `(shelf_id, shelf_order)`; renormalize a repisa to 1,2,3… only when the gap falls below ~1e-6. Books with `shelf_id IS NULL` are "sin ubicar".

### `tags` + `book_tags`

`tags` as in stuffbox (`id`, `workspace_id`, `name`, `color`, `icon`) plus **`kind`** text default `'other'` (`'genre'|'type'|'other'`, only used to group chips in filters/pickers: *Género* — fantasía, ciencia ficción… · *Tipo* — antología, relato corto, manga, cómic… · *Otros*). Tags are free-form and workspace-scoped; a book has many. `book_tags`: `book_id` → books (cascade) · `tag_id` → tags (cascade) · PK `(book_id, tag_id)`. The review sheet **suggests** tags from Open Library `subjects` (mapped by name against existing tags, never auto-created without a tap).

### `book_photos` — **evidence only, not covers**

Photos are extras: proof of the physical copy (condition, dedication, damage, the shelf, receipt). They never become the cover (a custom cover is a separate upload, §6.1). They are **cropped exactly like stuffbox's `item_photos`**: the original is stored untouched, displayed **square-masked at render**, with the framing saved as `{crop_x, crop_y, zoom, rotation, flip_x, flip_y}` — all **client-side**; the `endpoints` proxy only downsizes (`sharp`, `fit: 'outside'`) and never crops (react-easy-crop output is UI only, never its canvas export; no crop step on capture, adjust later). Port `src/helpers/photo-crop.js`, the crop dialog, `CroppedPhoto`, and `use-item-photos.js` from stuffbox as-is.

`id` uuid · `book_id` → books (cascade) · `r2_key` (`books/{workspace_id}/uploads/{photo_id}.jpg`) · `crop_x` float 0 · `crop_y` float 0 · `zoom` float 1 · `rotation` float 0 · `flip_x` bool false · `flip_y` bool false (`crop_x`/`crop_y` stored as a *fraction* of react-easy-crop's crop area so they scale to any container; flip wraps around the translate+rotate+scale transform) · `caption` text (nullable) · `order` int default 0 · `created_at`.

### `books.quantity` — int ≥ 1, inventory count of copies this row represents (scanning an existing ISBN offers "sumar a la cantidad").

### `book_contents` — `id` uuid · `book_id` (cascade) · `title` · `author` (nullable = same as the book) · `position` · `page_start` (nullable) · `notes`. Sub-works of a book (stories of an anthology/compendium), ordered; edited as a list inside the book detail and searchable by fuse.js.

### `book_reading` — `(book_id, user_id)` PK · `status` want|reading|read|dnf (no row = sin marcar) · `rating` · `started_at` · `finished_at`. **Per user**, not shared: each member tracks their own reading. Replaces the old shared `books.reading_status`.

### `book_loans` — `id` uuid · `book_id` (cascade) · `borrower` · `lent_at` · `due_at` (nullable) · `returned_at` (nullable) · `notes`. Open loan = `returned_at IS NULL`; client keeps `books.status='lent'` in sync in the same mutation.

### `isbn_cache` — `isbn13` PK · `openlibrary` jsonb · `bookworms` jsonb · `fetched_at`. Public data: read/write by any authenticated user; refetch after 30 days.

### `author_cache` — avatar resolution cache

`name_key` text PK (`keyCase(name)`: lowercase, accent-stripped, kebab) · `name` · `picture_url` text (nullable: Open Library author photo, null = none exists) · `openlibrary_key` text (e.g. `OL23919A`) · `fetched_at`. Public data, read/write by any authenticated user; refetch after 90 days. Avoids re-querying Open Library for every author on every visit.

## 6. ISBN pipeline (the core add flow)

`scan or type → normalize → resolve → review → save`

1. **Normalize** (`src/helpers/isbn.js`): strip hyphens/spaces, validate checksum, ISBN-10 ↔ 13, accept only 978/979 with a friendly rejection otherwise.
2. **Duplicate check:** same `isbn13` already in the workspace → "otra copia" (new row or `quantity`+1) vs "abrir el existente".
3. **Resolve** in parallel, per-source failure isolation, 8 s timeout: `isbn_cache` → Open Library `GET /api/books?bibkeys=ISBN:{isbn13}&format=json&jscmd=data` (fallback `GET /isbn/{isbn}.json` for work key + description) → bookworms `GET /search/books?q=` title+author match.
4. **Review sheet** (`ResponsiveDialog`): prefilled **editable** form + cover candidates + tag suggestions + **librero/repisa picker** (optional). Never auto-saved. Unknown ISBN → empty form with the ISBN prefilled; optional title search via Open Library `search.json`.
5. **Save** → insert `books` (+ `book_tags`), compute `spine_color` from the chosen cover. **"Guardar y escanear otro"** keeps the scanner open and the **last chosen repisa sticky**; each scanned book is appended at the end of that repisa (`shelf_order` = last + 1).

**Cover:** one component, one size, provenance stored in the DB — see §6.1.

**bookworms match rule:** normalize (lowercase, no accents/punctuation); accept only high title similarity **and** ≥1 matching author; otherwise list candidates to pick or skip. Never auto-link on a weak match.

### 6.1 Cover — one component, one size, source stored in the DB

- **Every cover has the same size and shape: `aspect-book` = 340/510 (2:3), `rounded-lg`**, whatever its source and wherever it appears (grids, repisa rows, lists, drawer, review sheet, author/series/tag pages, cover picker). Only the container width changes (fluid in grids; a fixed width/height on repisa rows). Every source is forced into 2:3 with cover-fit — never letterboxed, never a different ratio.
- **`<BookCover book fluid|width glowing />`** (port of bookworms `BookCover`/`BookCoverTunnel`, **without the Firebase vendor**; `VITE_COVER_VENDOR` is dropped) switches on `books.cover_source`:

| `cover_source` | `cover_ref` | rendering |
| --- | --- | --- |
| `bookworms` | bookworms `cover_id` | **sprite sheet**: `${VITE_BUCKET_URL}/bucket/${floor(cover_id/12)}.webp` is a 4×3 sheet of 12 covers; CSS `background-size: 400% 300%`, `background-position: -{x·100}% -{y·100}%`, `x = cover_id % 4`, `y = floor(cover_id/4) % 3`; image-exists check + skeleton exactly like the original |
| `openlibrary` | `id:{cover_i}` or `isbn:{isbn13}` | `https://covers.openlibrary.org/b/{id\|isbn}/{ref}-L.jpg?default=false` as `<img class="object-cover">` in the 2:3 box; 404/1×1 (`checkPixel`) ⇒ placeholder |
| `upload` | — (`cover_r2_key`) | my own photo via the proxy (`photoUrl`) inside the 2:3 mask with `cover_crop`; same math and crop dialog as evidence photos, aspect locked to 2:3 |
| `none` / load failure | — | gradient placeholder: bookworms' 10 gradients picked by `hash(book.id)`, title in Merriweather bottom-left (as `BookCoverTunnel`) |

- **Provenance in the DB:** `cover_source` + `cover_ref` (plus `bookworms_libid`/`openlibrary_key`) record exactly where the cover comes from. Nothing is copied except an uploaded cover (`cover_r2_key` = `books/{workspace_id}/covers/{id}.jpg`, a separate namespace from evidence photos; `optimize` keeps both `book_photos.r2_key` ∪ `books.cover_r2_key`).
- **From the bookworms payload** (`GET /book/:libid`): `libid` → `bookworms_libid`, `cover_id` → `cover_ref` (a null `cover_id` ⇒ bookworms has no cover for it, don't offer that candidate).
- **Choosing:** default priority at save `upload` > `bookworms` > `openlibrary` > `none`; the cover picker (review sheet and book detail) shows every available candidate at the same 2:3 size and the choice is explicit and persisted. Changing the cover recomputes `spine_color` (§8.4). A custom cover goes through the same capture pipeline (EXIF bake → resize → JPEG → presign) with the crop editor locked to 2:3.
- **Overlay slots** (bottom-left, like bookworms' favorite heart): lent / reading / digital badges.

## 7. bookworms digital suggestion

- If `bookworms_libid` is set, show **"Disponible en digital"** with **Descargar ePub** and **Enviar a Kindle**, via bookworms' flow: `request` → wait ~5 s → `validate` → `download`; `sendto-kindle`. Keep its terminal "No disponible" state and honor its `settings` repository-online flag.
- Filter **"Con versión digital"** and a bulk action "buscar versión digital" over books without `bookworms_libid`.
- Shown only when `VITE_BOOKWORMS_API_KEY` is configured. Later (not v1): embedded reader (`react-reader`).

## 8. The home: the bookshelf (route `/`)

Replicates FILapp's main view (see its `CLAUDE.md`), adapted to books.

### 8.1 Layout

- **Search box fixed on top** (sticky, clear button, `q` in the URL via nuqs).
- **Tabs `Libros / Autores / Stands / +`** — FILapp's `SegmentedTabs` (sliding indicator, draggable, `--pos` written straight to the DOM) with swipe between the three primary tabs (`SwipeViews`). The fourth segment, **`+`**, opens a small menu (`DropdownMenu`, a bottom `Drawer` on mobile) with **Series** and **Tags**; picking one activates that view and the `+` segment **takes its label/icon** (e.g. "Series") until another tab is chosen, so the control never grows. `view` ∈ `books|authors|stands|series|tags` in the URL via nuqs.
- **Display mode toggle** `Portada / Lista / Espina` (§8.3), stored in local `settings` (`libraryDisplay`), applies to every tab and to the stand views.
- **Tag filter**: chip row/drawer grouped by *Género / Tipo / Otros*, multi-select (AND), `tags` in the URL. Extra filters in the same drawer: status, reading status, repisa/librero, "con versión digital", "sin ubicar".
- **`IndexRail`** on the right of the Libros, Autores, Series and Tags tabs (not Stands — few items) (FILapp's component verbatim: touch/drag, fisheye, bubble, haptic tick, `glideToElement` 180 ms tween to the first group with that letter or the next available one; headers carry `data-group-letter`).
- Tapping a book opens a **drawer** (`src/ui/drawer.jsx`, FILapp's custom Base UI drawer) with the detail; open book in the URL (`book`).

### 8.2 Grouping & index rules

- **Libros:** sort/group by title **ignoring leading articles** (es: el/la/los/las/un/una; en: the/a/an), accent- and case-insensitive; rail = A–Z, then `#` (starts with a digit/symbol) last; empty letters dimmed (still touchable), as in FILapp.
- **Autores:** a book appears **under each of its authors** (FILapp's events-per-author behavior); group letter = the author's **surname** (last word; "Apellido, Nombre" supported) because shelves are filed that way; within an author, books ordered by series then index then title.
- **Series (under `+`):** grouped by `series_name` (letter of the series name, articles ignored); within a series ordered by `series_index`; books without a series go to a final **"Sin serie"** group (rail `#`).
- **Tags (under `+`):** one group per tag, alphabetical by tag name (articles/accents ignored) with a small badge for its `kind` (Género / Tipo / Otros); a book appears under **each of its tags**; books with no tags go to a final **"Sin etiquetas"** group (rail `#`). The *Género / Tipo / Otros* grouping is only used by the filter chips and the tag picker, not by this tab.
- **Stands:** not letter-grouped — the stand sections with horizontally scrolling repisas described in §9.1; no rail.
- Group letter helpers: `getLetter` / `getLetterRank` (port from FILapp's `helpers/events.js`), `ALPHABET_INDEX`.

### 8.3 Display modes (all virtualized, all respect groups + rail)

- **Portada:** **3-column grid** of `BookCover`s (`grid-cols-3`, widening to 4 / 6 / 8 columns at `sm:` / `lg:` / `xl:`), all the same 2:3 size, vertical page scroll with a full-width letter header per group; caption = title (Noto 12px medium, truncated, tooltip) + authors (11px muted) as bookworms' `BookCard`, small badges (digital, lent, reading status). Missing cover ⇒ generated placeholder using `spine_color` + title.
- **Lista:** compact rows — small cover, title (+ subtitle), authors, series #n, tags, librero · repisa.
- **Espina:** only the **spine** of each book, standing on a shelf board: vertical strip with **title and author written along the spine** (rotated text), **background = `spine_color`**, text color picked by contrast, width derived from `pages` (clamped, e.g. 14–56 px; fallback width when unknown), height uniform per row with a tiny deterministic variation from `hash(id)` for realism. Rows of spines wrap like shelves; each row sits on a board (CSS shadow/line). An alternative display mode (switchable, persisted per device); **default is Portada**. Tapping a spine opens the book drawer; a raised "pull out" animation (`motion`) is the one signature flourish.

### 8.4 Spine color from the cover

Computed **client-side** when a cover is chosen/changed and cached in `books.spine_color`: draw the cover (for a bookworms sprite, only that cover's tile of the sheet) onto a ~32 px canvas, bucket the pixels, drop near-white/near-black/low-saturation buckets, take the most populous remaining bucket (fallback: overall average). Text color from WCAG contrast (`color` lib). Needs a CORS-readable image (`crossOrigin='anonymous'`): Open Library covers are served with permissive CORS; bookworms' bucket server must allow the app origin in its `ALLOWED_ORIGINS`. **If the canvas is tainted or no cover exists**, fall back to a deterministic color derived from a hash of the title (never fail). A **"Recalcular colores"** settings action backfills/refreshes books lacking `spine_color`.

### 8.5 Fuzzy search

`fuse.js` (as FILapp's `helpers/fuzzy-search.js`), **accent- and case-insensitive**, over title, subtitle, authors, series, tags, subjects, publisher, ISBN; weighted (title > authors > series > tags > rest); ISBN/digits query short-circuits to an exact match. Typo-tolerant ("jarry poder" finds Harry Potter at the level Fuse allows — for semantic fuzziness across the 150k bookworms catalog the add flow already uses bookworms' vector search). Matches are **highlighted** in cards (port `helpers/highlight.js` + component). The index is built **client-side from the workspace's full book list**, loaded once via TanStack Query (paginate with `.range()` — Supabase returns at most 1000 rows per request) and rebuilt when the cache changes. Search applies on top of the active tab grouping and tag filters.

### 8.6 Per-tab layouts (visual language from bookworms)

- **Libros:** the 3-column cover grid (§8.3) grouped by letter; tap → book drawer.
- **Autores:** grid of **`AuthorCard`s** (`grid-cols-2 sm:grid-cols-3 lg:grid-cols-4`): `rounded-2xl bg-muted/25` card, **`AuthorAvatar` `size-20`** (ring `brand/30` + scale on hover), name in Merriweather 15px (2 lines max), pill "N libros". **Avatar resolution:** `author_cache` → Open Library `search/authors.json?q={name}` → `https://covers.openlibrary.org/a/olid/{key}-L.jpg` (a 1×1 result ⇒ none, `checkPixel`) → placeholder `https://endpoints.hckr.mx/facet/random?username={keyCase(name)}` → acronym on `bg-brand/15`. Resolved lazily only for cards entering the viewport, concurrency-limited (~4), results persisted in `author_cache`. Tap → `/author/$key`.
- **Series (`+`):** **`SerieRow` list** (`grid-cols-1 sm:grid-cols-2 gap-x-6`): Merriweather `01`-style index in `brand/30`, series name (Merriweather 15px), "N libros", sliding `→`. Tap → `/serie/$key`.
- **Tags (`+`):** **`SerieCard`-style cards** (`grid-cols-2 sm:grid-cols-3`): the growing brand bar tinted with the tag color, tag icon, name in Merriweather, count in 11px uppercase. Tap → `/tag/$id`.
- **Detail pages** (`/author/$key`, `/serie/$key`, `/tag/$id`): header (big avatar / series title with the brand bar / tag chip), count, then the 3-column cover grid (series ordered by `series_index`; authors by series then title); URLs use `keyCase` like bookworms (`/author/gabriel-garcia-marquez`).
- Empty and loading states follow the bookworms patterns (dashed-border "Sin resultados" block, content-shaped skeletons).

## 9. Stands (libreros) — detail view and visual editor

### 9.1 Section

- **Stands tab** (`/?view=stands`): a **vertical stack of stand sections**. Each has a header (name, color/icon, repisa/book counts, ⋯ menu: open detail, edit layout, rename, delete with confirm — books return to "sin ubicar") and below it its **repisas top → bottom**; each repisa is a **horizontally scrolling row** of books (covers by default — same 2:3 size, fixed row height, scroll-snap, in `shelf_order`) resting on a board. **Vertical scroll moves between repisas, horizontal scroll moves along the books**; rows use `overflow-x-auto` with `touch-action: pan-x pan-y` and the page owns vertical scroll so the two axes never fight. A final **"Sin ubicar"** section lists books without a repisa as one more row. A **+** creates a stand. No index rail. With an active search, matches are highlighted, the rest dimmed, and each row scrolls to its first match.
- `/stand/$id`: the librero rendered **in detail** as a bookcase: a frame with its repisas top → bottom, the same layout as one stand section of the Stands tab (each repisa a horizontally scrolling row, books left → right in `shelf_order`, default **Portada**, Espina available) plus the edit mode. Tap a repisa label to rename; tap a book for the drawer. Search box + tag filter here too: matching books are highlighted and the rest dimmed, scrolling the repisa to the first match.

### 9.2 Visual editor (desktop and mobile) — `/stand/$id?edit=1`

A mode of the same page (no separate screen): 

- **Drag and drop** with `@dnd-kit` (`core` + `sortable`): drag a book **within a repisa** (reorder) or **across repisas** (same stand), or from the **"Sin ubicar" tray** (searchable, filterable, collapsible bottom sheet on mobile / side panel on desktop) into a repisa; dropping outside any repisa back onto the tray unplaces it. The drop writes `(shelf_id, shelf_order)` with one UPDATE (midpoint rule, §5), optimistic via TanStack Query with rollback on error.
- **Sensors:** mouse/pointer with a small distance threshold on desktop; **touch with a long-press (~250 ms) to pick up** so normal scrolling still works; keyboard sensor for accessibility. Edge **auto-scroll** while dragging (a repisa scrolls horizontally when it overflows — books keep real width, never shrink); the page scrolls vertically between repisas.
- **Mobile fallback (always available):** tap a book to select (multi-select supported), then tap a destination ("mover aquí" gap markers appear between books and at repisa ends). Same underlying bulk move (`UPDATE … WHERE id IN (…)` assigning consecutive midpoints), also used by desktop multi-select.
- **Repisa management in the editor:** add, rename, reorder (drag handle), delete (books → tray). Drag overlay shows the spine/cover being moved; a drop indicator marks the insertion gap; light haptic tick on mobile.
- **Cross-stand moves:** select books and use the **LocationPicker-style chooser** (librero → repisa) to move them to another librero (the same picker is used by the review sheet and the book detail's "Ubicación" field). Reuses stuffbox's event-bus selection↔picker pattern, with a two-level list instead of a tree.
- No auto-sort or capacity limit in v1; "Ordenar repisa por título/autor/serie" is a post-v1 one-click action that rewrites `shelf_order` for that repisa.

## 10. Other feature areas

- **Book detail** (drawer on the home, full page at `/book/$id` for edit): edit/delete, cover picker, librero/repisa chooser, **evidence photos gallery** (ported pipeline: EXIF bake → resize ≤ 2000 px → JPEG → presign → direct R2 PUT; `<input type="file" accept="image/*" capture>`; square-masked with saved crop, adjusted later via react-easy-crop), tags, loans, reading status/rating/dates, digital block.
- **Tags manager** in settings: create/edit/delete, color/icon, `kind`; usage counts.
- **Reading log, wishlist** (scan in a bookstore, promote to `owned`), **collaborators** (invite links), **settings** (display default, spine recalculation, optimize storage), **admin** (bins pattern) — as in stuffbox.
- **Post-v1:** CSV export/import (Goodreads-compatible), "ordenar repisa", embedded ePub reader.

## 11. Routes (TanStack Router, code-based, `src/router.jsx`)

```
/login  /register  /invite/$token          # auth, no shell
/                         # HOME: the bookshelf (search, tabs Libros/Autores/Stands/+[Series,Tags], index rail, display modes, tag filters)
                          #   ?view=books|authors|stands|series|tags  (Stands tab = stand sections with horizontally scrolling repisas + "Sin ubicar")
/stand/$id                # librero detail; ?edit=1 = visual editor
/author/$key  /serie/$key  /tag/$id   # collection pages (header + 3-col cover grid)
/book/new                 # scan / ISBN / manual → review sheet
/book/$id                 # full detail + edit
/scan                     # full-screen batch scanner
/wishlist
/settings                 # profile, appearance, display, tags manager, spine colors, optimize storage
/admin/workspaces  /admin/users
/b/$id                    # deep link → book
api/uploads/presign.js    # Vercel function
api/uploads/optimize.js   # Vercel function
vercel.json               # SPA rewrite (excluding /api)
```

URL state (nuqs): `q`, `view` (tab), `tags`, `book` (open drawer), `edit`, filter keys.

## 12. Env vars

See `.env.example`. Client: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_NTFY_TOPIC`, `VITE_R2_PUBLIC_URL`, `VITE_PHOTO_PROXY_URL`, `VITE_BOOKS_MAX_IMAGE_DIMENSION`, `VITE_APP_URL`, `VITE_BOOKWORMS_API_URL`, `VITE_BOOKWORMS_API_KEY`, `VITE_BUCKET_URL` (bookworms cover sprites), `VITE_OPENLIBRARY_URL`. Server-only (`/api`): `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_ENDPOINT`, `R2_KEY_PREFIX=books`, optional `OPENROUTER_*`. Anything `VITE_*` is public in the bundle.

## 13. Schema workflow

`/migrate` skill (copy from `../stuffbox/.agents/skills/migrate`, schema `books`): `db.sql` canonical + `migrations/NNN_slug.sql` idempotent, updated together. Initial `db.sql` = stuffbox's with schema renamed, location/move tables removed, §5 tables added (indexes on `books(workspace_id)`, `books(shelf_id, shelf_order)`, `books(isbn13)`, `shelves(stand_id, sort_order)`), `books` added to exposed schemas + grants.

## 14. Dependencies

From stuffbox/filapp: `@base-ui/react`, `@tanstack/react-query`, `@tanstack/react-router`, `@tanstack/react-virtual`, `nuqs`, `fuse.js`, `motion`, `color`, `nanoid`, `vaul`, `sonner`, `react-easy-crop`, `@zxing/browser`, `@zxing/library`, `@supabase/supabase-js`, `@phosphor-icons/react`, `tailwindcss` v4 + `@tailwindcss/vite`, `shadcn`; fonts `@fontsource/merriweather`, `@fontsource-variable/noto-sans`, `@fontsource/radley` (no `lodash`: `keyCase`/`toAcronym` are re-implemented natively with `String.normalize('NFD')`). New for books: `@dnd-kit/core` + `@dnd-kit/sortable` (+ `@dnd-kit/utilities`), `vite-plugin-pwa`, `@vitejs/plugin-basic-ssl` (dev only). No maps, no PDF/QR in v1.

## 15. Build order (one feature per step, owner tests between)

1. **Scaffold:** Vite app, providers, router, auth, workspace provisioning, shell (bottom nav + sidebar), **theme + fonts from bookworms**, `db.sql`.
2. **Books CRUD** (manual entry) + **tags** (+ manager).
3. **Home:** `BookCover` (gradient/bookworms/openlibrary sources), search (fuzzy + highlight), Libros (3-col grid) / Autores (avatar cards) / +(Series, Tags) tabs (Stands tab arrives in step 6), IndexRail, Portada/Lista/Espina modes, tag filters, book drawer, `/author` `/serie` `/tag` pages.
4. **ISBN scanner + Open Library + review sheet + cover picker (`cover_source`/`cover_ref`) + `spine_color`.**
5. **Evidence photos + custom cover upload** (R2 presign `/api` function, proxy URLs, crop editor; cover locked to 2:3).
6. **Stands + repisas** (CRUD, the Stands tab, `/stand/$id` detail view, location chooser).
7. **Visual editor** (dnd-kit, tray, mobile tap-to-move, bulk move, repisa management).
8. **bookworms match + digital badge/download/Kindle.**
9. **Loans, reading log, wishlist.**
10. **PWA**, admin, settings polish, optimize storage, export/import.

## 16. Open items

- **Naming:** UI says "Libreros" / "Repisas" (code `stands` / `shelves`). Confirm or change.
- **Libros grid columns:** 3 on mobile as specified; wider screens grow to 4/6/8 columns — confirm or keep 3 everywhere.
- **Default display:** Portada (3-col grid on Libros, covers on repisas); Espina is switchable and persisted per device.
- **Spine color CORS:** depends on cover hosts allowing canvas reads; bookworms' bucket must whitelist the app origin; the hash fallback guarantees no failures.
- **Spine width** is derived from `pages` (no column); a manual per-book override can be added if the derived widths look off.
- **Author index letter** uses the surname heuristic (last word, or "Apellido, Nombre"); edge cases (particles like "de la", single names) may need a manual sort-key later.
- **`/api` in development:** plain `vite` doesn't serve `/api`; use `vercel dev` for uploads, or a tiny dev-only Vite plugin.
- **bookworms covers need CORS** only for `spine_color` (canvas reads); rendering the sprite as a CSS background works without it.
- Title search for books without ISBN: Open Library `search.json` + bookworms search; no Google Books planned.
- Shared Supabase *project* is decided; revisit only if free-tier limits bite.
