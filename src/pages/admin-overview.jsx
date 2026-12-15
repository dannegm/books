import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { BooksIcon, BuildingsIcon, CaretRightIcon, LinkSimpleIcon, RowsIcon, UsersIcon, WarningCircleIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Skeleton } from '@/ui/skeleton';
import { UserAvatar } from '@/ui/user-avatar';
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from '@/ui/empty';
import { SettingsGroup, StatTile } from '@/components/settings/settings-ui';
import { WorkspaceAvatar } from '@/components/layout/workspace-switcher';
import { usePageTitle } from '@/hooks/use-page-title';
import { adminOverviewQuery } from '@/queries/workspace-admin';

const AdminOverviewLoading = () => (
    <div data-block='AdminOverviewLoading' className='flex flex-col gap-4'>
        <div className='grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5'>
            {Array.from({ length: 5 }).map((_, index) => (
                <Skeleton key={index} className='h-16 rounded-2xl' />
            ))}
        </div>
        <Skeleton className='h-48 w-full rounded-2xl' />
    </div>
);

const RecentRow = ({ to, children }) => (
    <Link to={to} className='flex min-h-14 items-center gap-3 px-4 py-2.5 text-sm transition-colors hover:bg-brand/5'>
        {children}
        <CaretRightIcon className='size-4 shrink-0 text-muted-foreground' />
    </Link>
);

export const AdminOverviewPage = () => {
    usePageTitle(['Resumen', 'Admin']);
    const { data, isPending, isError, refetch } = useQuery(adminOverviewQuery());

    if (isPending) return <AdminOverviewLoading />;
    if (isError) {
        return (
            <Empty data-block='AdminOverviewError' className='rounded-2xl border border-dashed p-8'>
                <EmptyHeader>
                    <EmptyMedia variant='icon' className='bg-destructive/10 text-destructive'>
                        <WarningCircleIcon />
                    </EmptyMedia>
                    <EmptyTitle>No se pudo cargar</EmptyTitle>
                </EmptyHeader>
                <Button variant='outline' size='sm' onClick={refetch}>
                    Reintentar
                </Button>
            </Empty>
        );
    }

    const { counts, recentUsers, recentWorkspaces } = data;
    return (
        <div data-block='AdminOverviewPage' className='flex flex-col gap-5'>
            <div className='grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5'>
                <StatTile icon={UsersIcon} value={counts.users} label='usuarios' />
                <StatTile icon={BuildingsIcon} value={counts.workspaces} label='bibliotecas' />
                <StatTile icon={BooksIcon} value={counts.books} label='libros' />
                <StatTile icon={RowsIcon} value={counts.stands} label='libreros' />
                <StatTile icon={LinkSimpleIcon} value={counts.invites} label='invitaciones vigentes' />
            </div>

            <div className='grid gap-5 lg:grid-cols-2 lg:items-start'>
            <SettingsGroup title='Usuarios recientes'>
                {recentUsers.map(row => (
                    <RecentRow key={row.uuid} to='/admin/users'>
                        <UserAvatar user={row} className='size-9' />
                        <span className='min-w-0 flex-1'>
                            <span className='block truncate font-medium'>{row.name}</span>
                            <span className='block truncate text-xs text-muted-foreground'>{row.email}</span>
                        </span>
                        <span className='shrink-0 text-xs text-muted-foreground'>{new Date(row.created_at).toLocaleDateString('es-MX')}</span>
                    </RecentRow>
                ))}
            </SettingsGroup>

            <SettingsGroup title='Bibliotecas recientes'>
                {recentWorkspaces.map(row => (
                    <RecentRow key={row.id} to='/admin/workspaces'>
                        <WorkspaceAvatar workspace={row} size='sm' className='size-9 rounded-lg' />
                        <span className='min-w-0 flex-1'>
                            <span className='block truncate font-medium'>{row.name}</span>
                            <span className='block truncate text-xs text-muted-foreground'>
                                {row.profiles?.name ?? '—'} · {row.workspace_members?.[0]?.count ?? 0} miembros
                            </span>
                        </span>
                        <span className='shrink-0 text-xs text-muted-foreground'>{new Date(row.created_at).toLocaleDateString('es-MX')}</span>
                    </RecentRow>
                ))}
            </SettingsGroup>
            </div>
        </div>
    );
};
