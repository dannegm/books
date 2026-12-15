import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useNavigate } from '@tanstack/react-router';
import { ResponsiveDialog, ResponsiveDialogContent, ResponsiveDialogFooter, ResponsiveDialogHeader, ResponsiveDialogTitle } from '@/ui/responsive-dialog';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Spinner } from '@/ui/spinner';
import { createStandMutation, updateStandMutation } from '@/queries/stands';
import { useLibraryData } from '@/providers/library-provider';

// Create (stand = null) or rename/describe a librero. New ones start with N repisas.
export const StandFormDialog = ({ open, onOpenChange, stand = null }) => {
    const { workspaceId, stands } = useLibraryData();
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [shelfCount, setShelfCount] = useState(4);

    const create = useMutation(createStandMutation());
    const update = useMutation(updateStandMutation());
    const isPending = create.isPending || update.isPending;

    useEffect(() => {
        if (!open) return;
        setName(stand?.name ?? '');
        setDescription(stand?.description ?? '');
        setShelfCount(4);
    }, [open, stand]);

    const handleSubmit = async event => {
        event.preventDefault();
        if (!name.trim()) return;
        try {
            if (stand) {
                await update.mutateAsync({ id: stand.id, patch: { name: name.trim(), description: description.trim() || null } });
            } else {
                const { id } = await create.mutateAsync({
                    workspaceId,
                    name: name.trim(),
                    description: description.trim(),
                    sortOrder: stands.length + 1,
                    shelfCount: Math.min(20, Math.max(1, Number(shelfCount) || 1)),
                });
                navigate({ to: '/stand/$id', params: { id }, search: { edit: 1 } });
            }
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ['stands', workspaceId] }),
                queryClient.invalidateQueries({ queryKey: ['shelves', workspaceId] }),
            ]);
            onOpenChange(false);
        } catch (error) {
            toast.error(error.message ?? 'No se pudo guardar el librero');
        }
    };

    return (
        <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
            <ResponsiveDialogContent data-block='StandFormDialog'>
                <form onSubmit={handleSubmit} className='flex flex-col gap-4'>
                    <ResponsiveDialogHeader>
                        <ResponsiveDialogTitle className='font-merriweather'>{stand ? 'Editar librero' : 'Nuevo librero'}</ResponsiveDialogTitle>
                    </ResponsiveDialogHeader>
                    <div className='flex flex-col gap-3 px-4 sm:px-0'>
                        <Input autoFocus placeholder='Nombre (p. ej. Sala, Estudio)' value={name} onChange={event => setName(event.target.value)} />
                        <Input placeholder='Descripción (opcional)' value={description} onChange={event => setDescription(event.target.value)} />
                        {!stand && (
                            <label className='flex items-center justify-between gap-3 text-sm'>
                                Repisas iniciales
                                <Input className='w-20 text-center' type='number' min={1} max={20} value={shelfCount} onChange={event => setShelfCount(event.target.value)} />
                            </label>
                        )}
                    </div>
                    <ResponsiveDialogFooter>
                        <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
                            Cancelar
                        </Button>
                        <Button type='submit' disabled={isPending || !name.trim()}>
                            {isPending && <Spinner data-icon='inline-start' />}
                            Guardar
                        </Button>
                    </ResponsiveDialogFooter>
                </form>
            </ResponsiveDialogContent>
        </ResponsiveDialog>
    );
};
