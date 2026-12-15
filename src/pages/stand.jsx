import { useState } from 'react';
import { Link, useNavigate, useParams } from '@tanstack/react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { DotsThreeVerticalIcon, PaletteIcon, PencilSimpleIcon, SlidersHorizontalIcon, TrashIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { ResponsiveDropdownMenu, ResponsiveDropdownMenuContent, ResponsiveDropdownMenuItem, ResponsiveDropdownMenuSeparator, ResponsiveDropdownMenuTrigger } from '@/ui/responsive-dropdown-menu';
import { homeTab } from '@/components/layout/breadcrumbs';
import { PageHeader } from '@/components/layout/page-header';
import { DisplayModeToggle } from '@/components/library/library-header';
import { StandSection } from '@/components/stands/stand-sections';
import { groupBooksByShelf } from '@/components/stands/stands-view';
import { StandFormDialog } from '@/components/stands/stand-form-dialog';
import { deleteStandMutation } from '@/queries/stands';
import { useLibraryData } from '@/providers/library-provider';
import { useConfirm } from '@/hooks/use-confirm';
import { useSettings } from '@/hooks/use-settings';
import { usePageTitle } from '@/hooks/use-page-title';

// Stand detail (/stand/$id). The visual editor lives on its own page (/stand/$id/edit) and so does the design (/stand/$id/design).
export const StandPage = () => {
    const { id } = useParams({ strict: false });
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const confirm = useConfirm();
    const { workspaceId, books, shelves, standsById, isLoading } = useLibraryData();
    const [mode, setMode] = useSettings('libraryDisplay', 'cover');
    const [renameOpen, setRenameOpen] = useState(false);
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

    return (
        <div data-block='StandPage' className='mx-auto flex max-w-5xl flex-col gap-3 px-4 pb-10'>
            <PageHeader
                trail={[homeTab('Stands', 'stands'), { label: stand.name }]}
                title={stand.name}
                subtitle={stand.description}
                actions={
                    <>
                        <DisplayModeToggle value={mode} onChange={setMode} />
                        <Button variant='outline' className='hidden h-10 rounded-xl sm:inline-flex' render={<Link to='/stand/$id/design' params={{ id }} />} nativeButton={false}>
                            <PaletteIcon /> Diseño
                        </Button>
                        <Button variant='outline' className='hidden h-10 rounded-xl sm:inline-flex' render={<Link to='/stand/$id/edit' params={{ id }} />} nativeButton={false}>
                            <SlidersHorizontalIcon /> Acomodar
                        </Button>
                        <ResponsiveDropdownMenu>
                            <ResponsiveDropdownMenuTrigger render={<Button variant='outline' size='icon' className='size-10 rounded-xl' aria-label='Más acciones' />}>
                                <DotsThreeVerticalIcon weight='bold' />
                            </ResponsiveDropdownMenuTrigger>
                            <ResponsiveDropdownMenuContent align='end'>
                                <ResponsiveDropdownMenuItem className='sm:hidden' render={<Link to='/stand/$id/edit' params={{ id }} />}>
                                    <SlidersHorizontalIcon /> Acomodar
                                </ResponsiveDropdownMenuItem>
                                <ResponsiveDropdownMenuItem className='sm:hidden' render={<Link to='/stand/$id/design' params={{ id }} />}>
                                    <PaletteIcon /> Diseño
                                </ResponsiveDropdownMenuItem>
                                <ResponsiveDropdownMenuItem onClick={() => setRenameOpen(true)}>
                                    <PencilSimpleIcon /> Renombrar
                                </ResponsiveDropdownMenuItem>
                                <ResponsiveDropdownMenuSeparator />
                                <ResponsiveDropdownMenuItem variant='destructive' onClick={handleDelete}>
                                    <TrashIcon /> Eliminar librero
                                </ResponsiveDropdownMenuItem>
                            </ResponsiveDropdownMenuContent>
                        </ResponsiveDropdownMenu>
                    </>
                }
            />
            <StandSection stand={stand} shelves={standShelves} booksByShelf={groupBooksByShelf(owned)} mode={mode} showEdit={false} />
            <StandFormDialog open={renameOpen} onOpenChange={setRenameOpen} stand={stand} />
        </div>
    );
};
