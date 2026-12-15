import { Link, useLocation } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { BuildingsIcon, ChartBarIcon, DeviceMobileIcon, GearSixIcon, ShieldCheckIcon, SlidersHorizontalIcon, UserCircleIcon, UsersIcon } from '@phosphor-icons/react';
import { PageHeader } from '@/components/layout/page-header';
import { useAuth } from '@/providers/auth-provider';
import { myProfileQuery } from '@/queries/workspaces';
import { cn } from '@/helpers/utils';

const isLibraryPath = pathname => pathname.startsWith('/workspaces') || (pathname.startsWith('/workspace/') && !pathname.startsWith('/workspace/settings'));

const SECTIONS = [
    {
        title: 'Cuenta',
        items: [
            { to: '/settings', label: 'General', icon: SlidersHorizontalIcon, match: pathname => pathname === '/settings' || pathname === '/settings/' },
            { to: '/profile', label: 'Perfil', icon: UserCircleIcon, match: pathname => pathname.startsWith('/profile') },
            { to: '/settings/device', label: 'Este dispositivo', icon: DeviceMobileIcon, match: pathname => pathname.startsWith('/settings/device') },
        ],
    },
    {
        title: 'Biblioteca',
        items: [
            { to: '/workspaces', label: 'Mis bibliotecas', icon: BuildingsIcon, match: isLibraryPath },
            { to: '/workspace/settings', label: 'Ajustes', icon: GearSixIcon, match: pathname => pathname.startsWith('/workspace/settings') },
            { to: '/collaborators', label: 'Colaboradores', icon: UsersIcon, match: pathname => pathname.startsWith('/collaborators') },
            { to: '/stats', label: 'Estadísticas', icon: ChartBarIcon, match: pathname => pathname.startsWith('/stats') },
        ],
    },
    {
        title: 'Administración',
        adminOnly: true,
        items: [{ to: '/admin', label: 'Modo admin', icon: ShieldCheckIcon, match: pathname => pathname.startsWith('/admin') }],
    },
];

const SettingsNav = () => {
    const { pathname } = useLocation();
    const { user } = useAuth();
    const { data: profile } = useQuery(myProfileQuery(user?.id, { enabled: !!user }));

    return (
        <nav data-block='SettingsNav' aria-label='Secciones de ajustes' className='sticky top-(--app-header-h) hidden h-fit flex-col gap-5 pt-2 lg:flex'>
            {SECTIONS.filter(section => !section.adminOnly || profile?.is_super_admin).map(section => (
                <div key={section.title} className='flex flex-col gap-1'>
                    <h2 className='px-3 pb-1 font-merriweather text-xs tracking-wide text-muted-foreground uppercase'>{section.title}</h2>
                    {section.items.map(item => {
                        const active = item.match(pathname);
                        return (
                            <Link
                                key={item.to}
                                to={item.to}
                                aria-current={active ? 'page' : undefined}
                                className={cn('flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors [&>svg]:size-4.5', {
                                    'bg-brand/10 font-medium text-brand': active,
                                    'text-muted-foreground hover:bg-muted/60 hover:text-foreground': !active,
                                })}
                            >
                                <item.icon weight={active ? 'fill' : 'regular'} />
                                {item.label}
                            </Link>
                        );
                    })}
                </div>
            ))}
        </nav>
    );
};

// Shared shell for every settings screen. Desktop (lg+): persistent section list on the left, content on
// the right. Mobile: just the content under a PageHeader whose back arrow climbs the breadcrumb trail
// (the /settings home is the grouped list that drills into each section). `root` swaps the header for a
// plain title, used by the /settings home itself.
export const SettingsLayout = ({ title, subtitle, trail, actions, root, wide, children, className }) => (
    <div data-block='SettingsLayout' className='mx-auto flex w-full max-w-5xl flex-col px-4 pb-6'>
        {root ? <h1 className='py-4 font-merriweather text-2xl'>{title}</h1> : <PageHeader title={title} subtitle={subtitle} trail={trail} actions={actions} />}
        <div className='lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10'>
            <SettingsNav />
            <div className={cn('flex min-w-0 flex-col gap-5', { 'lg:max-w-2xl': !wide }, className)}>{children}</div>
        </div>
    </div>
);
