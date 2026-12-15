import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { BuildingsIcon, CaretRightIcon, ChartBarIcon, DeviceMobileIcon, GearSixIcon, PaletteIcon, PlugsConnectedIcon, ShieldCheckIcon, SignOutIcon, SquaresFourIcon, UsersIcon } from '@phosphor-icons/react';
import { Tabs, TabsList, TabsTrigger } from '@/ui/tabs';
import { UserAvatar } from '@/ui/user-avatar';
import { SettingsGroup, SettingsRow } from '@/components/settings/settings-ui';
import { ThemeSegmented } from '@/components/settings/theme-segmented';
import { WorkspaceAvatar } from '@/components/layout/workspace-switcher';
import { useAuth } from '@/providers/auth-provider';
import { useWorkspace } from '@/hooks/use-workspace';
import { useSettings } from '@/hooks/use-settings';
import { usePageTitle } from '@/hooks/use-page-title';
import { myProfileQuery } from '@/queries/workspaces';
import { isBookwormsEnabled } from '@/services/bookworms';
import { cn } from '@/helpers/utils';

const DISPLAY_OPTIONS = [
    { value: 'cover', label: 'Portada' },
    { value: 'list', label: 'Lista' },
    { value: 'spine', label: 'Espina' },
];

// Settings home: who you are, then grouped rows. Each group is one scope (account, this library,
// this device, app-wide); anything bigger opens its own page.
export const SettingsPage = () => {
    usePageTitle('Ajustes');
    const { user, signOut } = useAuth();
    const { workspace, workspaces } = useWorkspace();
    const { data: profile } = useQuery(myProfileQuery(user?.id, { enabled: !!user }));
    const [display, setDisplay] = useSettings('libraryDisplay', 'cover');
    const bookworms = isBookwormsEnabled();

    return (
        <section data-block='SettingsPage' className='mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-4'>
            <h1 className='font-merriweather text-2xl'>Ajustes</h1>

            <Link to='/profile' data-block='SettingsProfileCard' className='surface-paper-link flex items-center gap-4 rounded-2xl p-4'>
                <UserAvatar user={profile} size='lg' className='size-14 shadow-md shadow-black/10' />
                <div className='min-w-0 flex-1'>
                    <p className='truncate font-merriweather text-lg leading-tight'>{profile?.name}</p>
                    <p className='truncate text-sm text-muted-foreground'>{profile?.email ?? user?.email}</p>
                </div>
                <CaretRightIcon className='size-4 shrink-0 text-muted-foreground' />
            </Link>

            <SettingsGroup title='Apariencia'>
                <SettingsRow icon={PaletteIcon} label='Tema' trailing={<ThemeSegmented />} />
                <SettingsRow
                    icon={SquaresFourIcon}
                    label='Vista de libros'
                    trailing={
                        <Tabs value={display} onValueChange={setDisplay}>
                            <TabsList className='h-9'>
                                {DISPLAY_OPTIONS.map(option => (
                                    <TabsTrigger key={option.value} value={option.value} className='px-2.5'>
                                        {option.label}
                                    </TabsTrigger>
                                ))}
                            </TabsList>
                        </Tabs>
                    }
                />
            </SettingsGroup>

            <SettingsGroup title='Biblioteca'>
                <Link to='/workspaces' className='flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-sm transition-colors hover:bg-brand/5'>
                    <WorkspaceAvatar workspace={workspace} size='lg' />
                    <span className='min-w-0 flex-1'>
                        <span className='block truncate font-merriweather'>{workspace?.name}</span>
                        <span className='block truncate text-xs text-muted-foreground'>{workspaces.length === 1 ? '1 biblioteca' : `${workspaces.length} bibliotecas`}</span>
                    </span>
                    <CaretRightIcon className='size-4 shrink-0 text-muted-foreground' />
                </Link>
                <SettingsRow icon={GearSixIcon} label='Ajustes de la biblioteca' to='/workspace/settings' />
                <SettingsRow icon={UsersIcon} label='Colaboradores' to='/collaborators' />
                <SettingsRow icon={ChartBarIcon} label='Estadísticas' to='/stats' />
            </SettingsGroup>

            <SettingsGroup title='Este dispositivo'>
                <SettingsRow icon={DeviceMobileIcon} label='Dispositivo, IA y caché' to='/settings/device' />
            </SettingsGroup>

            <SettingsGroup title='Integraciones'>
                <SettingsRow
                    icon={PlugsConnectedIcon}
                    label='bookworms'
                    hint='Portadas y copias digitales'
                    trailing={
                        <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', { 'bg-brand/15 text-brand': bookworms, 'bg-muted text-muted-foreground': !bookworms })}>
                            {bookworms ? 'Conectado' : 'Sin configurar'}
                        </span>
                    }
                />
            </SettingsGroup>

            {profile?.is_super_admin && (
                <SettingsGroup title='Administración'>
                    <SettingsRow icon={ShieldCheckIcon} label='Modo admin' hint='Usuarios, bibliotecas y mantenimiento' to='/admin' />
                    <SettingsRow icon={BuildingsIcon} label='Todas las bibliotecas' to='/admin/workspaces' />
                </SettingsGroup>
            )}

            <SettingsGroup>
                <SettingsRow icon={SignOutIcon} label='Cerrar sesión' tone='destructive' onClick={() => signOut()} />
            </SettingsGroup>
        </section>
    );
};
