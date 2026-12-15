import { useNavigate } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { BuildingsIcon, CaretUpDownIcon, GearSixIcon, ShieldCheckIcon, SignOutIcon, UserCircleIcon } from '@phosphor-icons/react';
import { ResponsiveDropdownMenu, ResponsiveDropdownMenuContent, ResponsiveDropdownMenuItem, ResponsiveDropdownMenuSeparator, ResponsiveDropdownMenuTrigger } from '@/ui/responsive-dropdown-menu';
import { UserAvatar } from '@/ui/user-avatar';
import { useAuth } from '@/providers/auth-provider';
import { myProfileQuery } from '@/queries/workspaces';

// Who is signed in: the card opens a menu (profile, settings, libraries, admin, sign out).
export const ProfileMenu = () => {
    const navigate = useNavigate();
    const { user, signOut } = useAuth();
    const { data: profile } = useQuery(myProfileQuery(user?.id, { enabled: !!user }));
    if (!profile) return null;

    return (
        <div data-block='ProfileMenu'>
            <ResponsiveDropdownMenu>
                <ResponsiveDropdownMenuTrigger render={<button type='button' className='flex w-full items-center gap-2 rounded-lg bg-sidebar-accent/50 p-2 text-left transition-colors hover:bg-sidebar-accent group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:p-0' />}>
                    <UserAvatar user={profile} className='size-8 shrink-0' />
                    <span className='min-w-0 flex-1 group-data-[collapsible=icon]:hidden'>
                        <span className='block truncate font-merriweather text-sm font-semibold'>{profile.name}</span>
                        <span className='block truncate text-xs text-muted-foreground'>{profile.email}</span>
                    </span>
                    <CaretUpDownIcon className='size-4 shrink-0 text-muted-foreground group-data-[collapsible=icon]:hidden' />
                </ResponsiveDropdownMenuTrigger>
                <ResponsiveDropdownMenuContent side='top' align='start' className='w-64'>
                    <ResponsiveDropdownMenuItem onClick={() => navigate({ to: '/profile' })}>
                        <UserCircleIcon /> Perfil
                    </ResponsiveDropdownMenuItem>
                    <ResponsiveDropdownMenuItem onClick={() => navigate({ to: '/settings' })}>
                        <GearSixIcon /> Ajustes
                    </ResponsiveDropdownMenuItem>
                    <ResponsiveDropdownMenuItem onClick={() => navigate({ to: '/workspaces' })}>
                        <BuildingsIcon /> Bibliotecas
                    </ResponsiveDropdownMenuItem>
                    {profile.is_super_admin && (
                        <ResponsiveDropdownMenuItem onClick={() => navigate({ to: '/admin' })}>
                            <ShieldCheckIcon /> Modo admin
                        </ResponsiveDropdownMenuItem>
                    )}
                    <ResponsiveDropdownMenuSeparator />
                    <ResponsiveDropdownMenuItem variant='destructive' onClick={() => signOut()}>
                        <SignOutIcon /> Cerrar sesión
                    </ResponsiveDropdownMenuItem>
                </ResponsiveDropdownMenuContent>
            </ResponsiveDropdownMenu>
        </div>
    );
};
