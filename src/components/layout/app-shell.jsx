import { useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from '@tanstack/react-router';
import { Skeleton } from '@/ui/skeleton';
import { useAuth } from '@/providers/auth-provider';
import { useWorkspace } from '@/hooks/use-workspace';
import { SidebarInset, SidebarProvider } from '@/ui/sidebar';
import { BreakpointIndicator } from '@/components/debug/breakpoint-indicator';
import { GlobalSearchProvider, SearchTrigger } from '@/components/layout/global-search';
import { AppSidebar } from '@/components/layout/app-sidebar';
import { BOTTOM_NAV_ITEMS } from '@/constants/nav';
import { cn } from '@/helpers/utils';
import { CreateWorkspaceForm } from '@/components/workspace/create-workspace-form';
import { LibraryProvider } from '@/providers/library-provider';

const isActive = (item, pathname) => (item.exact ? pathname === item.to : pathname.startsWith(item.to));

const BottomNav = ({ pathname }) => (
    <nav
        data-block='BottomNav'
        className='pb-safe fixed inset-x-0 bottom-0 z-20 border-t border-border/60 bg-background md:hidden'
    >
        <ul style={{ '--cols': `repeat(${BOTTOM_NAV_ITEMS.length}, minmax(0, 1fr))` }} className='mx-auto grid max-w-lg grid-cols-(--cols)'>
            {BOTTOM_NAV_ITEMS.map(item => (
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
            <GlobalSearchProvider>
                <SidebarProvider>
                    <AppSidebar />
                    <SidebarInset style={{ '--app-header-h': '3.5rem' }} className='pt-safe min-w-0 pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-6'>
                        {/* Global header: the search box is reachable from every page (pages' own sticky bars sit below it). */}
                        <div data-block='AppHeader' className='sticky top-0 z-30 flex h-(--app-header-h) items-center border-b border-border/50 bg-background/95 px-4 backdrop-blur'>
                            <div className='mx-auto w-full max-w-2xl'>
                                <SearchTrigger />
                            </div>
                        </div>
                        {/* SidebarInset is a flex column, where a `mx-auto max-w-*` child shrinks to its content: narrow while a
                            page loads, wide once it fills. Forcing every page root to w-full (max-w still caps it) keeps one width. */}
                        <div data-block='PageOutlet' className='flex min-w-0 flex-1 flex-col *:w-full'>
                            <Outlet />
                        </div>
                    </SidebarInset>
                    <BottomNav pathname={pathname} />
                </SidebarProvider>
                <BreakpointIndicator />
            </GlobalSearchProvider>
        </LibraryProvider>
    );
};
