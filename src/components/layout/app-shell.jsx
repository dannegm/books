import { useEffect } from 'react';
import { BooksIcon } from '@phosphor-icons/react';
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

const isActive = (item, pathname) => (item.exact ? pathname === item.to : pathname.startsWith(item.to) || Boolean(item.also?.some(prefix => pathname.startsWith(prefix))));

const BottomNav = ({ pathname }) => (
    <nav data-block='BottomNav' className='pb-safe ledge fixed inset-x-0 bottom-0 z-20 md:hidden'>
        <ul style={{ '--cols': `repeat(${BOTTOM_NAV_ITEMS.length}, minmax(0, 1fr))` }} className='mx-auto grid max-w-lg grid-cols-(--cols) px-2 pt-1.5 pb-1'>
            {BOTTOM_NAV_ITEMS.map(item => {
                const active = isActive(item, pathname);
                return (
                    <li key={item.to}>
                        <Link
                            to={item.to}
                            aria-current={active ? 'page' : undefined}
                            className={cn('group flex flex-col items-center gap-0.5 rounded-xl py-1 text-[0.6875rem] font-medium text-foreground/55 transition-colors [&>svg]:size-6', { 'text-brand': active })}
                        >
                            <span
                                className={cn('flex h-7 w-12 items-center justify-center rounded-full border border-transparent transition-all', {
                                    'surface-raised border-border': active,
                                })}
                            >
                                <item.icon weight={active ? 'fill' : 'regular'} className='size-5' />
                            </span>
                            {item.label}
                        </Link>
                    </li>
                );
            })}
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
                        <div data-block='AppHeader' className='engraved sticky top-0 z-30 flex h-(--app-header-h) items-center gap-3 bg-background/90 px-4 backdrop-blur-md'>
                            <Link to='/' aria-label='Inicio' className='flex shrink-0 items-center text-brand md:hidden [&>svg]:size-6'>
                                <BooksIcon weight='duotone' />
                            </Link>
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
