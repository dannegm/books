import { useState } from 'react';
import { Link, useNavigate, useParams } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { BookOpenTextIcon, BuildingsIcon, CopyIcon, DotsThreeVerticalIcon, FileTextIcon, GlobeIcon, HandshakeIcon, ImagesIcon, MapPinIcon, MinusIcon, NotebookIcon, PencilSimpleIcon, PlusIcon, RulerIcon, StackIcon, StarIcon, TranslateIcon, TrashIcon, TagIcon } from '@phosphor-icons/react';
import { normalizeLanguage } from '@/helpers/languages';
import { Button } from '@/ui/button';
import { BookDetailSkeleton } from '@/components/library/loading-states';
import { homeTab } from '@/components/layout/breadcrumbs';
import { IsbnText } from '@/components/books/isbn-input';
import { TraitList } from '@/components/books/trait-chips';
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/ui/dropdown-menu';
import { ResponsiveDropdownMenu, ResponsiveDropdownMenuContent, ResponsiveDropdownMenuItem, ResponsiveDropdownMenuSeparator, ResponsiveDropdownMenuTrigger } from '@/ui/responsive-dropdown-menu';
import { BookCover } from '@/components/books/book-cover';
import { LocationPicker } from '@/components/books/location-picker';
import { EditionQualityCallout } from '@/components/books/edition-quality-callout';
import { Book3D } from '@/components/books/book-3d';
import { ContentsSection } from '@/components/books/contents-section';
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

// A flat card with a small heading; every block of the detail page sits in one.
const Section = ({ title, icon: Icon, aside, children, className }) => (
    <section data-block='DetailSection' className={cn('flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-card p-4', className)}>
        <div className='flex items-center justify-between gap-2'>
            <h2 className='flex items-center gap-2 font-merriweather text-sm font-bold [&>svg]:size-4 [&>svg]:text-brand'>
                {Icon && <Icon weight='duotone' />}
                {title}
            </h2>
            {aside}
        </div>
        {children}
    </section>
);

// One cell of the facts grid (icon, small label, value).
const Fact = ({ icon: Icon, label, children }) => (
    <div className='flex min-w-0 items-start gap-2.5'>
        <span className='mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand [&>svg]:size-4'>
            <Icon />
        </span>
        <div className='min-w-0'>
            <dt className='text-[0.6875rem] tracking-wide text-muted-foreground uppercase'>{label}</dt>
            <dd className='text-sm leading-snug wrap-break-word'>{children}</dd>
        </div>
    </div>
);

const brandLink = 'text-brand hover:underline';

// Long text clamped to a few lines with a toggle, so a description never pushes the sections below it away.
const ExpandableText = ({ text }) => {
    const [expanded, setExpanded] = useState(false);
    const isLong = text.length > 320;
    return (
        <div className='flex flex-col items-start gap-1.5'>
            <p className={cn('text-sm leading-relaxed whitespace-pre-line text-foreground/80', { 'line-clamp-5': isLong && !expanded })}>{text}</p>
            {isLong && (
                <button type='button' className='text-xs font-medium text-brand hover:underline' aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>
                    {expanded ? 'Ver menos' : 'Ver más'}
                </button>
            )}
        </div>
    );
};

export const BookDetailPage = () => {
    const { id } = useParams({ strict: false });
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const confirm = useConfirm();
    const { user } = useAuth();
    const { workspaceId, books, booksById, shelvesById, standsById, tagsById, translatorsById, readingByBook, isLoading } = useLibraryData();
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

    if (isLoading) return <BookDetailSkeleton />;
    if (!book) {
        return (
            <div className='mx-auto max-w-4xl px-4 pt-6'>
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

    const hasIsbn = book.isbn13 || book.isbn10;
    const coverBook = showOriginal && book.cover_original_r2_key ? { ...book, cover_r2_key: book.cover_original_r2_key, cover_treatment: 'none' } : book;
    const translatorNames = (book.book_translators ?? []).map(row => translatorsById.get(row.translator_id)?.name).filter(Boolean);

    const facts = [
        book.publisher && {
            key: 'publisher',
            icon: BuildingsIcon,
            label: 'Editorial',
            value: book.publisher_id ? (
                <Link to='/publisher/$id' params={{ id: book.publisher_id }} className={brandLink}>
                    {book.publisher}
                </Link>
            ) : (
                book.publisher
            ),
        },
        (book.edition || book.edition_year || book.published_year) && { key: 'edition', icon: StackIcon, label: 'Edición', value: [book.edition, book.edition_year ?? book.published_year].filter(Boolean).join(' · ') },
        book.pages && { key: 'pages', icon: FileTextIcon, label: 'Páginas', value: book.pages },
        book.language && { key: 'language', icon: GlobeIcon, label: 'Idioma', value: normalizeLanguage(book.language) },
        book.format && { key: 'format', icon: RulerIcon, label: 'Formato', value: book.format },
        translatorNames.length > 0 && {
            key: 'translators',
            icon: TranslateIcon,
            label: 'Traducción',
            value: book.book_translators.map((row, index) => (
                <span key={row.translator_id}>
                    {index > 0 && ', '}
                    <Link to='/translator/$id' params={{ id: row.translator_id }} className={brandLink}>
                        {translatorsById.get(row.translator_id)?.name}
                    </Link>
                </span>
            )),
        },
        (book.original_title || book.original_language) && {
            key: 'original',
            icon: BookOpenTextIcon,
            label: 'Original',
            value: [book.original_title, book.original_language && normalizeLanguage(book.original_language)].filter(Boolean).join(' · '),
        },
    ].filter(Boolean);

    const moreMenu = (
        <ResponsiveDropdownMenu>
            <ResponsiveDropdownMenuTrigger render={<Button variant='outline' size='icon' aria-label='Más acciones' />}>
                <DotsThreeVerticalIcon weight='bold' />
            </ResponsiveDropdownMenuTrigger>
            <ResponsiveDropdownMenuContent align='end'>
                <ResponsiveDropdownMenuItem render={<Link to='/book/$id/edit' params={{ id }} />}>
                    <PencilSimpleIcon /> Editar
                </ResponsiveDropdownMenuItem>
                <ResponsiveDropdownMenuItem onClick={handleDuplicate}>
                    <CopyIcon /> Duplicar como otra entrada
                </ResponsiveDropdownMenuItem>
                <ResponsiveDropdownMenuSeparator />
                <ResponsiveDropdownMenuItem variant='destructive' onClick={handleDelete}>
                    <TrashIcon /> Eliminar
                </ResponsiveDropdownMenuItem>
            </ResponsiveDropdownMenuContent>
        </ResponsiveDropdownMenu>
    );

    const stateChips = (
        <div data-block='BookState' className='flex flex-wrap gap-1.5'>
            <span className={cn('rounded-full border px-2.5 py-1 text-xs', { 'border-brand/30 bg-brand/10 text-brand': book.status === 'lent', 'border-border text-muted-foreground': book.status !== 'lent' })}>{STATUS_LABEL[book.status]}</span>
            {book.quantity > 1 && <span className='rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground'>{book.quantity} copias</span>}
            {stand ? (
                <Link to='/stand/$id' params={{ id: stand.id }} className='flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-xs text-brand transition-colors hover:bg-brand/5 [&>svg]:size-3'>
                    <MapPinIcon weight='fill' />
                    {stand.name} · {shelfLabel(shelf, shelfIndex)}
                </Link>
            ) : (
                <span className='flex items-center gap-1 rounded-full border border-dashed border-border px-2.5 py-1 text-xs text-muted-foreground [&>svg]:size-3'>
                    <MapPinIcon /> Sin ubicar
                </span>
            )}
        </div>
    );

    return (
        <div data-block='BookDetailPage' className='mx-auto flex w-full min-w-0 max-w-4xl flex-col gap-5 px-4 pb-10'>
            <PageHeader
                trail={[
                    ...(stand
                        ? [
                              homeTab('Stands', 'stands'),
                              { label: stand.name, to: '/stand/$id', params: { id: stand.id } },
                              { label: shelfLabel(shelf, shelfIndex), to: '/stand/$id', params: { id: stand.id } },
                          ]
                        : [{ label: 'Sin ubicar', to: '/', search: { view: 'stands' } }]),
                    { label: book.title },
                ]}
                title={book.title}
                actions={
                    <div className='hidden items-center gap-1.5 md:flex'>
                        <Button variant='outline' render={<Link to='/book/$id/edit' params={{ id }} />} nativeButton={false}>
                            <PencilSimpleIcon /> Editar
                        </Button>
                        {moreMenu}
                    </div>
                }
            />

            {/* Identity: cover beside title/authors/series/state; stacks tight on mobile so the first screen already shows facts. */}
            <section data-block='BookHero' className='grid grid-cols-[7.5rem_minmax(0,1fr)] items-start gap-4 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-7'>
                <div className='flex flex-col gap-2'>
                    <Book3D book={book} coverBook={coverBook} size={PHOTO_SIZE.LIGHTBOX} />
                    {book.cover_treatment === 'ai' && (
                        <p className='text-center text-[0.6875rem] leading-snug text-muted-foreground'>
                            Portada con IA{book.cover_ai_reviewed ? ' (revisada)' : ', puede tener errores'}.{' '}
                            {book.cover_original_r2_key && (
                                <button type='button' className='underline' onClick={() => setShowOriginal(value => !value)}>
                                    {showOriginal ? 'Ver redibujada' : 'Ver original'}
                                </button>
                            )}
                        </p>
                    )}
                </div>
                <div className='flex min-w-0 flex-col gap-3'>
                    <div className='flex flex-col gap-1'>
                        <h2 className='font-merriweather text-xl leading-tight font-bold text-balance sm:text-3xl'>{book.title}</h2>
                        {book.subtitle && <p className='text-sm text-muted-foreground'>{book.subtitle}</p>}
                    </div>
                    {(book.authors ?? []).length > 0 && (
                        <p className='text-sm sm:text-base'>
                            {book.authors.map((author, index) => (
                                <span key={author}>
                                    {index > 0 && ', '}
                                    <Link to='/author/$key' params={{ key: keyCase(author) }} className={brandLink}>
                                        {author}
                                    </Link>
                                </span>
                            ))}
                        </p>
                    )}
                    {hasIsbn && (
                        <div data-block='BookIsbn' className='flex flex-wrap gap-2'>
                            {[
                                ['ISBN-13', book.isbn13],
                                ['ISBN-10', book.isbn10],
                            ]
                                .filter(([, value]) => value)
                                .map(([label, value]) => (
                                    <button
                                        key={label}
                                        type='button'
                                        aria-label={`Copiar ${label} ${value}`}
                                        onClick={async () => {
                                            await navigator.clipboard?.writeText(value);
                                            toast.success(`${label} copiado`);
                                        }}
                                        className='flex items-center gap-2 rounded-lg border border-border px-2.5 py-1.5 text-left transition-colors hover:bg-muted [&>svg]:size-3.5 [&>svg]:shrink-0 [&>svg]:text-muted-foreground'
                                    >
                                        <span className='flex flex-col'>
                                            <span className='text-[0.65rem] leading-tight text-muted-foreground'>{label}</span>
                                            <IsbnText value={value} className='font-mono text-sm leading-tight whitespace-nowrap tabular-nums' />
                                        </span>
                                        <CopyIcon />
                                    </button>
                                ))}
                        </div>
                    )}
                    {book.series_name && (
                        <Link to='/serie/$key' params={{ key: keyCase(book.series_name) }} className='flex w-fit max-w-full items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs text-brand transition-colors hover:bg-brand/5 [&>svg]:size-3.5 [&>svg]:shrink-0'>
                            <StackIcon weight='duotone' />
                            <span className='truncate'>
                                {book.series_name}
                                {book.series_index ? ` · #${book.series_index}` : ''}
                            </span>
                        </Link>
                    )}
                    {stateChips}
                    {(book.book_tags?.length ?? 0) > 0 && (
                        <div className='flex flex-wrap gap-1.5'>
                            {book.book_tags.map(row => (
                                <Link key={row.tag_id} to='/tag/$id' params={{ id: row.tag_id }} className='flex items-center gap-1 rounded-full border border-brand/15 bg-brand/10 px-2.5 py-1 text-xs text-brand transition-colors hover:bg-brand/15 [&>svg]:size-3'>
                                    <TagIcon weight='fill' />
                                    {tagsById.get(row.tag_id)?.name}
                                </Link>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            {/* Mobile order: Lectura, Ejemplar, then the rest. Desktop: main column left, Ejemplar aside right spanning both rows. */}
            <div className='grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-6'>
                <Section title='Mi lectura' icon={BookOpenTextIcon} className='lg:col-start-1 lg:row-start-1'>
                    <div role='radiogroup' aria-label='Estado de lectura' className='surface-inset no-scrollbar flex gap-0.5 overflow-x-auto rounded-xl p-0.75'>
                        {[[null, 'Sin marcar', null], ...Object.entries(READING_STATUS).map(([value, info]) => [value, info.label, info.icon])].map(([value, label, Icon]) => {
                            const selected = (reading?.status ?? null) === value;
                            return (
                                <button
                                    key={label}
                                    type='button'
                                    role='radio'
                                    aria-checked={selected}
                                    onClick={() => handleReading(value)}
                                    className={cn('flex h-10 min-w-fit flex-1 items-center justify-center gap-1.5 rounded-lg border border-transparent px-3 text-xs font-medium whitespace-nowrap text-foreground/60 transition-colors hover:text-foreground [&>svg]:size-4', {
                                        'surface-raised text-brand': selected,
                                    })}
                                >
                                    {Icon && <Icon weight={selected ? 'fill' : 'regular'} />}
                                    {label}
                                </button>
                            );
                        })}
                    </div>
                    {reading && (
                        <div className='flex flex-wrap items-center justify-between gap-x-3 gap-y-1'>
                            <div className='flex items-center'>
                                {[1, 2, 3, 4, 5].map(value => (
                                    <button key={value} type='button' aria-label={`${value} estrellas`} onClick={() => handleReading(reading.status, { rating: reading.rating === value ? null : value })} className='rounded-md p-0.5 text-brand transition-transform hover:scale-110 [&>svg]:size-6'>
                                        <StarIcon weight={(reading.rating ?? 0) >= value ? 'fill' : 'regular'} />
                                    </button>
                                ))}
                            </div>
                            <span className='text-xs text-muted-foreground'>
                                {[reading.started_at && `Empezado ${reading.started_at}`, reading.finished_at && `Terminado ${reading.finished_at}`].filter(Boolean).join(' · ')}
                            </span>
                        </div>
                    )}
                    <EditionQualityCallout book={book} reading={reading} translatorNames={translatorNames} onReading={handleReading} />
                </Section>

                <aside data-block='BookAside' className='flex min-w-0 flex-col gap-4 lg:col-start-2 lg:row-span-2 lg:row-start-1'>
                    <Section title='Ejemplar' icon={StackIcon} className='gap-0 divide-y divide-border/60 [&>*]:py-3 [&>:nth-child(2)]:pt-3 [&>:last-child]:pb-0'>
                        <div className='flex flex-col gap-2'>
                            <h3 className='text-xs font-medium text-muted-foreground'>Ubicación</h3>
                            <LocationPicker value={book.shelf_id} onChange={handleMove} />
                        </div>
                        <div className='flex items-center justify-between gap-3'>
                            <span className='text-sm'>Estado</span>
                            <DropdownMenu>
                                <DropdownMenuTrigger render={<Button variant='outline' size='sm' />}>{STATUS_LABEL[book.status]}</DropdownMenuTrigger>
                                <DropdownMenuContent align='end'>
                                    <DropdownMenuRadioGroup value={book.status} onValueChange={value => patch({ status: value })}>
                                        {Object.entries(STATUS_LABEL).map(([value, label]) => (
                                            <DropdownMenuRadioItem key={value} value={value}>
                                                {label}
                                            </DropdownMenuRadioItem>
                                        ))}
                                    </DropdownMenuRadioGroup>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                        <div className='flex items-center justify-between gap-3'>
                            <span className='text-sm'>Copias</span>
                            <div className='flex items-center gap-1 rounded-lg border border-border p-0.5'>
                                <Button variant='ghost' size='icon-sm' aria-label='Una copia menos' disabled={book.quantity <= 1} onClick={() => patch({ quantity: book.quantity - 1 })}>
                                    <MinusIcon />
                                </Button>
                                <strong className='min-w-8 text-center font-merriweather text-sm'>{book.quantity}</strong>
                                <Button variant='ghost' size='icon-sm' aria-label='Una copia más' onClick={() => patch({ quantity: book.quantity + 1 })}>
                                    <PlusIcon />
                                </Button>
                            </div>
                        </div>
                        {book.condition && (
                            <div className='flex items-center justify-between gap-3'>
                                <span className='text-sm'>Condición</span>
                                <span className='text-sm text-muted-foreground'>{book.condition}</span>
                            </div>
                        )}
                        {book.purchase_price != null && (
                            <div className='flex items-center justify-between gap-3'>
                                <span className='text-sm'>Precio</span>
                                <span className='text-sm text-muted-foreground tabular-nums'>${book.purchase_price}</span>
                            </div>
                        )}
                        {(book.traits ?? []).length > 0 && <TraitList book={book} />}
                        <div className='flex flex-col gap-2'>
                            <h3 className='text-xs font-medium text-muted-foreground'>Préstamo</h3>
                            <LoanSection book={book} workspaceId={workspaceId} />
                        </div>
                    </Section>

                    {book.bookworms_libid ? <DigitalSection book={book} /> : <BookwormsLinker book={book} onLink={handleLinkBookworms} />}
                </aside>

                <div className='flex min-w-0 flex-col gap-4 lg:col-start-1 lg:row-start-2'>
                    {facts.length > 0 && (
                        <Section title='Ficha' icon={FileTextIcon}>
                            <dl className='grid grid-cols-2 gap-x-4 gap-y-3.5 sm:grid-cols-3'>
                                {facts.map(fact => (
                                    <Fact key={fact.key} icon={fact.icon} label={fact.label}>
                                        {fact.value}
                                    </Fact>
                                ))}
                            </dl>
                        </Section>
                    )}

                    {book.description && (
                        <Section title='Descripción' icon={NotebookIcon}>
                            <ExpandableText text={book.description} />
                        </Section>
                    )}

                    {contents.length > 0 && <ContentsSection bookId={id} contents={contents} />}

                    {book.notes && (
                        <Section title='Notas' icon={NotebookIcon}>
                            <p className='rounded-xl bg-muted/40 p-3 text-sm whitespace-pre-line'>{book.notes}</p>
                        </Section>
                    )}

                    <Section title='Fotos' icon={ImagesIcon}>
                        <PhotoGallery workspaceId={workspaceId} bookId={id} />
                    </Section>
                </div>
            </div>

            {/* Mobile action bar: sticks above the bottom nav. */}
            <div data-block='BookActionBar' className='surface-float sticky bottom-[calc(var(--bottom-nav-h,5rem)+0.5rem)] z-10 flex items-center gap-2 rounded-2xl p-2 md:hidden'>
                <Button className='h-10 flex-1' render={<Link to='/book/$id/edit' params={{ id }} />} nativeButton={false}>
                    <PencilSimpleIcon /> Editar
                </Button>
                {moreMenu}
            </div>
        </div>
    );
};
