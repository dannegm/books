import { Link, useLocation } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { BooksIcon } from '@phosphor-icons/react';
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarSeparator, SidebarTrigger } from '@/ui/sidebar';
import { WorkspaceSwitcher } from '@/components/layout/workspace-switcher';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { ProfileMenu } from '@/components/layout/profile-menu';
import { SIDEBAR_ACCOUNT, SIDEBAR_ADMIN, SIDEBAR_LIBRARY, SIDEBAR_MAIN } from '@/constants/nav';
import { useAuth } from '@/providers/auth-provider';
import { myProfileQuery } from '@/queries/workspaces';
import { cn } from '@/helpers/utils';

// Icon box shared by every row; shrinks cleanly in icon-collapsed mode.
const NavIcon = ({ icon: Icon, active }) => (
    <span
        className={cn('flex size-6 shrink-0 items-center justify-center rounded-md transition-colors', 'group-data-[collapsible=icon]:size-4 group-data-[collapsible=icon]:rounded-none group-data-[collapsible=icon]:bg-transparent', {
            'text-brand': active,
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

const NavGroup = ({ items, pathname, view, className, label }) => (
    <SidebarGroup className={cn('gap-0.5 px-2 py-1.5', className)}>
        {label && <SidebarGroupLabel className='h-6 px-2 text-[0.6875rem] font-semibold tracking-wider text-muted-foreground uppercase'>{label}</SidebarGroupLabel>}
        <SidebarMenu className='gap-0.5'>
            {items.map(item => (
                <NavItem key={item.label} item={item} active={item.match(pathname, view)} />
            ))}
        </SidebarMenu>
    </SidebarGroup>
);

// Desktop sidebar (>= md): header (brand + collapse trigger + library switcher), primary actions, "Biblioteca" group,
// admin pinned to the bottom, footer (account / theme / profile). Collapses to an icon rail. Mobile uses the bottom nav.
export const AppSidebar = () => {
    const { pathname, searchStr } = useLocation();
    const { user } = useAuth();
    const { data: profile } = useQuery(myProfileQuery(user?.id, { enabled: !!user }));
    const view = new URLSearchParams(searchStr).get('view');

    return (
        <Sidebar collapsible='icon' data-block='AppSidebar'>
            <SidebarHeader>
                <div className='flex items-center justify-between gap-2 group-data-[collapsible=icon]:justify-center'>
                    <Link to='/' className='flex min-w-0 items-center gap-2 px-2 group-data-[collapsible=icon]:hidden'>
                        <span className='flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand text-brand-foreground [&>svg]:size-4'>
                            <BooksIcon weight='fill' />
                        </span>
                        <span className='truncate font-merriweather text-base font-bold tracking-tight'>Books</span>
                    </Link>
                    <SidebarTrigger className='hidden md:flex' />
                </div>
                <WorkspaceSwitcher />
            </SidebarHeader>
            <SidebarContent>
                <NavGroup items={SIDEBAR_MAIN} pathname={pathname} view={view} />
                <NavGroup items={SIDEBAR_LIBRARY} pathname={pathname} view={view} label='Biblioteca' />
                {profile?.is_super_admin && <NavGroup items={SIDEBAR_ADMIN} pathname={pathname} view={view} label='Administración' className='mt-auto' />}
            </SidebarContent>
            <SidebarSeparator />
            <SidebarFooter>
                <SidebarMenu className='gap-0.5'>
                    {SIDEBAR_ACCOUNT.map(item => (
                        <NavItem key={item.label} item={item} active={item.match(pathname, view)} />
                    ))}
                    <SidebarMenuItem>
                        <ThemeToggle />
                    </SidebarMenuItem>
                </SidebarMenu>
                <ProfileMenu />
            </SidebarFooter>
        </Sidebar>
    );
};
