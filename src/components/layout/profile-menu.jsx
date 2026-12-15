import { useQuery } from '@tanstack/react-query';
import { SignOutIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/tooltip';
import { UserAvatar } from '@/ui/user-avatar';
import { useAuth } from '@/providers/auth-provider';
import { myProfileQuery } from '@/queries/workspaces';

// Plain card (not a dropdown): who is signed in, one click to sign out.
export const ProfileMenu = () => {
    const { user, signOut } = useAuth();
    const { data: profile } = useQuery(myProfileQuery(user?.id, { enabled: !!user }));
    if (!profile) return null;

    return (
        <div data-block='ProfileMenu' className='flex items-center gap-2 rounded-lg bg-sidebar-accent/50 p-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:p-0'>
            <UserAvatar user={profile} className='size-8 shrink-0' />
            <div className='min-w-0 flex-1 group-data-[collapsible=icon]:hidden'>
                <p className='truncate font-merriweather text-sm font-semibold'>{profile.name}</p>
                <p className='truncate text-xs text-muted-foreground'>{profile.email}</p>
            </div>
            <Tooltip>
                <TooltipTrigger render={<Button size='icon-sm' variant='ghost' className='group-data-[collapsible=icon]:hidden' onClick={() => signOut()} />}>
                    <SignOutIcon />
                </TooltipTrigger>
                <TooltipContent side='top'>Cerrar sesión</TooltipContent>
            </Tooltip>
        </div>
    );
};
