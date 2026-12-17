import { useMemo } from 'react';
import { useNavigate, useParams } from '@tanstack/react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CaretDownIcon, NotePencilIcon, TrashIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/ui/collapsible';
import { BookCover } from '@/components/books/book-cover';
import { deleteTagMutation } from '@/queries/tags';
import { useConfirm } from '@/hooks/use-confirm';
import { AuthorAvatar } from '@/components/authors/author-avatar';
import { BookGrid } from '@/components/library/book-grid';
import { DisplayModeToggle } from '@/components/library/library-header';
import { BookGridSkeleton } from '@/components/library/loading-states';
import { homeTab } from '@/components/layout/breadcrumbs';
import { PageHeader } from '@/components/layout/page-header';
import { EntityNotes } from '@/components/library/entity-notes';
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/ui/empty';
import { useLibraryData } from '@/providers/library-provider';
import { useSettings } from '@/hooks/use-settings';
import { usePageTitle } from '@/hooks/use-page-title';
import { keyCase } from '@/helpers/strings';
import { sortBooksByTitle } from '@/helpers/library';

const OWNED = book => book.status === 'owned' || book.status === 'lent';

const CollectionPage = ({ title, subtitle, leading, books, mode, setMode, isLoading, extra, actions, section }) => {
    usePageTitle(title);
    return (
        <div data-block='CollectionPage' className='mx-auto flex max-w-6xl flex-col gap-4 px-4 pb-6'>
            <PageHeader trail={[homeTab(section.label, section.view), { label: title }]} title={title} subtitle={subtitle} leading={leading} actions={
                    <>
                        <DisplayModeToggle value={mode} onChange={setMode} />
                        {actions}
                    </>
                }
            />
            {extra && (
                <Collapsible data-block='CollectionNotes' className='flex flex-col gap-2'>
                    <CollapsibleTrigger className='group flex items-center gap-2 self-start rounded-lg text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 [&>svg]:size-4'>
                        <NotePencilIcon /> Notas y datos
                        <CaretDownIcon className='transition-transform group-data-panel-open:rotate-180' />
                    </CollapsibleTrigger>
                    <CollapsibleContent className='max-w-2xl'>{extra}</CollapsibleContent>
                </Collapsible>
            )}
            {isLoading ? (
                <BookGridSkeleton />
            ) : books.length === 0 ? (
                <Empty className='border'>
                    <EmptyHeader>
                        <EmptyTitle>No hay libros aquí</EmptyTitle>
                        <EmptyDescription>Nada de esta colección está en tu estantería.</EmptyDescription>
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

    return <CollectionPage section={{ label: 'Autores', view: 'authors' }} title={name} subtitle={countLabel(list.length)} leading={<AuthorAvatar name={name} className='size-10' />} extra={authorsByKey.get(key) ? <EntityNotes table='authors' entity={authorsByKey.get(key)} /> : null} books={list} mode={mode} setMode={setMode} isLoading={isLoading} />;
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

    return <CollectionPage section={{ label: 'Series', view: 'series' }} title={name} subtitle={countLabel(list.length)} leading={list[0] && <div className='w-8 shrink-0'><BookCover book={list[0]} /></div>} extra={seriesByKey.get(key) ? <EntityNotes table='series' entity={seriesByKey.get(key)} /> : null} books={list} mode={mode} setMode={setMode} isLoading={isLoading} />;
};

export const TagPage = () => {
    const { id } = useParams({ strict: false });
    const { workspaceId, books, tagsById, isLoading } = useLibraryData();
    const [mode, setMode] = useSettings('libraryDisplay', 'cover');
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const confirm = useConfirm();
    const remove = useMutation(deleteTagMutation());
    const { name, list } = useMemo(() => {
        if (id === '__none') return { name: 'Sin etiquetas', list: sortBooksByTitle(books.filter(book => OWNED(book) && !(book.book_tags?.length > 0))) };
        return { name: tagsById.get(id)?.name ?? 'Etiqueta', list: sortBooksByTitle(books.filter(book => OWNED(book) && book.book_tags?.some(row => row.tag_id === id))) };
    }, [books, tagsById, id]);

    const handleDelete = async () => {
        const ok = await confirm({ title: 'Eliminar etiqueta', description: `“${name}” se quita de ${countLabel(list.length)}. Ningún libro se elimina.`, confirmLabel: 'Eliminar', variant: 'destructive', confirmText: name });
        if (!ok) return;
        await remove.mutateAsync(id);
        await Promise.all([queryClient.invalidateQueries({ queryKey: ['tags', workspaceId] }), queryClient.invalidateQueries({ queryKey: ['books', workspaceId] })]);
        toast.success('Etiqueta eliminada');
        navigate({ to: '/', replace: true });
    };

    const actions =
        id !== '__none' && tagsById.has(id) ? (
            <Button variant='ghost' size='icon' aria-label='Eliminar etiqueta' disabled={remove.isPending} onClick={handleDelete}>
                <TrashIcon />
            </Button>
        ) : null;

    return <CollectionPage section={{ label: 'Libros', view: 'books' }} title={name} subtitle={countLabel(list.length)} books={list} mode={mode} setMode={setMode} isLoading={isLoading} actions={actions} />;
};
