import { useState } from 'react';
import { Link, useNavigate, useParams, useSearch } from '@tanstack/react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CheckIcon, DotsThreeVerticalIcon, PaletteIcon, PencilSimpleIcon, SlidersHorizontalIcon, TrashIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/ui/dropdown-menu';
import { PageHeader } from '@/components/layout/page-header';
import { DisplayModeToggle } from '@/components/library/library-header';
import { StandSection } from '@/components/stands/stand-sections';
import { StandEditor } from '@/components/stands/stand-editor';
import { StandFormDialog } from '@/components/stands/stand-form-dialog';
import { StandDesignDialog } from '@/components/stands/stand-design-dialog';
import { groupBooksByShelf } from '@/components/stands/stands-view';
import { deleteStandMutation } from '@/queries/stands';
import { useLibraryData } from '@/providers/library-provider';
import { useConfirm } from '@/hooks/use-confirm';
import { useSettings } from '@/hooks/use-settings';
import { usePageTitle } from '@/hooks/use-page-title';

// Stand detail + visual editor share this page: /stand/$id (view) and /stand/$id?edit=1 (editor).
export const StandPage = () => {
    const { id } = useParams({ strict: false });
    const { edit } = useSearch({ strict: false });
    const isEditing = Boolean(edit);
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const confirm = useConfirm();
    const { workspaceId, books, shelves, standsById, isLoading } = useLibraryData();
    const [mode, setMode] = useSettings('libraryDisplay', 'cover');
    const [renameOpen, setRenameOpen] = useState(false);
    const [designOpen, setDesignOpen] = useState(false);
    const remove = useMutation(deleteStandMutation());

    const stand = standsById.get(id);
    usePageTitle(stand?.name);

    if (!stand) {
        return (
            <div className='mx-auto max-w-3xl px-4'>
                <PageHeader title={isLoading ? 'Cargando…' : 'Librero no encontrado'} />
            </div>
        );
    }

    const standShelves = shelves.filter(shelf => shelf.stand_id === id).sort((a, b) => a.sort_order - b.sort_order);
    const owned = books.filter(book => book.status === 'owned' || book.status === 'lent');

    const handleDelete = async () => {
        const ok = await confirm({
            title: 'Eliminar librero',
            description: 'Se eliminan sus repisas; los libros pasan a “Sin ubicar”, ninguno se borra.',
            confirmLabel: 'Eliminar',
            variant: 'destructive',
            confirmText: stand.name,
        });
        if (!ok) return;
        await remove.mutateAsync(id);
        await Promise.all(['stands', 'shelves', 'books'].map(key => queryClient.invalidateQueries({ queryKey: [key, workspaceId] })));
        toast.success('Librero eliminado');
        navigate({ to: '/', search: { view: 'stands' }, replace: true });
    };

    const toggleEdit = () => navigate({ to: '/stand/$id', params: { id }, search: isEditing ? {} : { edit: 1 }, replace: true });

    return (
        <div data-block='StandPage' className='mx-auto flex max-w-5xl flex-col gap-3 px-4 pb-10'>
            <PageHeader
                title={stand.name}
                subtitle={stand.description}
                actions={
                    <>
                        <DisplayModeToggle value={mode} onChange={setMode} />
                        <Button variant='outline' size='sm' onClick={() => setDesignOpen(true)}>
                            <PaletteIcon /> Diseño
                        </Button>
                        <Button variant={isEditing ? 'default' : 'outline'} size='sm' onClick={toggleEdit}>
                            {isEditing ? <CheckIcon /> : <SlidersHorizontalIcon />}
                            {isEditing ? 'Listo' : 'Acomodar'}
                        </Button>
                        <DropdownMenu>
                            <DropdownMenuTrigger render={<Button variant='ghost' size='icon' aria-label='Más acciones' />}>
                                <DotsThreeVerticalIcon weight='bold' />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align='end'>
                                <DropdownMenuItem onClick={() => setDesignOpen(true)}>
                                    <PaletteIcon /> Diseñar librero
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => setRenameOpen(true)}>
                                    <PencilSimpleIcon /> Renombrar
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem variant='destructive' onClick={handleDelete}>
                                    <TrashIcon /> Eliminar librero
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </>
                }
            />
            {isEditing ? (
                <StandEditor stand={stand} mode={mode} />
            ) : (
                <>
                    <StandSection stand={stand} shelves={standShelves} booksByShelf={groupBooksByShelf(owned)} mode={mode} showEdit={false} />
                    <Button variant='outline' className='self-start' render={<Link to='/stand/$id' params={{ id }} search={{ edit: 1 }} />} nativeButton={false}>
                        <SlidersHorizontalIcon /> Acomodar libros
                    </Button>
                </>
            )}
            <StandFormDialog open={renameOpen} onOpenChange={setRenameOpen} stand={stand} />
            <StandDesignDialog open={designOpen} onOpenChange={setDesignOpen} stand={stand} />
        </div>
    );
};
