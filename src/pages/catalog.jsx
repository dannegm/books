import { useMemo, useState } from 'react';
import { useNavigate, useParams } from '@tanstack/react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { StarIcon, TrashIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Textarea } from '@/ui/textarea';
import { BookGrid } from '@/components/library/book-grid';
import { DisplayModeToggle } from '@/components/library/library-header';
import { averageRating } from '@/components/library/catalog-view';
import { homeTab } from '@/components/layout/breadcrumbs';
import { PageHeader } from '@/components/layout/page-header';
import { deletePublisherMutation, deleteTranslatorMutation, updatePublisherMutation, updateTranslatorMutation } from '@/queries/catalogs';
import { useLibraryData } from '@/providers/library-provider';
import { useConfirm } from '@/hooks/use-confirm';
import { useSettings } from '@/hooks/use-settings';
import { usePageTitle } from '@/hooks/use-page-title';
import { sortBooksByTitle } from '@/helpers/library';

const Stat = ({ label, value }) => (
    <div className='surface-paper flex flex-col rounded-xl px-3 py-2'>
        <span className='text-xs text-muted-foreground'>{label}</span>
        <span className='flex items-center gap-1 font-merriweather text-lg text-brand [&>svg]:size-4'>
            {value === null ? '—' : (
                <>
                    <StarIcon weight='fill' /> {value.toFixed(1)}
                </>
            )}
        </span>
    </div>
);

// Shared page for a publisher or a translator: notes, my average ratings of its books, the books.
// Ratings come from my book_reading rows (private), so the averages are mine only.
const CatalogEntryPage = ({ kind }) => {
    const { id } = useParams({ strict: false });
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const confirm = useConfirm();
    const { workspaceId, books, publishersById, translatorsById, readingByBook, isLoading } = useLibraryData();
    const [mode, setMode] = useSettings('libraryDisplay', 'cover');
    const isPublisher = kind === 'publisher';
    const entry = (isPublisher ? publishersById : translatorsById).get(id);
    usePageTitle(entry?.name);

    const update = useMutation((isPublisher ? updatePublisherMutation : updateTranslatorMutation)());
    const remove = useMutation((isPublisher ? deletePublisherMutation : deleteTranslatorMutation)());
    const table = isPublisher ? 'publishers' : 'translators';
    const [notes, setNotes] = useState(null);

    const list = useMemo(
        () =>
            sortBooksByTitle(
                books.filter(book => (isPublisher ? book.publisher_id === id : book.book_translators?.some(row => row.translator_id === id))),
            ),
        [books, id, isPublisher],
    );

    if (!entry) return <div className='mx-auto max-w-3xl px-4'><PageHeader title={isLoading ? 'Cargando…' : 'No encontrado'} /></div>;

    const save = async patch => {
        await update.mutateAsync({ id, patch });
        await queryClient.invalidateQueries({ queryKey: [table, workspaceId] });
    };

    const handleDelete = async () => {
        const ok = await confirm({
            title: isPublisher ? 'Eliminar editorial' : 'Eliminar traductor',
            description: 'Los libros se conservan; solo se quita este vínculo.',
            confirmLabel: 'Eliminar',
            variant: 'destructive',
            confirmText: entry.name,
        });
        if (!ok) return;
        await remove.mutateAsync(id);
        await Promise.all([table, 'books'].map(key => queryClient.invalidateQueries({ queryKey: [key, workspaceId] })));
        toast.success('Eliminado');
        navigate({ to: '/', search: { view: isPublisher ? 'publishers' : 'translators' }, replace: true });
    };

    return (
        <div data-block='CatalogEntryPage' className='mx-auto flex max-w-6xl flex-col gap-4 px-4 pb-6'>
            <PageHeader
                trail={[homeTab(isPublisher ? 'Editoriales' : 'Traductores', isPublisher ? 'publishers' : 'translators'), { label: entry.name }]}
                title={entry.name}
                subtitle={`${list.length} ${list.length === 1 ? 'libro' : 'libros'}`}
                actions={
                    <>
                        <DisplayModeToggle value={mode} onChange={setMode} />
                        <Button variant='ghost' size='icon' aria-label='Eliminar' onClick={handleDelete}>
                            <TrashIcon />
                        </Button>
                    </>
                }
            />

            <div className='grid grid-cols-2 gap-3 sm:max-w-md'>
                {isPublisher ? (
                    <Stat label='Calidad de edición (tu promedio)' value={averageRating(list, readingByBook, 'edition_rating')} />
                ) : (
                    <Stat label='Calidad de traducción (tu promedio)' value={averageRating(list, readingByBook, 'translation_rating')} />
                )}
                <Stat label='Tu calificación de los libros' value={averageRating(list, readingByBook, 'rating')} />
            </div>

            <div className='flex max-w-2xl flex-col gap-2'>
            {isPublisher && (
                <div className='grid gap-2 sm:grid-cols-2'>
                    <Input key={`c-${entry.updated_at}`} defaultValue={entry.country ?? ''} placeholder='País' onBlur={event => event.target.value !== (entry.country ?? '') && save({ country: event.target.value || null })} />
                    <Input key={`w-${entry.updated_at}`} defaultValue={entry.website ?? ''} placeholder='Sitio web' onBlur={event => event.target.value !== (entry.website ?? '') && save({ website: event.target.value || null })} />
                </div>
            )}
            <Textarea
                key={`n-${entry.updated_at}`}
                value={notes ?? entry.notes ?? ''}
                placeholder={isPublisher ? 'Notas: calidad de impresión, papel, erratas, cuándo conviene esta editorial…' : 'Notas: estilo, fidelidad, qué obras recomiendas de este traductor…'}
                onChange={event => setNotes(event.target.value)}
                onBlur={() => notes !== null && notes !== (entry.notes ?? '') && save({ notes: notes || null })}
                rows={3}
            />
            </div>

            <BookGrid books={list} mode={mode} />
        </div>
    );
};

export const PublisherPage = () => <CatalogEntryPage kind='publisher' />;
export const TranslatorPage = () => <CatalogEntryPage kind='translator' />;
