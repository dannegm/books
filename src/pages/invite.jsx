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

// /invite/$token — read-only landing first (bot-safe, no side effects); joining is an explicit tap.
export const InvitePage = () => {
    const { token } = useParams({ strict: false });
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { user, isLoading: authLoading } = useAuth();
    const [, setWorkspaceId] = useSettings('workspaceId', null);
    const [isJoining, setIsJoining] = useState(false);
    const { data: invite, isLoading } = useQuery({ queryKey: ['invite', token], queryFn: () => getInviteByToken(token), retry: false });

    useEffect(() => {
        if (!authLoading && !user) sessionStorage.setItem('books:after-login', `/invite/${token}`);
    }, [authLoading, user, token]);

    const handleJoin = async () => {
        if (!user) return navigate({ to: '/login' });
        setIsJoining(true);
        try {
            const workspaceId = await claimInvite(token);
            await queryClient.invalidateQueries({ queryKey: ['workspaces'] });
            if (workspaceId) setWorkspaceId(workspaceId);
            toast.success('Te uniste a la biblioteca');
            navigate({ to: '/', replace: true });
        } catch {
            toast.error('La invitación no es válida o ya venció');
        } finally {
            setIsJoining(false);
        }
    };

    return (
        <main data-block='InvitePage' className='flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center'>
            <span className='flex-center size-14 rounded-2xl bg-brand/15 text-brand [&>svg]:size-8'>
                <BooksIcon weight='duotone' />
            </span>
            {isLoading || authLoading ? (
                <Spinner />
            ) : invite?.valid ? (
                <>
                    <h1 className='font-merriweather text-2xl'>Te invitaron a “{invite.workspace_name}”</h1>
                    <p className='max-w-sm text-sm text-muted-foreground'>Compartirás los libros y libreros de esta biblioteca; tu estado de lectura sigue siendo solo tuyo.</p>
                    <Button size='lg' onClick={handleJoin} disabled={isJoining}>
                        {isJoining && <Spinner data-icon='inline-start' />}
                        {user ? 'Unirme' : 'Entrar para unirme'}
                    </Button>
                </>
            ) : (
                <>
                    <h1 className='font-merriweather text-2xl'>Invitación no válida</h1>
                    <p className='text-sm text-muted-foreground'>El enlace venció, ya se usó o no existe.</p>
                </>
            )}
        </main>
    );
};
