import { PageHeader } from '@/components/layout/page-header';
import { useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { BuildingsIcon, GearIcon, ShieldCheckIcon, SquaresFourIcon, UsersIcon } from '@phosphor-icons/react';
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
        className={cn('flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors [&>svg]:size-4', {
            'surface-raised text-brand': active,
            'text-muted-foreground hover:text-foreground': !active,
        })}
    >
        <Icon />
        {label}
        {count != null && <span className={cn('rounded-md px-1.5 py-0.5 text-xs tabular-nums', { 'bg-brand/15': active, 'bg-background/60': !active })}>{count}</span>}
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
            <div data-block='AdminLoading' className='mx-auto flex max-w-5xl flex-col gap-3 px-4 py-4'>
                <Skeleton className='h-16 w-full rounded-2xl' />
                <Skeleton className='h-48 w-full rounded-2xl' />
            </div>
        );
    }

    return (
        <div data-block='AdminLayout' className='mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 pb-6'>
            <PageHeader
                title='Admin'
                subtitle='Consola de books'
                leading={
                    <span className='flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand [&>svg]:size-5'>
                        <ShieldCheckIcon weight='fill' />
                    </span>
                }
                trail={[{ label: 'Ajustes', to: '/settings' }, { label: 'Modo admin' }]}
            />
            <nav data-block='AdminNav' className='surface-inset flex gap-1 overflow-x-auto rounded-xl p-1'>
                <NavTab to='/admin' icon={SquaresFourIcon} label='Resumen' active={pathname === '/admin' || pathname === '/admin/'} />
                <NavTab to='/admin/workspaces' icon={BuildingsIcon} label='Bibliotecas' count={workspaces.data} active={pathname.startsWith('/admin/workspaces')} />
                <NavTab to='/admin/users' icon={UsersIcon} label='Usuarios' count={users.data} active={pathname.startsWith('/admin/users')} />
                <NavTab to='/admin/settings' icon={GearIcon} label='Ajustes' active={pathname.startsWith('/admin/settings')} />
            </nav>
            <Outlet />
        </div>
    );
};
