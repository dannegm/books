import { Link, useLocation } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { BooksIcon } from '@phosphor-icons/react';
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarSeparator, SidebarTrigger, useSidebar } from '@/ui/sidebar';
import { SearchTrigger } from '@/components/layout/global-search';
import { WorkspaceSwitcher } from '@/components/layout/workspace-switcher';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { ProfileMenu } from '@/components/layout/profile-menu';
import { SIDEBAR_ADMIN, SIDEBAR_LIBRARY, SIDEBAR_MAIN } from '@/constants/nav';
import { useAuth } from '@/providers/auth-provider';
import { myProfileQuery } from '@/queries/workspaces';
import { cn } from '@/helpers/utils';

// Icon box shared by every row; shrinks cleanly in icon-collapsed mode.
const NavIcon = ({ icon: Icon, active }) => (
    <span
        className={cn('flex size-6 shrink-0 items-center justify-center rounded-md transition-colors', 'group-data-[collapsible=icon]:size-4 group-data-[collapsible=icon]:rounded-none group-data-[collapsible=icon]:bg-transparent', {
            'bg-brand/15 text-brand': active,
        })}
    >
        <Icon weight={active ? 'fill' : 'regular'} />
    </span>
);

const NavItem = ({ item, active, className }) => (
    <SidebarMenuItem>
        <SidebarMenuButton tooltip={item.label} isActive={active} className={className} render={<Link to={item.to} search={item.search} />}>
            <NavIcon icon={item.icon} active={active} />
            <span>{item.label}</span>
        </SidebarMenuButton>
    </SidebarMenuItem>
);

const NavGroup = ({ items, pathname, view, className }) => (
    <SidebarGroup className={className}>
        <SidebarMenu>
            {items.map(item => (
                <NavItem key={item.label} item={item} active={item.match(pathname, view)} />
            ))}
        </SidebarMenu>
    </SidebarGroup>
);

// Desktop sidebar (>= md). Same structure as stuffbox's: header (name + collapse trigger + library
// switcher), grouped nav, admin pinned at the bottom, footer (theme + profile). Mobile uses the bottom nav.
export const AppSidebar = () => {
    const { pathname, searchStr } = useLocation();
    const { user } = useAuth();
    const { data: profile } = useQuery(myProfileQuery(user?.id, { enabled: !!user }));
    const view = new URLSearchParams(searchStr).get('view');
    const { state, isMobile } = useSidebar();
    const collapsed = state === 'collapsed' && !isMobile;

    return (
        <Sidebar collapsible='icon' data-block='AppSidebar'>
            <SidebarHeader>
                <div className='flex items-center justify-between gap-2 group-data-[collapsible=icon]:justify-center'>
                    <Link to='/' className='flex min-w-0 items-center gap-2 px-2 group-data-[collapsible=icon]:hidden'>
                        <BooksIcon weight='duotone' className='size-5 shrink-0 text-brand' />
                        <span className='truncate font-merriweather text-sm font-semibold'>Books</span>
                    </Link>
                    <SidebarTrigger className='hidden md:flex' />
                </div>
                <WorkspaceSwitcher />
            </SidebarHeader>
            <SidebarContent>
                <SidebarGroup className='pb-0'>{collapsed ? <SearchTrigger compact className='mx-auto' /> : <SearchTrigger />}</SidebarGroup>
                <NavGroup items={SIDEBAR_MAIN} pathname={pathname} view={view} />
                <SidebarSeparator />
                <NavGroup items={SIDEBAR_LIBRARY} pathname={pathname} view={view} />
                {profile?.is_super_admin && <NavGroup items={SIDEBAR_ADMIN} pathname={pathname} view={view} className='mt-auto' />}
            </SidebarContent>
            <SidebarSeparator />
            <SidebarFooter>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <ThemeToggle />
                    </SidebarMenuItem>
                </SidebarMenu>
                <ProfileMenu />
            </SidebarFooter>
        </Sidebar>
    );
};
