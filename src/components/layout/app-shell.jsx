import { useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from '@tanstack/react-router';
import { BooksIcon } from '@phosphor-icons/react';
import { Skeleton } from '@/ui/skeleton';
import { useAuth } from '@/providers/auth-provider';
import { useWorkspace } from '@/hooks/use-workspace';
import { NAV_ITEMS } from '@/constants/nav';
import { cn } from '@/helpers/utils';
import { CreateWorkspaceForm } from '@/components/workspace/create-workspace-form';
import { LibraryProvider } from '@/providers/library-provider';

const isActive = (item, pathname) => (item.exact ? pathname === item.to : pathname.startsWith(item.to));

const BottomNav = ({ pathname }) => (
    <nav
        data-block='BottomNav'
        className='pb-safe fixed inset-x-0 bottom-0 z-20 border-t border-border/60 bg-background lg:hidden'
    >
        <ul className='mx-auto grid max-w-lg grid-cols-4'>
            {NAV_ITEMS.map(item => (
                <li key={item.to}>
                    <Link
                        to={item.to}
                        className={cn(
                            'flex flex-col items-center gap-0.5 py-2 text-xs text-muted-foreground transition-colors [&>svg]:size-6',
                            { 'text-brand': isActive(item, pathname) },
                        )}
                    >
                        <item.icon weight={isActive(item, pathname) ? 'fill' : 'regular'} />
                        {item.label}
                    </Link>
                </li>
            ))}
        </ul>
    </nav>
);

const DesktopSidebar = ({ pathname, workspaceName }) => (
    <aside
        data-block='DesktopSidebar'
        className='sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-6 border-r border-border/60 p-4 lg:flex'
    >
        <Link to='/' className='flex items-center gap-3'>
            <span className='flex-center size-9 rounded-xl bg-brand/15 text-brand [&>svg]:size-5'>
                <BooksIcon weight='duotone' />
            </span>
            <span className='min-w-0'>
                <span className='block font-merriweather text-lg leading-none'>Books</span>
                <span className='block truncate text-xs text-muted-foreground'>{workspaceName}</span>
            </span>
        </Link>
        <nav>
            <ul className='flex flex-col gap-1'>
                {NAV_ITEMS.map(item => (
                    <li key={item.to}>
                        <Link
                            to={item.to}
                            className={cn(
                                'flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-brand/5 [&>svg]:size-5',
                                { 'bg-brand/10 text-brand': isActive(item, pathname) },
                            )}
                        >
                            <item.icon weight={isActive(item, pathname) ? 'fill' : 'regular'} />
                            {item.label}
                        </Link>
                    </li>
                ))}
            </ul>
        </nav>
    </aside>
);

const ShellSkeleton = () => (
    <div data-block='ShellSkeleton' className='flex flex-col gap-4 p-4'>
        <Skeleton className='h-8 w-48' />
        <Skeleton className='h-40 w-full rounded-2xl' />
    </div>
);

// Auth gate + workspace gate + responsive chrome (bottom nav < lg, sidebar >= lg).
export const AppShell = () => {
    const { pathname } = useLocation();
    const navigate = useNavigate();
    const { user, isLoading: authLoading } = useAuth();
    const { workspace, isLoading: workspaceLoading } = useWorkspace();

    useEffect(() => {
        if (!authLoading && !user) navigate({ to: '/login', replace: true });
    }, [authLoading, user, navigate]);

    if (authLoading || !user || workspaceLoading) return <ShellSkeleton />;
    if (!workspace) return <CreateWorkspaceForm />;

    return (
        <LibraryProvider>
            <div className='flex min-h-dvh'>
                <DesktopSidebar pathname={pathname} workspaceName={workspace.name} />
                <main className='pt-safe min-w-0 flex-1 pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-6'>
                    <Outlet />
                </main>
                <BottomNav pathname={pathname} />
            </div>
        </LibraryProvider>
    );
};
