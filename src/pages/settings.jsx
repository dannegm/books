import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Link } from '@tanstack/react-router';
import { ChartBarIcon, CopyIcon, GearSixIcon, LinkSimpleIcon, UsersIcon, PlusIcon, SignOutIcon, TrashIcon, BroomIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Spinner } from '@/ui/spinner';
import { UserAvatar } from '@/ui/user-avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/ui/dropdown-menu';
import { AiIntegrationSection } from '@/components/settings/ai-integration-section';
import { CreateWorkspaceForm } from '@/components/workspace/create-workspace-form';
import { useAuth } from '@/providers/auth-provider';
import { useLibraryData } from '@/providers/library-provider';
import { useWorkspace } from '@/hooks/use-workspace';
import { useSettings } from '@/hooks/use-settings';
import { useConfirm } from '@/hooks/use-confirm';
import { usePageTitle } from '@/hooks/use-page-title';
import { myProfileQuery } from '@/queries/workspaces';
import { deleteTagMutation, updateTagMutation } from '@/queries/tags';
import { createInviteMutation, renameWorkspaceMutation } from '@/queries/workspace-admin';
import { optimizeStorage } from '@/services/uploads';
import { isBookwormsEnabled } from '@/services/bookworms';

const THEMES = { system: 'Sistema', light: 'Claro', dark: 'Oscuro' };
const KINDS = { genre: 'Género', type: 'Tipo', other: 'Otra' };

const Card = ({ title, children }) => (
    <section className='flex flex-col gap-3 rounded-2xl bg-muted/25 p-4'>
        <h2 className='font-merriweather text-sm text-brand'>{title}</h2>
        {children}
    </section>
);

const Choice = ({ value, options, onChange }) => (
    <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant='outline' size='sm' />}>{options[value]}</DropdownMenuTrigger>
        <DropdownMenuContent align='end'>
            <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
                {Object.entries(options).map(([key, label]) => (
                    <DropdownMenuRadioItem key={key} value={key}>
                        {label}
                    </DropdownMenuRadioItem>
                ))}
            </DropdownMenuRadioGroup>
        </DropdownMenuContent>
    </DropdownMenu>
);

export const SettingsPage = () => {
    usePageTitle('Ajustes');
    const queryClient = useQueryClient();
    const confirm = useConfirm();
    const { user, signOut } = useAuth();
    const { workspaceId, tags } = useLibraryData();
    const { workspace, workspaces, setWorkspaceId } = useWorkspace();
    const { data: profile } = useQuery(myProfileQuery(user?.id, { enabled: !!user }));
    const [theme, setTheme] = useSettings('theme', 'system');
    const [debug, setDebug] = useSettings('debug', false);
    const [workspaceName, setWorkspaceName] = useState(workspace?.name ?? '');
    const [inviteLink, setInviteLink] = useState(null);
    const [creating, setCreating] = useState(false);
    const [optimizing, setOptimizing] = useState(false);

    const rename = useMutation(renameWorkspaceMutation());
    const invite = useMutation(createInviteMutation());
    const updateTag = useMutation(updateTagMutation());
    const deleteTag = useMutation(deleteTagMutation());

    const isOwner = workspace?.owner_id === user?.id;
    const refreshTags = () => Promise.all([queryClient.invalidateQueries({ queryKey: ['tags', workspaceId] }), queryClient.invalidateQueries({ queryKey: ['books', workspaceId] })]);

    const handleRename = async () => {
        if (!workspaceName.trim() || workspaceName === workspace.name) return;
        await rename.mutateAsync({ id: workspace.id, name: workspaceName.trim() });
        await queryClient.invalidateQueries({ queryKey: ['workspaces'] });
        toast.success('Biblioteca renombrada');
    };

    const handleInvite = async () => {
        const token = await invite.mutateAsync({ workspaceId, userId: user.id });
        const link = `${window.location.origin}/invite/${token}`;
        setInviteLink(link);
        await navigator.clipboard?.writeText(link).catch(() => {});
        toast.success('Enlace copiado (válido 7 días, un solo uso)');
    };

    const handleDeleteTag = async tag => {
        const ok = await confirm({ title: 'Eliminar etiqueta', description: `“${tag.name}” se quita de todos los libros.`, confirmLabel: 'Eliminar', variant: 'destructive' });
        if (!ok) return;
        await deleteTag.mutateAsync(tag.id);
        await refreshTags();
    };

    const handleOptimize = async () => {
        const ok = await confirm({ title: 'Optimizar almacenamiento', description: 'Se borran del bucket (solo bajo books/) las imágenes que ningún libro usa.', confirmLabel: 'Optimizar' });
        if (!ok) return;
        setOptimizing(true);
        try {
            const { totalObjects, deletedCount } = await optimizeStorage();
            toast.success(`${deletedCount} de ${totalObjects} objetos eliminados`);
        } catch (error) {
            toast.error(error.message ?? 'No se pudo optimizar');
        } finally {
            setOptimizing(false);
        }
    };

    if (creating) return <CreateWorkspaceForm onDone={() => setCreating(false)} />;

    return (
        <section data-block='SettingsPage' className='mx-auto flex max-w-2xl flex-col gap-4 px-4 py-4'>
            <h1 className='font-merriweather text-2xl'>Ajustes</h1>

            <div className='flex items-center gap-4 rounded-2xl bg-muted/25 p-4'>
                <UserAvatar user={profile} size='lg' />
                <div className='min-w-0'>
                    <p className='truncate font-merriweather'>{profile?.name}</p>
                    <p className='truncate text-sm text-muted-foreground'>{user?.email}</p>
                </div>
            </div>

            <Card title='Apariencia'>
                <div className='flex items-center justify-between'>
                    <span className='text-sm'>Tema</span>
                    <Choice value={theme} options={THEMES} onChange={setTheme} />
                </div>
            </Card>

            <Card title='Biblioteca'>
                {workspaces.length > 1 && (
                    <div className='flex items-center justify-between'>
                        <span className='text-sm'>Biblioteca activa</span>
                        <Choice value={workspace.id} options={Object.fromEntries(workspaces.map(item => [item.id, item.name]))} onChange={setWorkspaceId} />
                    </div>
                )}
                {isOwner && (
                    <div className='flex gap-2'>
                        <Input value={workspaceName} onChange={event => setWorkspaceName(event.target.value)} onBlur={handleRename} />
                    </div>
                )}
                <div className='flex flex-wrap gap-2'>
                    <Button variant='outline' size='sm' onClick={handleInvite} disabled={invite.isPending}>
                        {invite.isPending ? <Spinner /> : <LinkSimpleIcon />} Invitar a alguien
                    </Button>
                    <Button variant='outline' size='sm' onClick={() => setCreating(true)}>
                        <PlusIcon /> Nueva biblioteca
                    </Button>
                    <Button variant='outline' size='sm' render={<Link to='/stats' />} nativeButton={false}>
                        <ChartBarIcon /> Estadísticas
                    </Button>
                    <Button variant='outline' size='sm' render={<Link to='/collaborators' />} nativeButton={false}>
                        <UsersIcon /> Colaboradores
                    </Button>
                    <Button variant='outline' size='sm' render={<Link to='/workspace/settings' />} nativeButton={false}>
                        <GearSixIcon /> Ajustes de la biblioteca
                    </Button>
                </div>
                {inviteLink && (
                    <button type='button' onClick={() => navigator.clipboard?.writeText(inviteLink)} className='flex items-center gap-2 truncate rounded-xl bg-background p-2 text-left text-xs text-muted-foreground [&>svg]:size-4 [&>svg]:shrink-0'>
                        <CopyIcon /> <span className='truncate'>{inviteLink}</span>
                    </button>
                )}
            </Card>

            <Card title='Etiquetas'>
                {tags.length === 0 && <p className='text-sm text-muted-foreground'>Aún no hay etiquetas. Se crean al editar un libro.</p>}
                <ul className='flex flex-col'>
                    {tags.map(tag => (
                        <li key={tag.id} className='flex items-center gap-2 border-b border-border/60 py-1.5'>
                            <span className='min-w-0 flex-1 truncate text-sm'>{tag.name}</span>
                            <Choice value={tag.kind} options={KINDS} onChange={kind => updateTag.mutate({ id: tag.id, patch: { kind } }, { onSuccess: refreshTags })} />
                            <Button variant='ghost' size='icon-sm' aria-label={`Eliminar ${tag.name}`} onClick={() => handleDeleteTag(tag)}>
                                <TrashIcon />
                            </Button>
                        </li>
                    ))}
                </ul>
            </Card>

            <Card title='Inteligencia artificial'>
                <AiIntegrationSection />
            </Card>

            <Card title='Integraciones'>
                <p className='text-sm text-muted-foreground'>
                    bookworms (descargas digitales y portadas): <strong>{isBookwormsEnabled() ? 'conectado' : 'sin configurar (VITE_BOOKWORMS_API_KEY)'}</strong>
                </p>
            </Card>

            {profile?.is_super_admin && (
                <Card title='Administración'>
                    <div className='flex flex-wrap gap-2'>
                        <Button variant='outline' size='sm' render={<Link to='/admin/users' />} nativeButton={false}>
                            <UsersIcon /> Usuarios
                        </Button>
                        <Button variant='outline' size='sm' render={<Link to='/admin/workspaces' />} nativeButton={false}>
                            <GearSixIcon /> Bibliotecas
                        </Button>
                    </div>
                    <Button variant='outline' size='sm' className='self-start' onClick={handleOptimize} disabled={optimizing}>
                        {optimizing ? <Spinner /> : <BroomIcon />} Optimizar almacenamiento
                    </Button>
                    <label className='flex items-center justify-between text-sm'>
                        Resaltar bloques (debug)
                        <input type='checkbox' checked={debug} onChange={event => setDebug(event.target.checked)} />
                    </label>
                </Card>
            )}

            <Button variant='destructive' onClick={signOut} className='self-start [&>svg]:size-4'>
                <SignOutIcon /> Cerrar sesión
            </Button>
        </section>
    );
};
