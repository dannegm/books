import { useNavigate, useParams } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { BooksIcon, CheckCircleIcon, CrownSimpleIcon, GearSixIcon, RowsIcon, UsersIcon, WarningCircleIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Skeleton } from '@/ui/skeleton';
import { AvatarGroup, AvatarGroupCount } from '@/ui/avatar';
import { UserAvatar } from '@/ui/user-avatar';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/ui/empty';
import { PageHeader } from '@/components/layout/page-header';
import { WorkspaceAvatar } from '@/components/layout/workspace-switcher';
import { SettingsGroup, SettingsRow, StatTile } from '@/components/settings/settings-ui';
import { useAuth } from '@/providers/auth-provider';
import { useWorkspace } from '@/hooks/use-workspace';
import { usePageTitle } from '@/hooks/use-page-title';
import { workspaceQuery, workspaceStatsQuery } from '@/queries/workspaces';
import { workspaceMembersQuery } from '@/queries/collaborators';

const WorkspaceDetailLoading = () => (
    <div data-block='WorkspaceDetailLoading' className='mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-4'>
        <Skeleton className='h-10 w-48 rounded-lg' />
        <Skeleton className='h-32 w-full rounded-2xl' />
        <Skeleton className='h-20 w-full rounded-2xl' />
    </div>
);

const WorkspaceDetailError = () => (
    <Empty data-block='WorkspaceDetailError' className='mx-auto max-w-lg p-8'>
        <EmptyHeader>
            <EmptyMedia variant='icon' className='bg-destructive/10 text-destructive'>
                <WarningCircleIcon />
            </EmptyMedia>
            <EmptyTitle>Biblioteca no disponible</EmptyTitle>
            <EmptyDescription>No existe o ya no tienes acceso.</EmptyDescription>
        </EmptyHeader>
    </Empty>
);

// One library: identity, counts, who is in it and shortcuts. Settings and collaborators operate on the
// ACTIVE library, so the shortcuts activate this one first.
export const WorkspaceDetailPage = () => {
    const { id } = useParams({ strict: false });
    const navigate = useNavigate();
    const { user } = useAuth();
    const { workspace: active, setWorkspaceId } = useWorkspace();
    const workspace = useQuery(workspaceQuery(id));
    const members = useQuery(workspaceMembersQuery(id));
    const stats = useQuery(workspaceStatsQuery([id]));
    usePageTitle([workspace.data?.name, 'Bibliotecas']);

    if (workspace.isError) return <WorkspaceDetailError />;
    if (workspace.isPending || !user) return <WorkspaceDetailLoading />;

    const data = workspace.data;
    const counts = stats.data?.[id];
    const isActive = active?.id === id;
    const isOwner = data.owner_id === user.id;
    const owner = members.data?.find(member => member.user_id === data.owner_id)?.profiles;
    const go = to => {
        setWorkspaceId(id);
        navigate({ to });
    };

    return (
        <section data-block='WorkspaceDetailPage' className='mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 pb-6'>
            <PageHeader title={data.name} trail={[{ label: 'Ajustes', to: '/settings' }, { label: 'Bibliotecas', to: '/workspaces' }, { label: data.name }]} />

            <div className='surface-paper flex flex-col gap-4 rounded-2xl p-4'>
                <div className='flex items-center gap-4'>
                    <WorkspaceAvatar workspace={data} size='lg' className='size-16 text-2xl' />
                    <div className='min-w-0 flex-1'>
                        <h2 className='truncate font-merriweather text-xl leading-tight'>{data.name}</h2>
                        <p className='flex items-center gap-1.5 truncate text-xs text-muted-foreground [&>svg]:size-3.5 [&>svg]:text-brand'>
                            {isOwner && <CrownSimpleIcon weight='fill' />}
                            {isOwner ? 'Eres el dueño' : owner?.name ? `Dueño: ${owner.name}` : ''}
                            {' · '}desde {new Date(data.created_at).toLocaleDateString('es-MX', { month: 'short', year: 'numeric' })}
                        </p>
                    </div>
                </div>
                {isActive ? (
                    <span className='flex items-center gap-1.5 self-start rounded-full bg-brand/15 px-3 py-1 text-xs font-medium text-brand [&>svg]:size-4'>
                        <CheckCircleIcon weight='fill' />
                        Biblioteca activa
                    </span>
                ) : (
                    <Button className='self-start' onClick={() => go('/')}>
                        Abrir esta biblioteca
                    </Button>
                )}
            </div>

            <div className='grid grid-cols-3 gap-2'>
                <StatTile icon={BooksIcon} value={counts?.books ?? '–'} label='libros' />
                <StatTile icon={RowsIcon} value={counts?.stands ?? '–'} label='libreros' />
                <StatTile icon={UsersIcon} value={counts?.members ?? members.data?.length ?? '–'} label='personas' />
            </div>

            {!!members.data?.length && (
                <div className='surface-paper flex items-center justify-between gap-3 rounded-2xl p-4'>
                    <AvatarGroup>
                        {members.data.slice(0, 6).map(member => (
                            <UserAvatar key={member.user_id} user={member.profiles} />
                        ))}
                        {members.data.length > 6 && <AvatarGroupCount>+{members.data.length - 6}</AvatarGroupCount>}
                    </AvatarGroup>
                    <Button variant='outline' size='sm' onClick={() => go('/collaborators')}>
                        Colaboradores
                    </Button>
                </div>
            )}

            <SettingsGroup>
                <SettingsRow icon={GearSixIcon} label='Ajustes de la biblioteca' onClick={() => go('/workspace/settings')} />
            </SettingsGroup>
        </section>
    );
};
