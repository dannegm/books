import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Spinner } from '@/ui/spinner';
import { Field, FieldGroup, FieldLabel } from '@/ui/field';
import { PageHeader } from '@/components/layout/page-header';
import { WorkspaceAvatar } from '@/components/layout/workspace-switcher';
import { WorkspaceColorField } from '@/components/workspaces/workspace-color-field';
import { StickyActions } from '@/components/settings/settings-ui';
import { useAuth } from '@/providers/auth-provider';
import { useSettings } from '@/hooks/use-settings';
import { usePageTitle } from '@/hooks/use-page-title';
import { createWorkspaceMutation } from '@/queries/workspaces';
import { WORKSPACE_COLORS } from '@/constants/workspace-colors';

const TRAIL = [{ label: 'Ajustes', to: '/settings' }, { label: 'Bibliotecas', to: '/workspaces' }, { label: 'Nueva' }];

export const WorkspaceNewPage = () => {
    usePageTitle('Nueva biblioteca');
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { user } = useAuth();
    const [, setWorkspaceId] = useSettings('workspaceId', null);
    const [name, setName] = useState('');
    const [color, setColor] = useState(() => WORKSPACE_COLORS[Math.floor(Math.random() * WORKSPACE_COLORS.length)]);

    const create = useMutation(
        createWorkspaceMutation({
            onSuccess: async workspace => {
                await queryClient.invalidateQueries({ queryKey: ['workspaces'] });
                setWorkspaceId(workspace.id);
                toast.success(`Biblioteca «${workspace.name}» creada`);
                navigate({ to: '/' });
            },
            onError: error => toast.error(error.message ?? 'No se pudo crear la biblioteca'),
        }),
    );

    const handleSubmit = event => {
        event.preventDefault();
        const clean = name.trim();
        if (clean) create.mutate({ name: clean, userId: user.id, color });
    };

    return (
        <section data-block='WorkspaceNewPage' className='mx-auto flex w-full max-w-lg flex-col gap-5 px-4 pb-6'>
            <PageHeader title='Nueva biblioteca' trail={TRAIL} />
            <form onSubmit={handleSubmit} className='flex flex-col gap-5'>
                <div className='surface-paper flex flex-col gap-5 rounded-2xl p-4'>
                    <div className='flex items-center gap-4'>
                        <WorkspaceAvatar workspace={{ name: name || '?', color }} size='lg' className='size-16 text-2xl' />
                        <p className='min-w-0 truncate font-merriweather text-xl'>{name.trim() || 'Mi biblioteca'}</p>
                    </div>
                    <FieldGroup>
                        <Field>
                            <FieldLabel htmlFor='workspace-new-name'>Nombre</FieldLabel>
                            <Input id='workspace-new-name' autoFocus value={name} onChange={event => setName(event.target.value)} placeholder='Ej. Libros de casa' />
                        </Field>
                        <Field>
                            <FieldLabel>Color</FieldLabel>
                            <WorkspaceColorField value={color} onChange={setColor} />
                        </Field>
                    </FieldGroup>
                </div>
                <StickyActions>
                    <Button type='submit' disabled={create.isPending || !name.trim()}>
                        {create.isPending && <Spinner data-icon='inline-start' />}
                        Crear biblioteca
                    </Button>
                </StickyActions>
            </form>
        </section>
    );
};
