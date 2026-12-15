import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { BooksIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Spinner } from '@/ui/spinner';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/ui/empty';
import { useAuth } from '@/providers/auth-provider';
import { useSettings } from '@/hooks/use-settings';
import { createWorkspaceMutation } from '@/queries/workspaces';

// Empty state for a profile with zero workspaces: workspaces are never
// auto-created, only by this explicit action (or by claiming an invite).
export const CreateWorkspaceForm = ({ onDone }) => {
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const [, setWorkspaceId] = useSettings('workspaceId', null);
    const [name, setName] = useState('Mi biblioteca');

    const mutation = useMutation({
        ...createWorkspaceMutation(),
        onSuccess: async workspace => {
            await queryClient.invalidateQueries({ queryKey: ['workspaces'] });
            setWorkspaceId(workspace.id);
            onDone?.();
        },
        onError: error => toast.error(error.message ?? 'No se pudo crear la biblioteca'),
    });

    const handleSubmit = event => {
        event.preventDefault();
        const clean = name.trim();
        if (clean) mutation.mutate({ name: clean, userId: user.id });
    };

    return (
        <div data-block='CreateWorkspaceForm' className='flex min-h-dvh items-center justify-center p-6'>
            <Empty className='max-w-md border'>
                <EmptyHeader>
                    <EmptyMedia variant='icon'>
                        <BooksIcon />
                    </EmptyMedia>
                    <EmptyTitle className='font-merriweather'>Crea tu biblioteca</EmptyTitle>
                    <EmptyDescription>
                        Una biblioteca guarda tus libros, libreros y etiquetas. Podrás invitar a otras personas después.
                    </EmptyDescription>
                </EmptyHeader>
                <form onSubmit={handleSubmit} className='flex w-full max-w-xs flex-col gap-3'>
                    <Input value={name} onChange={event => setName(event.target.value)} className='h-11' />
                    <Button type='submit' size='lg' disabled={mutation.isPending || !name.trim()} className='h-11'>
                        {mutation.isPending ? <Spinner /> : 'Crear biblioteca'}
                    </Button>
                </form>
            </Empty>
        </div>
    );
};
