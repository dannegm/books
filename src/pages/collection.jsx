import { useMemo } from 'react';
import { useParams } from '@tanstack/react-router';
import { AuthorAvatar } from '@/components/authors/author-avatar';
import { BookGrid } from '@/components/library/book-grid';
import { DisplayModeToggle } from '@/components/library/library-header';
import { PageHeader } from '@/components/layout/page-header';
import { EntityNotes } from '@/components/library/entity-notes';
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/ui/empty';
import { useLibraryData } from '@/providers/library-provider';
import { useSettings } from '@/hooks/use-settings';
import { usePageTitle } from '@/hooks/use-page-title';
import { keyCase } from '@/helpers/strings';
import { sortBooksByTitle } from '@/helpers/library';

const OWNED = book => book.status === 'owned' || book.status === 'lent';

const CollectionPage = ({ title, subtitle, leading, books, mode, setMode, isLoading, extra }) => {
    usePageTitle(title);
    return (
        <div data-block='CollectionPage' className='mx-auto flex max-w-5xl flex-col gap-3 px-4 pb-6'>
            <PageHeader title={title} subtitle={subtitle} leading={leading} actions={<DisplayModeToggle value={mode} onChange={setMode} />} />
            {extra}
            {!isLoading && books.length === 0 ? (
                <Empty className='border'>
                    <EmptyHeader>
                        <EmptyTitle>No hay libros aquí</EmptyTitle>
                        <EmptyDescription>Esta colección no tiene libros en tu estantería.</EmptyDescription>
                    </EmptyHeader>
                </Empty>
            ) : (
                <BookGrid books={books} mode={mode} />
            )}
        </div>
    );
};

const countLabel = count => `${count} ${count === 1 ? 'libro' : 'libros'}`;

export const AuthorPage = () => {
    const { key } = useParams({ strict: false });
    const { books, isLoading, authorsByKey } = useLibraryData();
    const [mode, setMode] = useSettings('libraryDisplay', 'cover');
    const { name, list } = useMemo(() => {
        const list = sortBooksByTitle(books.filter(book => OWNED(book) && book.authors?.some(author => keyCase(author) === key)));
        const name = list[0]?.authors.find(author => keyCase(author) === key) ?? key;
        return { name, list };
    }, [books, key]);

    return <CollectionPage title={name} subtitle={countLabel(list.length)} leading={<AuthorAvatar name={name} className='size-10' />} extra={<EntityNotes table='authors' entity={authorsByKey.get(key)} />} books={list} mode={mode} setMode={setMode} isLoading={isLoading} />;
};

export const SeriePage = () => {
    const { key } = useParams({ strict: false });
    const { books, isLoading, seriesByKey } = useLibraryData();
    const [mode, setMode] = useSettings('libraryDisplay', 'cover');
    const { name, list } = useMemo(() => {
        if (key === '__none') return { name: 'Sin serie', list: sortBooksByTitle(books.filter(book => OWNED(book) && !book.series_name)) };
        const list = books.filter(book => OWNED(book) && book.series_name && keyCase(book.series_name) === key).sort((a, b) => (a.series_index ?? 999) - (b.series_index ?? 999));
        return { name: list[0]?.series_name ?? key, list };
    }, [books, key]);

    return <CollectionPage title={name} subtitle={countLabel(list.length)} extra={<EntityNotes table='series' entity={seriesByKey.get(key)} />} books={list} mode={mode} setMode={setMode} isLoading={isLoading} />;
};

export const TagPage = () => {
    const { id } = useParams({ strict: false });
    const { books, tagsById, isLoading } = useLibraryData();
    const [mode, setMode] = useSettings('libraryDisplay', 'cover');
    const { name, list } = useMemo(() => {
        if (id === '__none') return { name: 'Sin etiquetas', list: sortBooksByTitle(books.filter(book => OWNED(book) && !(book.book_tags?.length > 0))) };
        return { name: tagsById.get(id)?.name ?? 'Etiqueta', list: sortBooksByTitle(books.filter(book => OWNED(book) && book.book_tags?.some(row => row.tag_id === id))) };
    }, [books, tagsById, id]);

    return <CollectionPage title={name} subtitle={countLabel(list.length)} books={list} mode={mode} setMode={setMode} isLoading={isLoading} />;
};
