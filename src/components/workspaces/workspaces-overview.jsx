import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { BooksIcon, CaretRightIcon, CrownSimpleIcon, PlusIcon, UsersIcon, BuildingsIcon, RowsIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Skeleton } from '@/ui/skeleton';
import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from '@/ui/empty';
import { WorkspaceAvatar } from '@/components/layout/workspace-switcher';
import { workspaceStatsQuery } from '@/queries/workspaces';

const Chip = ({ icon: Icon, children }) => (
    <span className='flex items-center gap-1 [&>svg]:size-3.5'>
        <Icon />
        {children}
    </span>
);

// Grid of the user's libraries with live counts; each card opens its detail page.
export const WorkspacesOverview = ({ workspaces, activeId, userId }) => {
    const { data: stats, isPending } = useQuery(workspaceStatsQuery(workspaces.map(item => item.id)));

    if (workspaces.length === 0) {
        return (
            <Empty data-block='WorkspacesEmpty' className='rounded-2xl border border-dashed py-10'>
                <EmptyHeader>
                    <EmptyMedia variant='icon' className='bg-brand/15 text-brand'>
                        <BuildingsIcon />
                    </EmptyMedia>
                    <EmptyTitle>Sin bibliotecas</EmptyTitle>
                </EmptyHeader>
                <EmptyContent>
                    <Button render={<Link to='/workspace/new' />} nativeButton={false}>
                        <PlusIcon data-icon='inline-start' />
                        Nueva biblioteca
                    </Button>
                </EmptyContent>
            </Empty>
        );
    }

    return (
        <div data-block='WorkspacesOverview' className='grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3'>
            {workspaces.map(workspace => {
                const counts = stats?.[workspace.id];
                const isActive = workspace.id === activeId;
                return (
                    <Link key={workspace.id} to='/workspace/$id' params={{ id: workspace.id }} className='surface-paper-link group flex items-center gap-3 rounded-2xl p-4'>
                        <WorkspaceAvatar workspace={workspace} size='lg' />
                        <div className='min-w-0 flex-1'>
                            <div className='flex items-center gap-2'>
                                <p className='truncate font-merriweather'>{workspace.name}</p>
                                {workspace.owner_id === userId && <CrownSimpleIcon weight='fill' className='size-3.5 shrink-0 text-brand' />}
                                {isActive && <span className='shrink-0 rounded-full bg-brand/15 px-2 py-0.5 text-xs font-medium text-brand'>Activa</span>}
                            </div>
                            {isPending || !counts ? (
                                <Skeleton className='mt-1.5 h-4 w-32 rounded' />
                            ) : (
                                <div className='mt-1 flex items-center gap-3 text-xs text-muted-foreground'>
                                    <Chip icon={BooksIcon}>{counts.books}</Chip>
                                    <Chip icon={RowsIcon}>{counts.stands}</Chip>
                                    <Chip icon={UsersIcon}>{counts.members}</Chip>
                                </div>
                            )}
                        </div>
                        <CaretRightIcon className='size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5' />
                    </Link>
                );
            })}
        </div>
    );
};
