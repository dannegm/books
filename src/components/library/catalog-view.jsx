import { useMemo } from 'react';
import { Link } from '@tanstack/react-router';
import { StarIcon } from '@phosphor-icons/react';
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/ui/empty';
import { CountPill } from '@/components/library/group-cards';
import { useLibraryData } from '@/providers/library-provider';
import { normalizeText } from '@/helpers/strings';

const CONFIG = {
    publishers: { path: '/publisher/$id', empty: 'Aún no hay editoriales. Se crean al escribir la editorial de un libro.', link: book => (book.publisher_id ? [book.publisher_id] : []), field: 'edition_rating' },
    translators: { path: '/translator/$id', empty: 'Aún no hay traductores. Se crean al escribirlos en un libro.', link: book => (book.book_translators ?? []).map(row => row.translator_id), field: 'translation_rating' },
};

// Mean of MY ratings over the books of an entry (book_reading is per user).
export const averageRating = (books, readingByBook, field) => {
    const values = books.map(book => readingByBook.get(book.id)?.[field]).filter(Boolean);
    return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
};

// Editoriales / Traductores (under the "+" tab): name, book count and my average rating.
export const CatalogView = ({ kind, books, query }) => {
    const { publishers, translators, readingByBook } = useLibraryData();
    const config = CONFIG[kind];
    const entries = kind === 'publishers' ? publishers : translators;

    const rows = useMemo(() => {
        const byEntry = new Map();
        books.forEach(book => config.link(book).forEach(id => byEntry.set(id, [...(byEntry.get(id) ?? []), book])));
        const needle = normalizeText((query ?? '').trim());
        return entries
            .filter(entry => !needle || normalizeText(entry.name).includes(needle))
            .map(entry => {
                const list = byEntry.get(entry.id) ?? [];
                return { entry, count: list.length, rating: averageRating(list, readingByBook, config.field) };
            })
            .filter(row => row.count > 0)
            .sort((a, b) => a.entry.name.localeCompare(b.entry.name, 'es'));
    }, [entries, books, query, readingByBook, config]);

    if (rows.length === 0) {
        return (
            <Empty className='mt-6'>
                <EmptyHeader>
                    <EmptyTitle className='font-merriweather'>Nada por aquí</EmptyTitle>
                    <EmptyDescription>{config.empty}</EmptyDescription>
                </EmptyHeader>
            </Empty>
        );
    }

    return (
        <ul data-block='CatalogView' className='grid gap-2 py-3 md:grid-cols-2'>
            {rows.map(({ entry, count, rating }) => (
                <li key={entry.id}>
                    <Link to={config.path} params={{ id: entry.id }} className='surface-paper-link flex min-h-12 items-center gap-3 rounded-xl px-3.5 py-2.5'>
                        <span className='min-w-0 flex-1 truncate font-merriweather text-sm'>{entry.name}</span>
                        {rating !== null && (
                            <span className='flex items-center gap-1 text-xs text-brand [&>svg]:size-3.5'>
                                <StarIcon weight='fill' /> {rating.toFixed(1)}
                            </span>
                        )}
                        <CountPill count={count} />
                    </Link>
                </li>
            ))}
        </ul>
    );
};
