import { Breadcrumbs, HOME_CRUMB } from '@/components/layout/breadcrumbs';
import { useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { BuildingsIcon, GearIcon, ShieldCheckIcon, UsersIcon } from '@phosphor-icons/react';
import { Skeleton } from '@/ui/skeleton';
import { useIsAdmin } from '@/hooks/use-admin';
import { supabase } from '@/services/supabase';
import { usePageTitle } from '@/hooks/use-page-title';
import { cn } from '@/helpers/utils';

const adminCount = table => ({
    queryKey: ['admin-count', table],
    queryFn: async () => {
        const { count, error } = await supabase().from(table).select('*', { count: 'exact', head: true });
        if (error) throw error;
        return count ?? 0;
    },
});

const NavTab = ({ to, icon: Icon, label, count, active }) => (
    <Link
        to={to}
        className={cn('flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors [&>svg]:size-4', {
            'bg-brand/10 text-brand': active,
            'text-muted-foreground hover:bg-muted hover:text-foreground': !active,
        })}
    >
        <Icon />
        {label}
        {count != null && <span className={cn('rounded-md px-1.5 py-0.5 text-xs tabular-nums', { 'bg-brand/15': active, 'bg-muted': !active })}>{count}</span>}
    </Link>
);

// Admin mode: gate + nav only. Every table already has a requesting_user_is_admin() RLS policy, so the
// super-admin's normal client session is enough: no separate admin API, no service key.
export const AdminLayout = () => {
    usePageTitle('Admin');
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const { isAdmin, isLoading } = useIsAdmin();
    const workspaces = useQuery(adminCount('workspaces'));
    const users = useQuery(adminCount('profiles'));

    useEffect(() => {
        if (!isLoading && !isAdmin) navigate({ to: '/', replace: true });
    }, [isLoading, isAdmin, navigate]);

    if (isLoading || !isAdmin) {
        return (
            <div data-block='AdminLoading' className='mx-auto flex max-w-2xl flex-col gap-3 px-4 py-4'>
                <Skeleton className='h-16 w-full rounded-2xl' />
                <Skeleton className='h-48 w-full rounded-2xl' />
            </div>
        );
    }

    return (
        <div data-block='AdminLayout' className='mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 pt-4'>
            <Breadcrumbs trail={[HOME_CRUMB, { label: 'Ajustes', to: '/settings' }, { label: 'Modo admin' }]} />
            <div className='flex items-center gap-3 rounded-2xl bg-muted/25 p-4'>
                <span className='flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand [&>svg]:size-5'>
                    <ShieldCheckIcon weight='fill' />
                </span>
                <div className='min-w-0'>
                    <h1 className='font-merriweather text-xl leading-tight'>Admin</h1>
                    <p className='truncate text-xs text-muted-foreground'>Bibliotecas, usuarios y ajustes globales de books</p>
                </div>
            </div>
            <nav data-block='AdminNav' className='flex gap-1 overflow-x-auto'>
                <NavTab to='/admin/workspaces' icon={BuildingsIcon} label='Bibliotecas' count={workspaces.data} active={pathname.startsWith('/admin/workspaces')} />
                <NavTab to='/admin/users' icon={UsersIcon} label='Usuarios' count={users.data} active={pathname.startsWith('/admin/users')} />
                <NavTab to='/admin/settings' icon={GearIcon} label='Ajustes' active={pathname.startsWith('/admin/settings')} />
            </nav>
            <Outlet />
        </div>
    );
};
