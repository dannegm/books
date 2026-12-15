import { useEffect, useState } from 'react';
import { useNavigate, useParams } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { BooksIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Spinner } from '@/ui/spinner';
import { useAuth } from '@/providers/auth-provider';
import { useSettings } from '@/hooks/use-settings';
import { claimInvite, getInviteByToken } from '@/queries/workspace-admin';
import { myWorkspacesQuery } from '@/queries/workspaces';
import { inviteLinks } from '@/services/invite-links';

// /invite/$token — read-only landing first (bot-safe, no side effects); joining is an explicit tap.
export const InvitePage = () => {
    const { token } = useParams({ strict: false });
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { user, isLoading: authLoading } = useAuth();
    const [, setWorkspaceId] = useSettings('workspaceId', null);
    const [isJoining, setIsJoining] = useState(false);
    const { data: invite, isLoading } = useQuery({ queryKey: ['invite', token], queryFn: () => getInviteByToken(token), retry: false });

    const { data: workspaces } = useQuery(myWorkspacesQuery(user?.id, { enabled: !!user }));
    // A token already used by this account stays a shortcut into that library, even after the invite itself expired.
    const rememberedId = inviteLinks.get(token);
    const remembered = workspaces?.find(item => item.id === rememberedId);

    useEffect(() => {
        if (workspaces && rememberedId && !remembered) inviteLinks.remove(token);
    }, [workspaces, rememberedId, remembered, token]);

    useEffect(() => {
        if (!authLoading && !user) sessionStorage.setItem('books:after-login', `/invite/${token}`);
    }, [authLoading, user, token]);

    const handleJoin = async () => {
        if (!user) return navigate({ to: '/login' });
        setIsJoining(true);
        try {
            const workspaceId = await claimInvite(token);
            await queryClient.invalidateQueries({ queryKey: ['workspaces'] });
            if (workspaceId) {
                setWorkspaceId(workspaceId);
                inviteLinks.set(token, workspaceId);
            }
            toast.success('Te uniste a la biblioteca');
            navigate({ to: '/', replace: true });
        } catch {
            toast.error('La invitación no es válida o ya venció');
        } finally {
            setIsJoining(false);
        }
    };

    const handleOpenRemembered = () => {
        setWorkspaceId(remembered.id);
        navigate({ to: '/', replace: true });
    };

    return (
        <main data-block='InvitePage' className='flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center'>
            <span className='flex-center size-14 rounded-2xl bg-brand/15 text-brand [&>svg]:size-8'>
                <BooksIcon weight='duotone' />
            </span>
            {isLoading || authLoading ? (
                <Spinner />
            ) : remembered ? (
                <>
                    <h1 className='font-merriweather text-2xl'>Ya eres parte de “{remembered.name}”</h1>
                    <Button size='lg' onClick={handleOpenRemembered}>
                        Abrir biblioteca
                    </Button>
                </>
            ) : invite?.valid ? (
                <>
                    <h1 className='font-merriweather text-2xl'>Te invitaron a “{invite.workspace_name}”</h1>
                    <Button size='lg' onClick={handleJoin} disabled={isJoining}>
                        {isJoining && <Spinner data-icon='inline-start' />}
                        {user ? 'Unirme' : 'Entrar para unirme'}
                    </Button>
                </>
            ) : (
                <>
                    <h1 className='font-merriweather text-2xl'>Invitación no válida</h1>
                    <p className='text-sm text-muted-foreground'>El enlace venció, ya se usó o no existe.</p>
                    {user && (
                        <Button variant='outline' onClick={() => navigate({ to: '/', replace: true })}>
                            Ir a mi biblioteca
                        </Button>
                    )}
                </>
            )}
        </main>
    );
};
