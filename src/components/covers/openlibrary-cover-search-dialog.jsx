import { useEffect, useState } from 'react';
import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Spinner } from '@/ui/spinner';
import { ResponsiveDialog, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogHeader, ResponsiveDialogTitle } from '@/ui/responsive-dialog';
import { searchOpenLibraryCovers } from '@/services/openlibrary';
import { getOpenLibraryCoverUrl } from '@/helpers/book-cover';

// Search Open Library for covers by title/author/ISBN and pick one. Hotlinked, never copied.
export const OpenLibraryCoverSearchDialog = ({ open, onOpenChange, initialQuery, onPick }) => {
    const [query, setQuery] = useState(initialQuery ?? '');
    const [results, setResults] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);

    const search = async text => {
        setIsLoading(true);
        setError(null);
        try {
            setResults(await searchOpenLibraryCovers(text));
        } catch {
            setError('No se pudo consultar Open Library. Inténtalo de nuevo.');
            setResults(null);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (!open) return;
        setQuery(initialQuery ?? '');
        setResults(null);
        if (initialQuery?.trim()) search(initialQuery);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    const handleSubmit = event => {
        event.preventDefault();
        search(query);
    };

    return (
        <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
            <ResponsiveDialogContent data-block='OpenLibraryCoverSearchDialog' className='sm:max-w-xl'>
                <ResponsiveDialogHeader>
                    <ResponsiveDialogTitle className='font-merriweather'>Buscar portada en Open Library</ResponsiveDialogTitle>
                    <ResponsiveDialogDescription>Por título, autor o ISBN. La portada se enlaza, no se copia.</ResponsiveDialogDescription>
                </ResponsiveDialogHeader>
                <form onSubmit={handleSubmit} className='flex gap-2 px-4 sm:px-0'>
                    <Input value={query} onChange={event => setQuery(event.target.value)} placeholder='Título, autor o ISBN' />
                    <Button type='submit' disabled={isLoading || !query.trim()}>
                        {isLoading ? <Spinner data-icon='inline-start' /> : <MagnifyingGlassIcon />}
                        Buscar
                    </Button>
                </form>
                <div className='max-h-[55dvh] overflow-y-auto px-4 pb-4 sm:px-0'>
                    {error && <p className='py-6 text-center text-sm text-destructive'>{error}</p>}
                    {results && results.length === 0 && <p className='py-6 text-center text-sm text-muted-foreground'>Sin portadas para esa búsqueda. Prueba con menos palabras o con el ISBN.</p>}
                    {results && results.length > 0 && (
                        <div className='grid grid-cols-3 gap-3 sm:grid-cols-4'>
                            {results.map(result => (
                                <button
                                    key={result.ref}
                                    type='button'
                                    onClick={() => {
                                        onPick({ source: 'openlibrary', ref: result.ref });
                                        onOpenChange(false);
                                    }}
                                    className='flex flex-col gap-1 text-left'
                                >
                                    <span className='relative block aspect-book w-full overflow-hidden rounded-md bg-muted ring-2 ring-transparent transition-shadow hover:ring-brand'>
                                        <img src={getOpenLibraryCoverUrl(result.ref, 'M')} alt='' loading='lazy' className='absolute inset-0 size-full object-cover' />
                                    </span>
                                    <span className='line-clamp-2 text-[0.7rem] leading-tight'>{result.title}</span>
                                    <span className='truncate text-[0.65rem] text-muted-foreground'>{[result.author, result.year].filter(Boolean).join(' · ')}</span>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </ResponsiveDialogContent>
        </ResponsiveDialog>
    );
};
