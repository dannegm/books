import { useState } from 'react';
import { Spinner } from '@/ui/spinner';
import { ArrowsMergeIcon, BarcodeIcon, MagnifyingGlassIcon, HeartIcon, ShoppingCartIcon, FloppyDiskIcon, MapPinIcon, PencilSimpleIcon, PlusIcon, SparkleIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { BookCover } from '@/components/books/book-cover';
import { QuantityBadge } from '@/components/books/book-item';
import { shelfLabel } from '@/components/stands/stand-sections';
import { useLibraryData } from '@/providers/library-provider';
import { formatIsbn } from '@/helpers/isbn';

// Read-only "ficha" of a book: cover + the facts that tell two editions apart. Never a form.
const Ficha = ({ book, location, badge, children }) => (
    <article data-block='ScanFicha' className='flex gap-3 rounded-2xl bg-muted/25 p-3'>
        <div className='relative w-20 shrink-0 self-start'>
            <BookCover book={book} />
        </div>
        <div className='flex min-w-0 flex-1 flex-col gap-1'>
            {badge}
            <h3 className='font-merriweather text-sm leading-snug font-bold text-balance'>{book.title}</h3>
            {book.subtitle && <p className='line-clamp-1 text-xs text-muted-foreground'>{book.subtitle}</p>}
            {(book.authors ?? []).length > 0 && <p className='line-clamp-1 text-xs text-brand'>{book.authors.join(', ')}</p>}
            <p className='line-clamp-1 text-xs text-muted-foreground'>
                {[book.publisher, book.edition_year ?? book.published_year, book.pages && `${book.pages} págs.`].filter(Boolean).join(' · ')}
            </p>
            {book.isbn13 && <p className='text-[0.7rem] text-muted-foreground tabular-nums'>ISBN {formatIsbn(book.isbn13)}</p>}
            {location !== undefined && (
                <p className='flex items-center gap-1 text-xs text-muted-foreground [&>svg]:size-3.5'>
                    <MapPinIcon />
                    {location ?? 'Sin ubicación'}
                    <QuantityBadge quantity={book.quantity} className='ml-1' />
                </p>
            )}
            {children && <div className='mt-1.5 flex flex-wrap gap-2'>{children}</div>}
        </div>
    </article>
);

const Heading = ({ children }) => <h2 className='text-xs font-semibold tracking-wide text-muted-foreground uppercase'>{children}</h2>;

// What the scan found: my copies of that ISBN, similar books of mine (merge suggestion) and the Open Library record.
export const ScanResult = ({ result, wishlist, busy, onEdit, onAddCopy, onSaveNew }) => {
    const { shelves, shelvesById, standsById } = useLibraryData();
    const { isbn13, meta, exact, similar } = result;

    // Opening the form waits for the full lookup: show which button is working and lock the rest, so it never feels stuck.
    const [pendingKey, setPendingKey] = useState(null);
    const run = (key, action) => async () => {
        setPendingKey(key);
        try {
            await action();
        } finally {
            setPendingKey(null);
        }
    };
    const locked = busy || pendingKey !== null;

    const locationOf = book => {
        const shelf = book.shelf_id ? shelvesById.get(book.shelf_id) : null;
        if (!shelf) return null;
        const siblings = shelves.filter(item => item.stand_id === shelf.stand_id).sort((a, b) => a.sort_order - b.sort_order);
        return `${standsById.get(shelf.stand_id)?.name ?? 'Librero'} · ${shelfLabel(shelf, siblings.findIndex(item => item.id === shelf.id))}`;
    };

    const scanned = meta && isbn13 ? { ...meta, isbn13, cover_source: 'openlibrary', cover_ref: meta.cover_id ? `id/${meta.cover_id}` : `isbn/${isbn13}` } : null;
    const hasExact = exact.length > 0;

    return (
        <div data-block='ScanResult' className='flex flex-col gap-4'>
            {hasExact && (
                <section className='flex flex-col gap-2'>
                    <Heading>Ya está en tu biblioteca</Heading>
                    {exact.map(book => (
                        <Ficha key={book.id} book={book} location={locationOf(book)}>
                            {book.status === 'wishlist' && (
                                <Button size='sm' disabled={locked} onClick={run(`own:${book.id}`, () => onEdit(book, { status: 'owned' }))}>
                                    {pendingKey === `own:${book.id}` ? <Spinner data-icon='inline-start' /> : <ShoppingCartIcon data-icon='inline-start' />}
                                    Adquirido
                                </Button>
                            )}
                            <Button size='sm' variant={book.status === 'wishlist' ? 'outline' : 'default'} disabled={locked} onClick={run(`edit:${book.id}`, () => onEdit(book))}>
                                {pendingKey === `edit:${book.id}` ? <Spinner data-icon='inline-start' /> : <PencilSimpleIcon data-icon='inline-start' />}
                                Editar
                            </Button>
                            <Button size='sm' variant='outline' disabled={busy} onClick={() => onAddCopy(book)}>
                                <PlusIcon data-icon='inline-start' />
                                Sumar una copia
                            </Button>
                        </Ficha>
                    ))}
                </section>
            )}

            {!hasExact && scanned && (
                <section className='flex flex-col gap-2'>
                    <Heading>Encontrado en Open Library</Heading>
                    <Ficha book={scanned} badge={<span className='flex w-fit items-center gap-1 text-[0.7rem] font-medium text-brand [&>svg]:size-3'><SparkleIcon weight='fill' />Aún no lo tienes</span>}>
                        {wishlist ? (
                            <Button size='sm' disabled={busy} onClick={() => onSaveNew('wishlist')}>
                                <HeartIcon data-icon='inline-start' />
                                Guardar en deseos
                            </Button>
                        ) : (
                            <>
                                <Button size='sm' disabled={busy} onClick={() => onSaveNew('owned')}>
                                    <FloppyDiskIcon data-icon='inline-start' />
                                    Guardar en mi biblioteca
                                </Button>
                                <Button size='sm' variant='outline' disabled={busy} onClick={() => onSaveNew('wishlist')}>
                                    <HeartIcon data-icon='inline-start' />
                                    Guardar como deseo
                                </Button>
                            </>
                        )}
                    </Ficha>
                </section>
            )}

            {similar.length > 0 && (
                <section className='flex flex-col gap-2'>
                    <Heading>{hasExact ? 'Otros parecidos' : '¿Es alguno de estos?'}</Heading>
                    {!hasExact && <p className='text-xs text-muted-foreground'>Si es el mismo libro, fusiónalo: se completa con los datos nuevos y conservas tu ficha.</p>}
                    {similar.map(book => (
                        <Ficha key={book.id} book={book} location={locationOf(book)}>
                            <Button size='sm' variant={hasExact ? 'outline' : 'default'} disabled={locked} onClick={run(`merge:${book.id}`, () => onEdit(book))}>
                                {pendingKey === `merge:${book.id}` ? <Spinner data-icon='inline-start' /> : <ArrowsMergeIcon data-icon='inline-start' />}
                                {pendingKey === `merge:${book.id}` ? 'Fusionando…' : 'Fusionar con este'}
                            </Button>
                        </Ficha>
                    ))}
                </section>
            )}

            {hasExact && isbn13 && (
                <Button variant='ghost' size='sm' className='self-start' disabled={busy} onClick={() => onSaveNew(wishlist ? 'wishlist' : 'owned')}>
                    Es otra edición: guardar como nueva entrada
                </Button>
            )}
        </div>
    );
};

// 404 of the scanner: nothing matched the reading. A valid ISBN can still be added by hand; any reading can be dismissed
// to go back to the camera.
export const ScanNotFound = ({ result, wishlist, busy, onCreate, onClose }) => (
    <div data-block='ScanNotFound' className='flex flex-col items-center gap-4 py-2 text-center'>
        <span className='flex size-16 items-center justify-center rounded-full bg-muted text-muted-foreground [&>svg]:size-8'>
            <MagnifyingGlassIcon />
        </span>
        <div className='flex flex-col gap-1'>
            <p className='font-merriweather text-lg font-bold'>No se encontraron resultados</p>
            <p className='text-sm text-muted-foreground'>
                {result.isbn13 ? 'Ese ISBN no está en tu biblioteca ni en Open Library.' : 'Ese código no corresponde a ningún libro de tu biblioteca.'}
            </p>
            <p className='mt-1 flex items-center justify-center gap-1.5 text-xs text-muted-foreground tabular-nums [&>svg]:size-3.5'>
                <BarcodeIcon />
                <span className='max-w-56 truncate'>{result.isbn13 ? formatIsbn(result.isbn13) : result.code}</span>
            </p>
        </div>
        <div className='flex w-full flex-col gap-2'>
            <Button onClick={onClose}>
                <BarcodeIcon data-icon='inline-start' />
                Escanear otro
            </Button>
            {result.isbn13 && (
                <Button variant='outline' disabled={busy} onClick={() => onCreate(wishlist ? 'wishlist' : 'owned')}>
                    <PencilSimpleIcon data-icon='inline-start' />
                    Agregar a mano con este ISBN
                </Button>
            )}
        </div>
    </div>
);
