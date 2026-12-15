import { Breadcrumbs } from '@/components/layout/breadcrumbs';
import { useState } from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowRightIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Switch } from '@/ui/switch';
import { Spinner } from '@/ui/spinner';
import { ResponsiveDialog, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogHeader, ResponsiveDialogTitle } from '@/ui/responsive-dialog';
import { BarcodeScanner } from '@/components/scan/barcode-scanner';
import { BookFormSheet } from '@/components/books/book-form-sheet';
import { LocationPicker } from '@/components/books/location-picker';
import { updateBookMutation } from '@/queries/books';
import { resolveIsbn } from '@/services/resolve-isbn';
import { useLibraryData } from '@/providers/library-provider';
import { useSettings } from '@/hooks/use-settings';
import { usePageTitle } from '@/hooks/use-page-title';
import { cleanIsbn, parseIsbn } from '@/helpers/isbn';
import { IsbnInput } from '@/components/books/isbn-input';

export const ScanPage = () => {
    const search = useSearch({ strict: false });
    const wishlist = search.status === 'wishlist';
    usePageTitle(wishlist ? 'Escanear deseo' : 'Escanear');
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { workspaceId, books } = useLibraryData();
    const [shelfId, setShelfId] = useSettings('scanShelfId', null);
    const [batch, setBatch] = useSettings('scanBatch', true);
    const [manual, setManual] = useState('');
    const [isResolving, setIsResolving] = useState(false);
    const [draft, setDraft] = useState(null);
    const [duplicate, setDuplicate] = useState(null);
    const update = useMutation(updateBookMutation());

    const startDraft = async isbn => {
        setIsResolving(true);
        try {
            const { meta, bookworms, candidates } = await resolveIsbn({ workspaceId, isbn13: isbn.isbn13 });
            if (!meta) toast.info('No encontramos metadatos; completa los datos a mano.');
            setDraft({
                key: `${isbn.isbn13}:${Date.now()}`,
                initial: {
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
                    isbn13: isbn.isbn13,
                    status: wishlist ? 'wishlist' : 'owned',
                    shelf_id: wishlist ? null : shelfId,
                },
                candidates,
                suggestedTags: meta?.subjects ?? [],
                bookworms: bookworms.match,
            });
        } finally {
            setIsResolving(false);
        }
    };

    const handleCode = async raw => {
        if (isResolving || draft || duplicate) return;
        const isbn = parseIsbn(raw);
        if (!isbn) return toast.error('Ese código no es un ISBN válido');
        const existing = books.filter(book => book.isbn13 === isbn.isbn13);
        if (existing.length > 0) return setDuplicate({ isbn, existing: existing[0] });
        await startDraft(isbn);
    };

    const handleAddCopy = async () => {
        const { existing } = duplicate;
        await update.mutateAsync({ id: existing.id, patch: { quantity: existing.quantity + 1 } });
        await queryClient.invalidateQueries({ queryKey: ['books', workspaceId] });
        toast.success(`Ahora tienes ${existing.quantity + 1} copias de “${existing.title}”`);
        setDuplicate(null);
    };

    const handleSaved = ({ id, shelf_id: savedShelf }) => {
        if (savedShelf && !wishlist) setShelfId(savedShelf);
        setDraft(null);
        if (!batch) navigate({ to: '/book/$id', params: { id } });
    };

    return (
        <div data-block='ScanPage' className='mx-auto flex max-w-xl flex-col gap-4 px-4 py-4'>
            <Breadcrumbs trail={[{ label: 'Escanear' }]} />
            <h1 className='font-merriweather text-2xl'>{wishlist ? 'Escanear deseo' : 'Escanear libro'}</h1>

            {/* The reader only fills the ISBN field; the search runs when you submit it (arrow / Enter). */}
            <BarcodeScanner onDetect={code => setManual(cleanIsbn(code))} paused={Boolean(draft || duplicate)} />
            {isResolving && (
                <p className='flex items-center justify-center gap-2 text-sm text-muted-foreground'>
                    <Spinner /> Buscando datos del libro…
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
                <Button type='submit' size='icon' aria-label='Buscar ISBN' disabled={!manual.trim()}>
                    <ArrowRightIcon />
                </Button>
            </form>

            {!wishlist && (
                <div className='flex flex-col gap-3 rounded-2xl bg-muted/25 p-3'>
                    <div>
                        <p className='mb-1.5 text-xs font-medium text-muted-foreground'>Guardar en (se recuerda para el siguiente)</p>
                        <LocationPicker value={shelfId} onChange={setShelfId} />
                    </div>
                    <label className='flex items-center justify-between gap-3 text-sm'>
                        <span>
                            Modo lote
                            <span className='block text-xs text-muted-foreground'>Sigue escaneando tras guardar; cada libro va al final de la repisa.</span>
                        </span>
                        <Switch checked={batch} onCheckedChange={setBatch} />
                    </label>
                </div>
            )}

            {draft && (
                <BookFormSheet
                    key={draft.key}
                    open
                    onOpenChange={open => !open && setDraft(null)}
                    initial={draft.initial}
                    candidates={draft.candidates}
                    suggestedTags={draft.suggestedTags}
                    bookworms={draft.bookworms}
                    onSaved={handleSaved}
                />
            )}

            <ResponsiveDialog open={Boolean(duplicate)} onOpenChange={open => !open && setDuplicate(null)}>
                <ResponsiveDialogContent>
                    <ResponsiveDialogHeader>
                        <ResponsiveDialogTitle className='font-merriweather'>Ya lo tienes</ResponsiveDialogTitle>
                        <ResponsiveDialogDescription>“{duplicate?.existing.title}” ya está en tu biblioteca ({duplicate?.existing.quantity} {duplicate?.existing.quantity === 1 ? 'copia' : 'copias'}).</ResponsiveDialogDescription>
                    </ResponsiveDialogHeader>
                    <div className='flex flex-col gap-2 px-4 pb-4 sm:px-0'>
                        <Button onClick={handleAddCopy} disabled={update.isPending}>
                            Sumar a la cantidad
                        </Button>
                        <Button
                            variant='outline'
                            onClick={() => {
                                const { isbn } = duplicate;
                                setDuplicate(null);
                                startDraft(isbn);
                            }}
                        >
                            Nueva entrada (otra edición o ubicación)
                        </Button>
                        <Button variant='ghost' onClick={() => navigate({ to: '/book/$id', params: { id: duplicate.existing.id } })}>
                            Abrir el existente
                        </Button>
                    </div>
                </ResponsiveDialogContent>
            </ResponsiveDialog>
        </div>
    );
};
