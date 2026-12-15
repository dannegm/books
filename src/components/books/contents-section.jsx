import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { PlusIcon, TrashIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { addContentMutation, deleteContentMutation } from '@/queries/books';
import { useLibraryData } from '@/providers/library-provider';

// Sub-books / contents on the book page: read the list, add one inline, or delete one.
// (Reordering and notes live in the book editor.)
export const ContentsSection = ({ bookId, contents }) => {
    const { workspaceId } = useLibraryData();
    const queryClient = useQueryClient();
    const add = useMutation(addContentMutation());
    const remove = useMutation(deleteContentMutation());
    const [draft, setDraft] = useState({ title: '', author: '', page: '' });

    const refresh = () =>
        Promise.all([queryClient.invalidateQueries({ queryKey: ['book-contents', bookId] }), queryClient.invalidateQueries({ queryKey: ['books', workspaceId] })]);

    const handleAdd = async event => {
        event.preventDefault();
        if (!draft.title.trim()) return;
        try {
            await add.mutateAsync({ bookId, position: contents.length, title: draft.title, author: draft.author, page_start: draft.page });
            setDraft({ title: '', author: '', page: '' });
            await refresh();
        } catch (error) {
            toast.error(error.message ?? 'No se pudo agregar');
        }
    };

    const handleRemove = async id => {
        await remove.mutateAsync(id);
        await refresh();
    };

    return (
        <section data-block='ContentsSection' className='flex flex-col gap-3 rounded-2xl bg-muted/25 p-4'>
            <h2 className='font-merriweather text-sm text-brand'>Sub-libros / contenido{contents.length > 0 && ` (${contents.length})`}</h2>
            {contents.length > 0 && (
                <ol className='flex flex-col'>
                    {contents.map((content, index) => (
                        <li key={content.id} className='flex items-baseline gap-3 border-b border-border/60 py-2 text-sm'>
                            <span className='w-6 shrink-0 text-right font-merriweather text-brand/40'>{index + 1}</span>
                            <span className='min-w-0 flex-1'>
                                {content.title}
                                {content.author && <span className='text-muted-foreground'> — {content.author}</span>}
                                {content.notes && <span className='block text-xs text-muted-foreground'>{content.notes}</span>}
                            </span>
                            {content.page_start && <span className='text-xs text-muted-foreground'>p. {content.page_start}</span>}
                            <Button type='button' variant='ghost' size='icon-sm' aria-label={`Quitar ${content.title}`} onClick={() => handleRemove(content.id)}>
                                <TrashIcon />
                            </Button>
                        </li>
                    ))}
                </ol>
            )}
            <form onSubmit={handleAdd} className='grid grid-cols-[1fr_auto] gap-2 sm:grid-cols-[1fr_10rem_4.5rem_auto]'>
                <Input className='col-span-2 sm:col-span-1' placeholder='Agregar sub-libro: título' value={draft.title} onChange={event => setDraft(current => ({ ...current, title: event.target.value }))} />
                <Input placeholder='Autor (opcional)' value={draft.author} onChange={event => setDraft(current => ({ ...current, author: event.target.value }))} />
                <Input type='number' inputMode='numeric' placeholder='Pág.' value={draft.page} onChange={event => setDraft(current => ({ ...current, page: event.target.value }))} />
                <Button type='submit' size='icon' aria-label='Agregar' disabled={!draft.title.trim() || add.isPending}>
                    <PlusIcon />
                </Button>
            </form>
        </section>
    );
};
