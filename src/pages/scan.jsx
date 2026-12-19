import { Breadcrumbs } from '@/components/layout/breadcrumbs';
import { useRef, useState } from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowRightIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Spinner } from '@/ui/spinner';
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/ui/drawer';
import { BarcodeScanner } from '@/components/scan/barcode-scanner';
import { ScanNotFound, ScanResult } from '@/components/scan/scan-result';
import { BookFormSheet } from '@/components/books/book-form-sheet';
import { updateBookMutation } from '@/queries/books';
import { resolveIsbn } from '@/services/resolve-isbn';
import { lookupIsbn } from '@/services/openlibrary';
import { useLibraryData } from '@/providers/library-provider';
import { usePageTitle } from '@/hooks/use-page-title';
import { formatIsbn, parseIsbn } from '@/helpers/isbn';
import { findLibraryMatches, mergeScanned } from '@/helpers/book-match';
import { IsbnInput } from '@/components/books/isbn-input';

// Scan -> the page shows the book's ficha right away: my copy if I have it, similar books of mine (merge), or the Open
// Library record (save). Picking one opens the edit form prefilled; saving ends or goes back to the scanner.
export const ScanPage = () => {
    const search = useSearch({ strict: false });
    const wishlist = search.status === 'wishlist';
    usePageTitle(wishlist ? 'Escanear deseo' : 'Escanear');
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { workspaceId, books } = useLibraryData();
    const [manual, setManual] = useState('');
    const [isResolving, setIsResolving] = useState(false);
    const [result, setResult] = useState(null);
    const [draft, setDraft] = useState(null);
    const $full = useRef(null);
    const update = useMutation(updateBookMutation());

    const reset = () => {
        setResult(null);
        setDraft(null);
        $full.current = null;
    };

    // Any reading triggers the search (own codes, internal labels, ISBNs). A code is looked up in my library first (id,
    // ISBN-13/10); a valid ISBN is also looked up in Open Library. Nothing found -> the drawer shows a 404 with a clear way out.
    const handleCode = async raw => {
        const code = String(raw ?? '').trim();
        if (!code || isResolving || result || draft) return;
        const isbn = parseIsbn(code);
        const plain = code.toLowerCase();
        setIsResolving(true);
        try {
            // Quick look (Open Library only) for the ficha; the full pipeline (cache + Open Library) runs behind it.
            const meta = isbn ? await lookupIsbn(isbn.isbn13).catch(() => null) : null;
            const found = isbn ? findLibraryMatches(books, { isbn13: isbn.isbn13, meta }) : { exact: [], similar: [] };
            const byCode = books.filter(book => book.id.toLowerCase() === plain || (isbn && book.isbn10 && book.isbn10 === isbn.isbn10));
            const exact = [...new Set([...found.exact, ...byCode])];
            if (exact.length === 0 && !meta && found.similar.length === 0) {
                $full.current = null;
                setResult({ code, isbn13: isbn?.isbn13 ?? null, meta: null, exact: [], similar: [], notFound: true });
                return;
            }
            $full.current = isbn ? resolveIsbn({ workspaceId, isbn13: isbn.isbn13 }).catch(() => null) : null;
            setResult({ code, isbn13: isbn?.isbn13 ?? null, meta, exact, similar: found.similar });
        } finally {
            setIsResolving(false);
        }
    };

    // Cover options from what the quick lookup already knows (Open Library), so the form never waits for them.
    const coverCandidates = (meta, isbn13) => (isbn13 ? [{ source: 'openlibrary', ref: meta?.cover_id ? `id/${meta.cover_id}` : `isbn/${isbn13}` }] : []);

    // Opens the form: `book` = an existing one to edit (merged with what the scan found), none = a new entry.
    // It only waits when it truly has nothing to show yet (the quick lookup failed, so the full one is the retry); the
    // spinner covers exactly that wait. Otherwise it opens at once and the full lookup completes covers/tags later.
    const openForm = async (book, overrides = {}) => {
        setIsResolving(true);
        try {
            const key = `${result.code}:${book?.id ?? 'new'}:${Date.now()}`;
            let full = null;
            const pending = $full.current;
            if (pending) {
                // Never awaited unless needed; when it lands it is merged into the open form.
                pending.then(found => {
                    if (!found) return;
                    full = found;
                    setDraft(current => (current?.key === key ? { ...current, candidates: found.candidates ?? current.candidates, suggestedTags: found.meta?.subjects ?? current.suggestedTags } : current));
                });
            }
            let meta = result.meta;
            if (!meta && pending) {
                full = await pending;
                meta = full?.meta ?? null;
            }
            const base = book
                ? { ...mergeScanned(book, meta, result.isbn13), ...overrides }
                : {
                      title: meta?.title ?? '',
                      subtitle: meta?.subtitle,
                      authors: meta?.authors ?? [],
                      publisher: meta?.publisher,
                      published_year: meta?.published_year,
                      pages: meta?.pages,
                      language: meta?.language,
                      description: meta?.description,
                      series_name: meta?.series_name,
                      openlibrary_key: meta?.openlibrary_key,
                      isbn13: result.isbn13,
                      status: overrides.status ?? (wishlist ? 'wishlist' : 'owned'),
                      shelf_id: null,
                  };
            setDraft({
                key,
                initial: base,
                initialTagIds: (book?.book_tags ?? []).map(row => row.tag_id),
                candidates: full?.candidates ?? coverCandidates(meta, result.isbn13),
                suggestedTags: full?.meta?.subjects ?? meta?.subjects ?? [],
            });
        } finally {
            setIsResolving(false);
        }
    };

    const handleAddCopy = async existing => {
        await update.mutateAsync({ id: existing.id, patch: { quantity: existing.quantity + 1 } });
        await queryClient.invalidateQueries({ queryKey: ['books', workspaceId] });
        toast.success(`Ahora tienes ${existing.quantity + 1} copias de “${existing.title}”`);
        reset();
    };

    const handleSaved = ({ id, action }) => {
        reset();
        if (action !== 'scan') navigate({ to: '/book/$id', params: { id } });
    };

    return (
        <div data-block='ScanPage' className='mx-auto flex flex-1 max-w-xl flex-col gap-3 px-4 py-3 md:min-h-0 md:gap-4 md:py-4'>
            <Breadcrumbs trail={[{ label: 'Escanear' }]} className='max-md:hidden' />
            <h1 className='font-merriweather text-2xl max-md:hidden'>{wishlist ? 'Escanear deseo' : 'Escanear libro'}</h1>

            {/* Any reading from the camera searches on its own; the field below is the manual way in. */}
            <BarcodeScanner fill anyCode onDetect={handleCode} />

            {isResolving && (
                <p className='flex items-center justify-center gap-2 text-sm text-muted-foreground'>
                    <Spinner /> {result ? 'Preparando el formulario…' : 'Buscando datos del libro…'}
                </p>
            )}

            <form
                onSubmit={event => {
                    event.preventDefault();
                    handleCode(manual);
                    setManual('');
                }}
                className='flex gap-2'
            >
                <IsbnInput placeholder='O escribe el ISBN' value={manual} onChange={setManual} />
                <Button type='submit' size='icon' aria-label='Buscar ISBN' disabled={!manual.trim() || isResolving}>
                    <ArrowRightIcon />
                </Button>
            </form>

            {/* Dismissing the drawer goes straight back to the scanner. While the form is open it steps aside, and comes back if the form is dismissed. */}
            <Drawer open={Boolean(result) && !draft} onOpenChange={open => !open && reset()}>
                <DrawerContent>
                    <DrawerHeader>
                        <DrawerTitle className='font-merriweather'>{result?.notFound ? 'Sin resultados' : wishlist ? 'Deseo escaneado' : 'Libro escaneado'}</DrawerTitle>
                        <DrawerDescription className='tabular-nums'>{result?.isbn13 ? `ISBN ${formatIsbn(result.isbn13)}` : `Código ${result?.code ?? ''}`}</DrawerDescription>
                    </DrawerHeader>
                    <div className='max-h-[65dvh] overflow-y-auto px-4 pb-6'>
                        {result?.notFound && <ScanNotFound result={result} wishlist={wishlist} busy={isResolving} onCreate={status => openForm(null, { status })} onClose={reset} />}
                        {result && !result.notFound && <ScanResult result={result} wishlist={wishlist} busy={isResolving || update.isPending} onEdit={openForm} onAddCopy={handleAddCopy} onSaveNew={status => openForm(null, { status })} />}
                    </div>
                </DrawerContent>
            </Drawer>

            {draft && (
                <BookFormSheet
                    key={draft.key}
                    open
                    scanMode
                    onOpenChange={open => !open && setDraft(null)}
                    initial={draft.initial}
                    initialTagIds={draft.initialTagIds}
                    candidates={draft.candidates}
                    suggestedTags={draft.suggestedTags}
                    onSaved={handleSaved}
                />
            )}
        </div>
    );
};
