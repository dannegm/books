import { useMemo } from 'react';
import { BuildingsIcon, TagIcon, TranslateIcon, UserIcon, BooksIcon } from '@phosphor-icons/react';
import { useLibraryData } from '@/providers/library-provider';
import { buildBookSearch } from '@/helpers/library';
import { keyCase, normalizeText } from '@/helpers/strings';

// Entity kinds searchable next to books: label (singular / plural), icon and where each one lives.
export const ENTITY_KINDS = {
    author: { label: 'Autor', plural: 'Autores', icon: UserIcon, target: item => ({ to: '/author/$key', params: { key: keyCase(item.name) } }) },
    series: { label: 'Serie', plural: 'Series', icon: BooksIcon, target: item => ({ to: '/serie/$key', params: { key: keyCase(item.name) } }) },
    tag: { label: 'Etiqueta', plural: 'Etiquetas', icon: TagIcon, target: item => ({ to: '/tag/$id', params: { id: item.id } }) },
    publisher: { label: 'Editorial', plural: 'Editoriales', icon: BuildingsIcon, target: item => ({ to: '/publisher/$id', params: { id: item.id } }) },
    translator: { label: 'Traductor', plural: 'Traductores', icon: TranslateIcon, target: item => ({ to: '/translator/$id', params: { id: item.id } }) },
};

// Shared by the ⌘K palette and the results page: books (same weighted fuzzy index as the home, ISBN included)
// plus authors, series, tags, publishers and translators. Entities use a plain contains-match (short names).
// Returns the full lists (`totalBooks`, `entities` by kind) and the capped slices when limits are given.
export const useLibrarySearch = (query, { maxBooks = Infinity, maxEntities = Infinity } = {}) => {
    const { books, tagsById, authors, seriesList, tags, publishers, translators } = useLibraryData();
    const runBooks = useMemo(() => buildBookSearch(books, tagsById), [books, tagsById]);
    return useMemo(() => {
        const text = (query ?? '').trim();
        const all = text ? (runBooks(text) ?? []) : [];
        const needle = normalizeText(text);
        const sources = { author: authors, series: seriesList, tag: tags, publisher: publishers, translator: translators };
        const entities = Object.fromEntries(
            Object.entries(sources).map(([kind, items]) => [kind, text ? items.filter(item => normalizeText(item.name).includes(needle)) : []]),
        );
        return {
            text,
            totalBooks: all.length,
            books: all.slice(0, maxBooks),
            entities: Object.fromEntries(Object.entries(entities).map(([kind, list]) => [kind, { total: list.length, items: list.slice(0, maxEntities) }])),
        };
    }, [query, runBooks, authors, seriesList, tags, publishers, translators, maxBooks, maxEntities]);
};
