import { PageHeader } from '@/components/layout/page-header';
import { WorkspaceAvatar } from '@/components/layout/workspace-switcher';
import { WorkspaceColorField } from '@/components/workspaces/workspace-color-field';
import { StickyActions } from '@/components/settings/settings-ui';
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { SignOutIcon, TrashIcon, WarningCircleIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Spinner } from '@/ui/spinner';
import { Skeleton } from '@/ui/skeleton';
import { Switch } from '@/ui/switch';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/ui/empty';
import { Field, FieldContent, FieldGroup, FieldLabel } from '@/ui/field';
import { useAuth } from '@/providers/auth-provider';
import { useWorkspace } from '@/hooks/use-workspace';
import { useConfirm } from '@/hooks/use-confirm';
import { usePageTitle } from '@/hooks/use-page-title';
import { deleteWorkspaceMutation, updateWorkspaceMutation } from '@/queries/workspaces';
import { DECK_FILTER_KEY, setWorkspaceSettingMutation, workspaceSettingQuery } from '@/queries/workspace-settings';
import { removeWorkspaceMemberMutation } from '@/queries/collaborators';
import { DeckFilter } from '@/components/deck/deck-filter';
import { resolveWorkspaceColor } from '@/helpers/workspace-color';

const COLLABORATION_KEY = 'collaborationSettings';
const DEFAULT_COLLABORATION = { allowMemberInvites: false, allowMemberRemove: false, allowMemberEditSettings: false };

const TOGGLES = [
    {
        key: 'allowMemberInvites',
        label: 'Colaboradores pueden invitar',
    },
    {
        key: 'allowMemberRemove',
        label: 'Colaboradores pueden quitar colaboradores',
    },
    {
        key: 'allowMemberEditSettings',
        label: 'Colaboradores pueden modificar ajustes',
    },
];

const SectionCard = ({ title, children }) => (
    <section className='flex flex-col gap-2'>
        <h2 className='px-1 font-merriweather text-xs tracking-wide text-muted-foreground uppercase'>{title}</h2>
        <div className='surface-paper flex flex-col gap-4 rounded-2xl p-4'>{children}</div>
    </section>
);

const DangerZone = ({ block, description, children }) => (
    <div data-block={block} className='flex flex-col items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4'>
        <div>
            <h2 className='font-merriweather text-xs tracking-wide text-destructive uppercase'>Zona de riesgo</h2>
            <p className='mt-1 text-sm text-muted-foreground'>{description}</p>
        </div>
        {children}
    </div>
);

const WorkspaceSettingsLoading = () => (
    <div data-block='WorkspaceSettingsLoading' className='mx-auto flex w-full max-w-lg flex-col gap-4 p-4'>
        <Skeleton className='h-10 w-48 rounded-lg' />
        <Skeleton className='h-28 w-full rounded-2xl' />
        <Skeleton className='h-48 w-full rounded-2xl' />
    </div>
);

const WorkspaceSettingsError = ({ onRetry }) => (
    <Empty data-block='WorkspaceSettingsError' className='mx-auto max-w-lg p-8'>
        <EmptyHeader>
            <EmptyMedia variant='icon' className='bg-destructive/10 text-destructive'>
                <WarningCircleIcon />
            </EmptyMedia>
            <EmptyTitle>No se pudo cargar</EmptyTitle>
            <EmptyDescription>Ocurrió un error al cargar los ajustes de la biblioteca.</EmptyDescription>
        </EmptyHeader>
        <Button variant='outline' size='sm' onClick={onRetry}>
            Reintentar
        </Button>
    </Empty>
);

export const WorkspaceSettingsPage = () => {
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const confirm = useConfirm();
    const { user } = useAuth();
    const { workspace, isLoading: isWorkspaceLoading } = useWorkspace();
    usePageTitle(['Ajustes de la biblioteca', workspace?.name]);

    const collaboration = useQuery(workspaceSettingQuery(workspace?.id, COLLABORATION_KEY));
    const [name, setName] = useState('');
    const [color, setColor] = useState(null);
    const [flags, setFlags] = useState(DEFAULT_COLLABORATION);

    useEffect(() => {
        if (workspace) {
            setName(workspace.name);
            setColor(resolveWorkspaceColor(workspace));
        }
    }, [workspace]);

    useEffect(() => {
        if (collaboration.isPending) return;
        setFlags({ ...DEFAULT_COLLABORATION, ...(collaboration.data ?? {}) });
    }, [collaboration.isPending, collaboration.data]);

    const refreshWorkspaces = () => queryClient.invalidateQueries({ queryKey: ['workspaces'] });
    const onError = fallback => error => toast.error(error.message ?? fallback);

    const saveWorkspace = useMutation(updateWorkspaceMutation({ onError: onError('No se pudo guardar') }));
    const saveCollaboration = useMutation(
        setWorkspaceSettingMutation({
            onSuccess: () => queryClient.invalidateQueries({ queryKey: ['workspace-setting', workspace?.id, COLLABORATION_KEY] }),
            onError: onError('No se pudieron guardar los permisos'),
        }),
    );
    const deckDefault = useQuery(workspaceSettingQuery(workspace?.id, DECK_FILTER_KEY));
    const saveDeckDefault = useMutation(
        setWorkspaceSettingMutation({
            onSuccess: () => queryClient.invalidateQueries({ queryKey: ['workspace-setting', workspace?.id, DECK_FILTER_KEY] }),
            onError: onError('No se pudo guardar'),
        }),
    );
    const leaveWorkspace = useMutation(
        removeWorkspaceMemberMutation({
            onSuccess: async () => {
                // Refresh first, otherwise the stale list still contains the
                // library just left and the app bounces back into it.
                await refreshWorkspaces();
                navigate({ to: '/' });
            },
            onError: onError('No se pudo salir de la biblioteca'),
        }),
    );
    const deleteWorkspace = useMutation(
        deleteWorkspaceMutation({
            onSuccess: async () => {
                await refreshWorkspaces();
                navigate({ to: '/' });
            },
            onError: onError('No se pudo eliminar la biblioteca'),
        }),
    );

    if (collaboration.isError) return <WorkspaceSettingsError onRetry={collaboration.refetch} />;
    if (isWorkspaceLoading || !user || !workspace || collaboration.isPending) return <WorkspaceSettingsLoading />;

    const isOwner = workspace.owner_id === user.id;
    // The owner always can; a member only when the owner enabled it. The
    // collaboration section and the delete action stay owner-only.
    const canEditGeneral = isOwner || !!collaboration.data?.allowMemberEditSettings;
    const isSaving = saveWorkspace.isPending || saveCollaboration.isPending;
    const savedFlags = { ...DEFAULT_COLLABORATION, ...(collaboration.data ?? {}) };
    const dirty = name.trim() !== workspace.name || color !== resolveWorkspaceColor(workspace) || (isOwner && TOGGLES.some(toggle => flags[toggle.key] !== savedFlags[toggle.key]));

    const handleSubmit = async event => {
        event.preventDefault();
        const trimmed = name.trim();
        if (!trimmed || !canEditGeneral) return;
        try {
            if (trimmed !== workspace.name || color !== resolveWorkspaceColor(workspace)) await saveWorkspace.mutateAsync({ id: workspace.id, name: trimmed, color });
            // RLS only lets the owner write this key.
            if (isOwner) await saveCollaboration.mutateAsync({ workspaceId: workspace.id, key: COLLABORATION_KEY, value: flags });
            await refreshWorkspaces();
            toast.success('Ajustes guardados');
        } catch {
            // Each mutation already surfaced its own error toast.
        }
    };

    const handleLeave = async () => {
        const ok = await confirm({
            title: '¿Salir de esta biblioteca?',
            description: 'Perderás el acceso a esta biblioteca y a todo lo que contiene.',
            confirmLabel: 'Salir',
            variant: 'destructive',
            confirmText: 'eliminar',
        });
        if (!ok) return;
        leaveWorkspace.mutate({ workspaceId: workspace.id, userId: user.id });
    };

    const handleDelete = async () => {
        const ok = await confirm({
            title: `¿Eliminar "${workspace.name}"?`,
            description: 'Se borra todo lo que contiene: libreros, repisas, libros, etiquetas y fotos. Esto no se puede deshacer.',
            confirmLabel: 'Eliminar',
            variant: 'destructive',
            confirmText: workspace.name,
        });
        if (!ok) return;
        deleteWorkspace.mutate(workspace.id);
    };

    return (
        <section data-block='WorkspaceSettingsPage' className='mx-auto flex w-full max-w-lg flex-col gap-5 px-4 pb-6'>
            <PageHeader title='Ajustes de la biblioteca' subtitle={workspace.name} trail={[{ label: 'Ajustes', to: '/settings' }, { label: 'Bibliotecas', to: '/workspaces' }, { label: workspace.name, to: '/workspace/$id', params: { id: workspace.id } }, { label: 'Ajustes' }]} />

            <form onSubmit={handleSubmit} className='flex flex-col gap-4'>
                <SectionCard title='General'>
                    <FieldGroup>
                        <div className='flex items-center gap-3'>
                            <WorkspaceAvatar workspace={{ name: name || '?', color }} size='lg' />
                            <Field className='flex-1'>
                                <FieldLabel htmlFor='workspace-settings-name' className='sr-only'>Nombre</FieldLabel>
                                <Input id='workspace-settings-name' value={name} onChange={event => setName(event.target.value)} disabled={!canEditGeneral} className='font-merriweather' />
                            </Field>
                        </div>
                        <Field>
                            <FieldLabel>Color</FieldLabel>
                            <WorkspaceColorField value={color} onChange={setColor} disabled={!canEditGeneral} />
                        </Field>
                    </FieldGroup>
                    {!canEditGeneral && <p className='text-xs text-muted-foreground'>Solo el dueño puede modificar estos ajustes.</p>}
                </SectionCard>

                <SectionCard title='Calificar (baraja)'>
                    <Field>
                        <FieldLabel>Filtro por defecto al calificar</FieldLabel>
                        <div className={canEditGeneral ? '' : 'pointer-events-none opacity-60'}>
                            <DeckFilter value={deckDefault.data ?? null} onChange={value => saveDeckDefault.mutate({ workspaceId: workspace.id, key: DECK_FILTER_KEY, value })} />
                        </div>
                    </Field>
                </SectionCard>

                {isOwner && (
                    <SectionCard title='Colaboración'>
                        <FieldGroup>
                            {TOGGLES.map(toggle => (
                                <Field key={toggle.key} orientation='horizontal'>
                                    <FieldContent>
                                        <FieldLabel htmlFor={`workspace-settings-${toggle.key}`}>{toggle.label}</FieldLabel>
                                    </FieldContent>
                                    <Switch id={`workspace-settings-${toggle.key}`} checked={flags[toggle.key]} onCheckedChange={checked => setFlags(current => ({ ...current, [toggle.key]: checked }))} />
                                </Field>
                            ))}
                        </FieldGroup>
                    </SectionCard>
                )}

                {dirty && canEditGeneral && (
                    <StickyActions>
                        <Button type='submit' disabled={isSaving || !name.trim()}>
                            {isSaving && <Spinner data-icon='inline-start' />}
                            Guardar
                        </Button>
                    </StickyActions>
                )}
            </form>

            {!isOwner && (
                <DangerZone block='LeaveWorkspaceCard' description='Pierdes el acceso a esta biblioteca.'>
                    <Button type='button' variant='destructive' disabled={leaveWorkspace.isPending} onClick={handleLeave} className='[&>svg]:size-4'>
                        {leaveWorkspace.isPending ? <Spinner /> : <SignOutIcon />} Salir de la biblioteca
                    </Button>
                </DangerZone>
            )}

            {isOwner && (
                <DangerZone block='DeleteWorkspaceCard' description='Borra libreros, libros, etiquetas y fotos. No se puede deshacer.'>
                    <Button type='button' variant='destructive' disabled={deleteWorkspace.isPending} onClick={handleDelete} className='[&>svg]:size-4'>
                        {deleteWorkspace.isPending ? <Spinner /> : <TrashIcon />} Eliminar biblioteca
                    </Button>
                </DangerZone>
            )}
        </section>
    );
};
