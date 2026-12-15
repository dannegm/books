import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useWorkspace } from '@/hooks/use-workspace';
import { useAuth } from '@/providers/auth-provider';
import { booksQuery } from '@/queries/books';
import { standsQuery, shelvesQuery } from '@/queries/stands';
import { tagsQuery } from '@/queries/tags';
import { authorsQuery, publishersQuery, seriesQuery, translatorsQuery } from '@/queries/catalogs';
import { keyCase } from '@/helpers/strings';
import { myReadingQuery } from '@/queries/reading';

// One place that loads the whole workspace library (books, stands, shelves,
// tags, my reading rows) and exposes the derived lookups the views need.
export const useLibrary = () => {
    const { workspace } = useWorkspace();
    const { user } = useAuth();
    const workspaceId = workspace?.id;

    const books = useQuery(booksQuery(workspaceId));
    const stands = useQuery(standsQuery(workspaceId));
    const shelves = useQuery(shelvesQuery(workspaceId));
    const tags = useQuery(tagsQuery(workspaceId));
    const reading = useQuery(myReadingQuery(user?.id));
    const publishers = useQuery(publishersQuery(workspaceId));
    const translators = useQuery(translatorsQuery(workspaceId));
    const authors = useQuery(authorsQuery(workspaceId));
    const series = useQuery(seriesQuery(workspaceId));

    return useMemo(() => {
        const bookList = books.data ?? [];
        const standList = stands.data ?? [];
        const shelfList = shelves.data ?? [];
        const tagList = tags.data ?? [];
        const publisherList = publishers.data ?? [];
        const translatorList = translators.data ?? [];
        const authorList = authors.data ?? [];
        const seriesList = series.data ?? [];
        return {
            workspaceId,
            books: bookList,
            stands: standList,
            shelves: shelfList,
            tags: tagList,
            publishers: publisherList,
            translators: translatorList,
            authors: authorList,
            seriesList,
            authorsByKey: new Map(authorList.map(item => [keyCase(item.name), item])),
            seriesByKey: new Map(seriesList.map(item => [keyCase(item.name), item])),
            publishersById: new Map(publisherList.map(item => [item.id, item])),
            translatorsById: new Map(translatorList.map(item => [item.id, item])),
            booksById: new Map(bookList.map(book => [book.id, book])),
            standsById: new Map(standList.map(stand => [stand.id, stand])),
            shelvesById: new Map(shelfList.map(shelf => [shelf.id, shelf])),
            tagsById: new Map(tagList.map(tag => [tag.id, tag])),
            readingByBook: new Map((reading.data ?? []).map(row => [row.book_id, row])),
            isLoading: books.isLoading || stands.isLoading || shelves.isLoading || tags.isLoading,
            isError: books.isError || stands.isError || shelves.isError || tags.isError,
            refetch: () => Promise.all([books.refetch(), stands.refetch(), shelves.refetch(), tags.refetch()]),
        };
    }, [workspaceId, books, stands, shelves, tags, reading.data, publishers.data, translators.data, authors.data, series.data]);
};
