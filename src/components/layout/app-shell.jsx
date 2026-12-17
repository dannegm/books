import { useEffect, useLayoutEffect, useRef } from 'react';
import { BooksIcon, PlusIcon } from '@phosphor-icons/react';
import { Link, Outlet, useLocation, useNavigate } from '@tanstack/react-router';
import { Skeleton } from '@/ui/skeleton';
import { Button } from '@/ui/button';
import { useAuth } from '@/providers/auth-provider';
import { useWorkspace } from '@/hooks/use-workspace';
import { SidebarInset, SidebarProvider } from '@/ui/sidebar';
import { BreakpointIndicator } from '@/components/debug/breakpoint-indicator';
import { GlobalSearchProvider, SearchTrigger } from '@/components/layout/global-search';
import { AppSidebar } from '@/components/layout/app-sidebar';
import { BOTTOM_NAV_ITEMS, sectionLabel } from '@/constants/nav';
import { cn } from '@/helpers/utils';
import { CreateWorkspaceForm } from '@/components/workspace/create-workspace-form';
import { LibraryProvider } from '@/providers/library-provider';

const isActive = (item, pathname) => (item.exact ? pathname === item.to : pathname.startsWith(item.to) || Boolean(item.also?.some(prefix => pathname.startsWith(prefix))));

// Publishes the real height of the bottom nav as --bottom-nav-h so sticky action bars sit exactly above it.
// Layout effect: the value lands before the first paint, so pages sized by it don't jump once it is measured.
const useBottomNavHeight = $nav => {
    useLayoutEffect(() => {
        const node = $nav.current;
        if (!node) return;
        const publish = () => document.documentElement.style.setProperty('--bottom-nav-h', `${node.offsetHeight}px`);
        publish();
        const observer = new ResizeObserver(publish);
        observer.observe(node);
        return () => observer.disconnect();
    }, [$nav]);
};

const BottomNav = ({ pathname }) => {
    const $nav = useRef(null);
    useBottomNavHeight($nav);
    return (
    <nav ref={$nav} data-block='BottomNav' className='pb-safe ledge fixed inset-x-0 bottom-0 z-20 md:hidden'>
        <ul style={{ '--cols': `repeat(${BOTTOM_NAV_ITEMS.length}, minmax(0, 1fr))` }} className='mx-auto grid max-w-lg grid-cols-(--cols) items-end px-2 pt-1 pb-1'>
            {BOTTOM_NAV_ITEMS.map(item => {
                const active = isActive(item, pathname);
                // Centre action: a brand disc that rises above the bar (a squircle inside it while a floating action bar is on screen); the background-coloured border reads as a notch (flat, no shadow).
                if (item.primary)
                    return (
                        <li key={item.to} className='flex justify-center'>
                            <Link to={item.to} aria-label={item.label} aria-current={active ? 'page' : undefined} className='group flex flex-col items-center gap-0.5 text-[0.6875rem] font-medium text-foreground/70'>
                                <span className='-mt-6 flex size-14 items-center justify-center rounded-full border-4 border-background bg-brand text-brand-foreground transition-all group-active:scale-95 in-data-[floating-bar]:mt-0 in-data-[floating-bar]:size-10 in-data-[floating-bar]:rounded-xl in-data-[floating-bar]:border-0 [&>svg]:size-6'>
                                    <item.icon weight='bold' />
                                </span>
                                <span className={cn({ 'text-brand': active })}>{item.label}</span>
                            </Link>
                        </li>
                    );
                return (
                    <li key={item.to}>
                        <Link
                            to={item.to}
                            aria-current={active ? 'page' : undefined}
                            className={cn('group flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-[0.6875rem] font-medium text-foreground/55 transition-colors [&>svg]:size-6', { 'text-brand': active })}
                        >
                            <item.icon weight={active ? 'fill' : 'regular'} className='size-6' />
                            {item.label}
                        </Link>
                    </li>
                );
            })}
        </ul>
    </nav>
    );
};

// Sticky top bar: where you are (section) on the left; search + quick add on the right.
const TopBar = ({ pathname, view }) => (
    <div data-block='AppHeader' className='engraved sticky top-0 z-30 flex h-(--app-header-h) items-center gap-3 bg-background px-4 sm:px-6 lg:px-8'>
        <Link to='/' aria-label='Inicio' className='flex shrink-0 items-center text-brand md:hidden [&>svg]:size-6'>
            <BooksIcon weight='fill' />
        </Link>
        <span className='min-w-0 flex-1 truncate font-merriweather text-base font-bold'>{sectionLabel(pathname, view)}</span>
        <SearchTrigger compact className='sm:hidden' />
        <div className='hidden w-full max-w-xs sm:block lg:max-w-sm'>
            <SearchTrigger />
        </div>
        <Button size='sm' className='shrink-0' render={<Link to='/book/new' />} nativeButton={false}>
            <PlusIcon />
            <span className='hidden sm:inline'>Agregar</span>
        </Button>
    </div>
);

const ShellSkeleton = () => (
    <div data-block='ShellSkeleton' className='flex flex-col gap-4 p-4'>
        <Skeleton className='h-8 w-48' />
        <Skeleton className='h-40 w-full rounded-2xl' />
    </div>
);

// Auth gate + workspace gate + responsive chrome (bottom nav < lg, sidebar >= lg).
export const AppShell = () => {
    const { pathname, searchStr } = useLocation();
    const view = new URLSearchParams(searchStr).get('view');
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
                    <SidebarInset style={{ '--app-header-h': '3.5rem' }} className='pt-safe min-w-0 pb-[var(--bottom-nav-h,calc(4.5rem+env(safe-area-inset-bottom)))] md:pb-4'>
                        <TopBar pathname={pathname} view={view} />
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
