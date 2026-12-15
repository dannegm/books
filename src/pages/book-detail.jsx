import { useState } from 'react';
import { Link, useNavigate, useParams } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CopyIcon, DotsThreeVerticalIcon, MapPinIcon, MinusIcon, PencilSimpleIcon, PlusIcon, StarIcon, TrashIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Skeleton } from '@/ui/skeleton';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/ui/dropdown-menu';
import { BookCover } from '@/components/books/book-cover';
import { BookFormSheet } from '@/components/books/book-form-sheet';
import { LocationPicker } from '@/components/books/location-picker';
import { LoanSection } from '@/components/books/loan-section';
import { READING_STATUS } from '@/components/books/book-item';
import { shelfLabel } from '@/components/stands/stand-sections';
import { DigitalSection } from '@/components/digital/digital-section';
import { BookwormsLinker } from '@/components/digital/bookworms-linker';
import { PhotoGallery } from '@/components/photos/photo-gallery';
import { PageHeader } from '@/components/layout/page-header';
import { bookContentsQuery, deleteBookMutation, saveBookMutation, updateBookMutation } from '@/queries/books';
import { setReadingMutation } from '@/queries/reading';
import { useLibraryData } from '@/providers/library-provider';
import { useAuth } from '@/providers/auth-provider';
import { useConfirm } from '@/hooks/use-confirm';
import { usePageTitle } from '@/hooks/use-page-title';
import { endOrder } from '@/helpers/library';
import { keyCase } from '@/helpers/strings';
import { PHOTO_SIZE } from '@/helpers/photos';
import { cn } from '@/helpers/utils';

const STATUS_LABEL = { owned: 'En mi biblioteca', wishlist: 'Lista de deseos', lent: 'Prestado', sold: 'Vendido', lost: 'Perdido' };

const Section = ({ title, children }) => (
    <section className='flex flex-col gap-2'>
        <h2 className='font-merriweather text-sm text-brand'>{title}</h2>
        {children}
    </section>
);

const RatingRow = ({ label, value, onChange }) => (
    <div className='flex items-center justify-between gap-3'>
        <span className='text-xs text-muted-foreground'>{label}</span>
        <div className='flex items-center'>
            {[1, 2, 3, 4, 5].map(star => (
                <button key={star} type='button' aria-label={`${star} estrellas`} onClick={() => onChange(value === star ? null : star)} className='text-brand [&>svg]:size-4'>
                    <StarIcon weight={(value ?? 0) >= star ? 'fill' : 'regular'} />
                </button>
            ))}
        </div>
    </div>
);

export const BookDetailPage = () => {
    const { id } = useParams({ strict: false });
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const confirm = useConfirm();
    const { user } = useAuth();
    const { workspaceId, books, booksById, shelvesById, standsById, tagsById, translatorsById, readingByBook, isLoading } = useLibraryData();
    const [editOpen, setEditOpen] = useState(false);
    const [showOriginal, setShowOriginal] = useState(false);

    const book = booksById.get(id);
    usePageTitle(book?.title);

    const { data: contents = [] } = useQuery(bookContentsQuery(id));
    const update = useMutation(updateBookMutation());
    const save = useMutation(saveBookMutation());
    const remove = useMutation(deleteBookMutation());
    const setReading = useMutation(setReadingMutation());

    const refreshBooks = () => queryClient.invalidateQueries({ queryKey: ['books', workspaceId] });
    const patch = async values => {
        await update.mutateAsync({ id, patch: values });
        await refreshBooks();
    };

    if (isLoading) {
        return (
            <div className='mx-auto flex max-w-3xl flex-col gap-4 px-4 pt-6'>
                <Skeleton className='aspect-book w-40 rounded-lg' />
                <Skeleton className='h-8 w-64' />
            </div>
        );
    }
    if (!book) {
        return (
            <div className='mx-auto max-w-3xl px-4 pt-6'>
                <PageHeader title='Libro no encontrado' />
                <p className='text-sm text-muted-foreground'>Este libro ya no existe en tu biblioteca.</p>
            </div>
        );
    }

    const reading = readingByBook.get(id);
    const shelf = book.shelf_id ? shelvesById.get(book.shelf_id) : null;
    const stand = shelf ? standsById.get(shelf.stand_id) : null;
    const shelfIndex = shelf ? [...shelvesById.values()].filter(item => item.stand_id === shelf.stand_id).findIndex(item => item.id === shelf.id) : 0;

    const handleReading = async (status, extra) => {
        await setReading.mutateAsync({ bookId: id, userId: user.id, status, patch: extra });
        await queryClient.invalidateQueries({ queryKey: ['reading'] });
    };

    const handleMove = async shelfId => patch({ shelf_id: shelfId, shelf_order: shelfId ? endOrder(books, shelfId) : 0 });

    const handleDelete = async () => {
        const ok = await confirm({ title: 'Eliminar libro', description: 'Se borra también su contenido, fotos y préstamos.', confirmLabel: 'Eliminar', variant: 'destructive', confirmText: book.title });
        if (!ok) return;
        await remove.mutateAsync(id);
        await refreshBooks();
        toast.success('Libro eliminado');
        navigate({ to: '/', replace: true });
    };

    // "Otra entrada": a separate row of the same title (use quantity for plain extra copies).
    const handleDuplicate = async () => {
        const { id: _id, created_at: _c, updated_at: _u, book_tags, book_contents, ...rest } = book;
        const { id: newId } = await save.mutateAsync({
            workspaceId,
            book: { ...rest, quantity: 1, shelf_order: rest.shelf_id ? endOrder(books, rest.shelf_id) : 0 },
            tagIds: (book_tags ?? []).map(row => row.tag_id),
            contents,
        });
        await refreshBooks();
        toast.success('Entrada duplicada');
        navigate({ to: '/book/$id', params: { id: newId } });
    };

    const handleLinkBookworms = async candidate => {
        const values = { bookworms_libid: String(candidate.libid), digital_available: true };
        if ((book.cover_source === 'none' || book.cover_source === 'openlibrary') && candidate.cover_id) {
            values.cover_source = 'bookworms';
            values.cover_ref = String(candidate.cover_id);
        }
        await patch(values);
        toast.success('Vinculado con bookworms');
    };

    return (
        <div data-block='BookDetailPage' className='mx-auto flex max-w-3xl flex-col gap-6 px-4 pb-10'>
            <PageHeader
                title={book.title}
                actions={
                    <>
                        <Button variant='ghost' size='icon' aria-label='Editar' onClick={() => setEditOpen(true)}>
                            <PencilSimpleIcon />
                        </Button>
                        <DropdownMenu>
                            <DropdownMenuTrigger render={<Button variant='ghost' size='icon' aria-label='Más acciones' />}>
                                <DotsThreeVerticalIcon weight='bold' />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align='end'>
                                <DropdownMenuItem onClick={handleDuplicate}>
                                    <CopyIcon /> Duplicar como otra entrada
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem variant='destructive' onClick={handleDelete}>
                                    <TrashIcon /> Eliminar
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </>
                }
            />

            <div className='flex gap-4'>
                <div className='w-36 shrink-0 sm:w-48'>
                    <BookCover book={showOriginal && book.cover_original_r2_key ? { ...book, cover_r2_key: book.cover_original_r2_key, cover_treatment: 'none' } : book} size={PHOTO_SIZE.LIGHTBOX} className='shadow-md' />
                    {book.cover_treatment === 'ai' && (
                        <p className='mt-2 text-xs text-muted-foreground'>
                            Portada redibujada con IA{book.cover_ai_reviewed ? ' (revisada)' : '; puede contener errores'}.{' '}
                            {book.cover_original_r2_key && (
                                <button type='button' className='underline' onClick={() => setShowOriginal(value => !value)}>
                                    {showOriginal ? 'Ver redibujada' : 'Ver original'}
                                </button>
                            )}
                        </p>
                    )}
                </div>
                <div className='flex min-w-0 flex-1 flex-col gap-2'>
                    <h2 className='font-merriweather text-xl leading-snug'>{book.title}</h2>
                    {book.subtitle && <p className='text-sm text-muted-foreground'>{book.subtitle}</p>}
                    <p className='text-sm'>
                        {(book.authors ?? []).map((author, index) => (
                            <span key={author}>
                                {index > 0 && ', '}
                                <Link to='/author/$key' params={{ key: keyCase(author) }} className='text-brand hover:underline'>
                                    {author}
                                </Link>
                            </span>
                        ))}
                    </p>
                    {book.series_name && (
                        <Link to='/serie/$key' params={{ key: keyCase(book.series_name) }} className='text-sm text-brand hover:underline'>
                            {book.series_name}
                            {book.series_index ? ` · #${book.series_index}` : ''}
                        </Link>
                    )}
                    <p className='text-xs text-muted-foreground'>
                        {book.publisher_id ? (
                            <Link to='/publisher/$id' params={{ id: book.publisher_id }} className='text-brand hover:underline'>
                                {book.publisher}
                            </Link>
                        ) : (
                            book.publisher
                        )}
                        {book.publisher && ' · '}
                        {[book.edition, book.edition_year ?? book.published_year, book.pages && `${book.pages} págs.`, book.language, book.format].filter(Boolean).join(' · ')}
                    </p>
                    {(book.book_translators?.length ?? 0) > 0 && (
                        <p className='text-xs text-muted-foreground'>
                            Traducción:{' '}
                            {book.book_translators.map((row, index) => (
                                <span key={row.translator_id}>
                                    {index > 0 && ', '}
                                    <Link to='/translator/$id' params={{ id: row.translator_id }} className='text-brand hover:underline'>
                                        {translatorsById.get(row.translator_id)?.name}
                                    </Link>
                                </span>
                            ))}
                            {book.original_title && ` · Título original: ${book.original_title}`}
                        </p>
                    )}
                    {book.isbn13 && <p className='font-mono text-xs text-muted-foreground'>ISBN {book.isbn13}</p>}
                    {(book.book_tags?.length ?? 0) > 0 && (
                        <div className='flex flex-wrap gap-1.5'>
                            {book.book_tags.map(row => (
                                <Link key={row.tag_id} to='/tag/$id' params={{ id: row.tag_id }} className='rounded-full bg-brand/10 px-2.5 py-1 text-xs text-brand'>
                                    {tagsById.get(row.tag_id)?.name}
                                </Link>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <Section title='Inventario'>
                <div className='flex flex-wrap items-center gap-3'>
                    <div className='flex items-center gap-1 rounded-xl bg-muted/40 p-1'>
                        <Button variant='ghost' size='icon-sm' aria-label='Una copia menos' disabled={book.quantity <= 1} onClick={() => patch({ quantity: book.quantity - 1 })}>
                            <MinusIcon />
                        </Button>
                        <span className='min-w-16 text-center text-sm'>
                            <strong className='font-merriweather'>{book.quantity}</strong> {book.quantity === 1 ? 'copia' : 'copias'}
                        </span>
                        <Button variant='ghost' size='icon-sm' aria-label='Una copia más' onClick={() => patch({ quantity: book.quantity + 1 })}>
                            <PlusIcon />
                        </Button>
                    </div>
                    <DropdownMenu>
                        <DropdownMenuTrigger render={<Button variant='outline' />}>{STATUS_LABEL[book.status]}</DropdownMenuTrigger>
                        <DropdownMenuContent align='start'>
                            <DropdownMenuRadioGroup value={book.status} onValueChange={value => patch({ status: value })}>
                                {Object.entries(STATUS_LABEL).map(([value, label]) => (
                                    <DropdownMenuRadioItem key={value} value={value}>
                                        {label}
                                    </DropdownMenuRadioItem>
                                ))}
                            </DropdownMenuRadioGroup>
                        </DropdownMenuContent>
                    </DropdownMenu>
                    {(book.condition || book.purchase_price != null) && (
                        <span className='text-xs text-muted-foreground'>{[book.condition, book.purchase_price != null && `$${book.purchase_price}`].filter(Boolean).join(' · ')}</span>
                    )}
                </div>
            </Section>

            <Section title='Mi lectura'>
                <div className='flex flex-wrap gap-1.5'>
                    {[[null, 'Sin marcar'], ...Object.entries(READING_STATUS).map(([value, info]) => [value, info.label])].map(([value, label]) => (
                        <button
                            key={label}
                            type='button'
                            onClick={() => handleReading(value)}
                            className={cn('rounded-full border px-3 py-1.5 text-xs transition-colors', {
                                'border-brand bg-brand/10 text-brand': (reading?.status ?? null) === value,
                                'border-border text-muted-foreground hover:bg-muted': (reading?.status ?? null) !== value,
                            })}
                        >
                            {label}
                        </button>
                    ))}
                </div>
                {reading && (
                    <div className='flex items-center gap-1'>
                        {[1, 2, 3, 4, 5].map(value => (
                            <button key={value} type='button' aria-label={`${value} estrellas`} onClick={() => handleReading(reading.status, { rating: reading.rating === value ? null : value })} className='text-brand [&>svg]:size-5'>
                                <StarIcon weight={(reading.rating ?? 0) >= value ? 'fill' : 'regular'} />
                            </button>
                        ))}
                        <span className='ml-2 text-xs text-muted-foreground'>
                            {[reading.started_at && `Empezado ${reading.started_at}`, reading.finished_at && `Terminado ${reading.finished_at}`].filter(Boolean).join(' · ')}
                        </span>
                    </div>
                )}
                <div className='flex flex-col gap-2 rounded-xl bg-muted/25 p-3'>
                    <RatingRow label='Calidad de la traducción' value={reading?.translation_rating} onChange={value => handleReading(reading?.status ?? 'read', { translation_rating: value })} />
                    <RatingRow label='Calidad de la edición (impresión, erratas)' value={reading?.edition_rating} onChange={value => handleReading(reading?.status ?? 'read', { edition_rating: value })} />
                    {reading && (
                        <div className='grid gap-2 sm:grid-cols-2'>
                            <Input key={`tn-${reading.updated_at}`} defaultValue={reading.translation_notes ?? ''} placeholder='Notas sobre la traducción' onBlur={event => event.target.value !== (reading.translation_notes ?? '') && handleReading(reading.status, { translation_notes: event.target.value || null })} />
                            <Input key={`en-${reading.updated_at}`} defaultValue={reading.edition_notes ?? ''} placeholder='Notas sobre la edición' onBlur={event => event.target.value !== (reading.edition_notes ?? '') && handleReading(reading.status, { edition_notes: event.target.value || null })} />
                        </div>
                    )}
                </div>
                <p className='text-xs text-muted-foreground'>Solo tú ves este estado y estas calificaciones; cada persona de la biblioteca tiene las suyas.</p>
            </Section>

            <Section title='Ubicación'>
                {stand ? (
                    <Link to='/stand/$id' params={{ id: stand.id }} className='flex items-center gap-2 text-sm text-brand hover:underline [&>svg]:size-4'>
                        <MapPinIcon /> {stand.name} · {shelfLabel(shelf, shelfIndex)}
                    </Link>
                ) : (
                    <p className='text-sm text-muted-foreground'>Sin ubicar</p>
                )}
                <LocationPicker value={book.shelf_id} onChange={handleMove} />
            </Section>

            {contents.length > 0 && (
                <Section title='Contenido'>
                    <ol className='flex flex-col'>
                        {contents.map((content, index) => (
                            <li key={content.id} className='flex items-baseline gap-3 border-b border-border/60 py-2 text-sm'>
                                <span className='w-6 shrink-0 text-right font-merriweather text-brand/40'>{index + 1}</span>
                                <span className='min-w-0 flex-1'>
                                    {content.title}
                                    {content.author && <span className='text-muted-foreground'> — {content.author}</span>}
                                </span>
                                {content.page_start && <span className='text-xs text-muted-foreground'>p. {content.page_start}</span>}
                            </li>
                        ))}
                    </ol>
                </Section>
            )}

            {book.description && (
                <Section title='Descripción'>
                    <p className='text-sm leading-relaxed whitespace-pre-line text-foreground/80'>{book.description}</p>
                </Section>
            )}
            {book.notes && (
                <Section title='Notas'>
                    <p className='rounded-2xl bg-muted/25 p-3 text-sm whitespace-pre-line'>{book.notes}</p>
                </Section>
            )}

            <Section title='Préstamo'>
                <LoanSection book={book} workspaceId={workspaceId} />
            </Section>

            <Section title='Fotos del ejemplar'>
                <PhotoGallery workspaceId={workspaceId} bookId={id} />
            </Section>

            {book.bookworms_libid ? <DigitalSection book={book} /> : <BookwormsLinker book={book} onLink={handleLinkBookworms} />}

            <BookFormSheet open={editOpen} onOpenChange={setEditOpen} initial={book} initialTagIds={(book.book_tags ?? []).map(row => row.tag_id)} />
        </div>
    );
};
