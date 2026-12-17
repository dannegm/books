import { useMutation, useQueryClient } from '@tanstack/react-query';
import { TrashIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/ui/dropdown-menu';
import { deleteTagMutation, updateTagMutation } from '@/queries/tags';
import { useLibraryData } from '@/providers/library-provider';
import { useConfirm } from '@/hooks/use-confirm';

const KINDS = { genre: 'Género', type: 'Tipo', other: 'Otra' };

// Workspace-level tag management (rename-free: kind + delete). Tags themselves are created while editing a book.
export const TagsManager = () => {
    const queryClient = useQueryClient();
    const confirm = useConfirm();
    const { workspaceId, tags } = useLibraryData();
    const update = useMutation(updateTagMutation());
    const remove = useMutation(deleteTagMutation());
    const refresh = () => Promise.all([queryClient.invalidateQueries({ queryKey: ['tags', workspaceId] }), queryClient.invalidateQueries({ queryKey: ['books', workspaceId] })]);

    const handleDelete = async tag => {
        const ok = await confirm({ title: 'Eliminar etiqueta', description: `“${tag.name}” se quita de todos los libros.`, confirmLabel: 'Eliminar', variant: 'destructive', confirmText: tag.name });
        if (!ok) return;
        await remove.mutateAsync(tag.id);
        await refresh();
    };

    if (tags.length === 0) return <p className='text-sm text-muted-foreground'>Aún no hay etiquetas. Se crean al editar un libro.</p>;
    return (
        <ul data-block='TagsManager' className='flex flex-col'>
            {tags.map(tag => (
                <li key={tag.id} className='flex items-center gap-2 border-b border-border/60 py-1.5'>
                    <span className='min-w-0 flex-1 truncate text-sm'>{tag.name}</span>
                    <DropdownMenu>
                        <DropdownMenuTrigger render={<Button variant='outline' size='sm' />}>{KINDS[tag.kind]}</DropdownMenuTrigger>
                        <DropdownMenuContent align='end'>
                            <DropdownMenuRadioGroup value={tag.kind} onValueChange={kind => update.mutate({ id: tag.id, patch: { kind } }, { onSuccess: refresh })}>
                                {Object.entries(KINDS).map(([key, label]) => (
                                    <DropdownMenuRadioItem key={key} value={key}>
                                        {label}
                                    </DropdownMenuRadioItem>
                                ))}
                            </DropdownMenuRadioGroup>
                        </DropdownMenuContent>
                    </DropdownMenu>
                    <Button variant='ghost' size='icon-sm' aria-label={`Eliminar ${tag.name}`} onClick={() => handleDelete(tag)}>
                        <TrashIcon />
                    </Button>
                </li>
            ))}
        </ul>
    );
};
