import { useEffect, useState } from 'react';
import { ImageBrokenIcon, MagnifyingGlassIcon } from '@phosphor-icons/react';
import { Spinner } from '@/ui/spinner';
import { Skeleton } from '@/ui/skeleton';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/ui/input-group';
import { ResponsiveDialog, ResponsiveDialogContent, ResponsiveDialogHeader, ResponsiveDialogTitle } from '@/ui/responsive-dialog';
import { searchOpenLibraryCovers } from '@/services/openlibrary';
import { getOpenLibraryCoverUrl } from '@/helpers/book-cover';
import { cn } from '@/helpers/utils';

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
                    <ResponsiveDialogTitle className='font-merriweather'>Portadas de Open Library</ResponsiveDialogTitle>
                </ResponsiveDialogHeader>
                <form onSubmit={handleSubmit} className='px-4 sm:px-0'>
                    <InputGroup className='h-10'>
                        <InputGroupAddon>{isLoading ? <Spinner /> : <MagnifyingGlassIcon />}</InputGroupAddon>
                        <InputGroupInput autoFocus value={query} onChange={event => setQuery(event.target.value)} placeholder='Título, autor o ISBN' enterKeyHint='search' />
                    </InputGroup>
                </form>
                <div className='max-h-[55dvh] overflow-y-auto px-4 pb-4 sm:px-0'>
                    {error && <p className='py-6 text-center text-sm text-destructive'>{error}</p>}
                    {isLoading && !results && (
                        <div className='grid grid-cols-3 gap-3 sm:grid-cols-4'>
                            {Array.from({ length: 8 }, (_, index) => (
                                <Skeleton key={index} className='aspect-book w-full rounded-md' />
                            ))}
                        </div>
                    )}
                    {results && results.length === 0 && (
                        <div className='flex flex-col items-center gap-2 py-8 text-center text-muted-foreground [&>svg]:size-8'>
                            <ImageBrokenIcon />
                            <p className='text-sm'>Sin portadas</p>
                        </div>
                    )}
                    {results && results.length > 0 && (
                        <div className={cn('grid grid-cols-3 gap-3 transition-opacity sm:grid-cols-4', { 'opacity-50': isLoading })}>
                            {results.map(result => (
                                <button
                                    key={result.ref}
                                    type='button'
                                    onClick={() => {
                                        onPick({ source: 'openlibrary', ref: result.ref });
                                        onOpenChange(false);
                                    }}
                                    className='group flex flex-col gap-1 text-left outline-none'
                                >
                                    <span className='relative block aspect-book w-full overflow-hidden rounded-md bg-muted shadow-sm ring-2 shadow-black/20 ring-transparent transition-all group-hover:-translate-y-0.5 group-hover:ring-brand group-focus-visible:ring-brand'>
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
