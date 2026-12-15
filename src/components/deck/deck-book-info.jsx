import { Link } from '@tanstack/react-router';
import { ArrowSquareOutIcon, BooksIcon, StackIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { ResponsiveDialog, ResponsiveDialogContent, ResponsiveDialogHeader, ResponsiveDialogTitle } from '@/ui/responsive-dialog';
import { useLibraryData } from '@/providers/library-provider';

const Fact = ({ label, children }) => (
    <div className='flex min-w-0 flex-col'>
        <dt className='text-xs text-muted-foreground'>{label}</dt>
        <dd className='truncate text-sm'>{children}</dd>
    </div>
);

// Everything about the book that the deck card leaves out: a drawer on mobile, a dialog on desktop.
export const DeckBookInfo = ({ book, open, onOpenChange }) => {
    const { tagsById, shelvesById, standsById } = useLibraryData();
    const tags = (book.book_tags ?? []).map(row => tagsById.get(row.tag_id)).filter(Boolean);
    const shelf = book.shelf_id ? shelvesById.get(book.shelf_id) : null;
    const stand = shelf ? standsById.get(shelf.stand_id) : null;
    const facts = [
        ['Editorial', book.publisher],
        ['Año', book.published_year],
        ['Páginas', book.pages],
        ['Idioma', book.language],
        ['Copias', book.quantity > 1 ? book.quantity : null],
    ].filter(([, value]) => value);

    return (
        <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
            <ResponsiveDialogContent data-block='DeckBookInfo' className='max-h-[85dvh] sm:max-w-md'>
                <ResponsiveDialogHeader>
                    <ResponsiveDialogTitle className='font-merriweather'>{book.title}</ResponsiveDialogTitle>
                    <p className='text-sm text-muted-foreground'>{(book.authors ?? []).join(', ') || 'Autor desconocido'}</p>
                </ResponsiveDialogHeader>

                <div className='flex max-h-[60dvh] flex-col gap-4 overflow-y-auto px-4 pb-4 sm:px-0 sm:pb-0'>
                    <div className='flex flex-wrap items-center gap-1.5 text-xs'>
                        {book.series_name && (
                            <span className='inline-flex max-w-full items-center gap-1 rounded-full bg-brand/10 px-2.5 py-1 font-medium text-brand [&>svg]:size-3'>
                                <BooksIcon />
                                <span className='truncate'>
                                    {book.series_name}
                                    {book.series_index ? ` · #${book.series_index}` : ''}
                                </span>
                            </span>
                        )}
                        <span className='inline-flex min-w-0 items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-muted-foreground [&>svg]:size-3'>
                            <StackIcon />
                            <span className='truncate'>{shelf ? `${stand?.name ?? 'Librero'} · ${shelf.name || 'Repisa'}` : 'Sin ubicar'}</span>
                        </span>
                        {tags.map(tag => (
                            <span key={tag.id} className='rounded-full bg-muted px-2.5 py-1 text-muted-foreground'>
                                {tag.name}
                            </span>
                        ))}
                    </div>

                    {facts.length > 0 && (
                        <dl className='grid grid-cols-2 gap-3'>
                            {facts.map(([label, value]) => (
                                <Fact key={label} label={label}>
                                    {value}
                                </Fact>
                            ))}
                        </dl>
                    )}

                    {book.description && <p className='text-sm leading-relaxed whitespace-pre-line text-muted-foreground'>{book.description}</p>}

                    <Button variant='outline' className='self-start' render={<Link to='/book/$id' params={{ id: book.id }} />} nativeButton={false}>
                        <ArrowSquareOutIcon /> Abrir ficha
                    </Button>
                </div>
            </ResponsiveDialogContent>
        </ResponsiveDialog>
    );
};
