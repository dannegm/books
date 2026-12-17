import { SettingsLayout } from '@/components/settings/settings-layout';
import { SettingsGroup } from '@/components/settings/settings-ui';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useCopyToClipboard } from '@uidotdev/usehooks';
import { toast } from 'sonner';
import { CheckIcon, CopyIcon, CrownSimpleIcon, LinkSimpleIcon, PlusIcon, ShareNetworkIcon, SignOutIcon, TrashIcon, WarningCircleIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Spinner } from '@/ui/spinner';
import { Skeleton } from '@/ui/skeleton';
import { UserAvatar } from '@/ui/user-avatar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/tooltip';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/ui/empty';
import { Field, FieldGroup, FieldLabel } from '@/ui/field';
import { Tabs, TabsList, TabsTrigger } from '@/ui/tabs';
import { StepperInput } from '@/ui/stepper-input';
import { ResponsiveDialog, ResponsiveDialogContent, ResponsiveDialogFooter, ResponsiveDialogHeader, ResponsiveDialogTitle } from '@/ui/responsive-dialog';
import { useAuth } from '@/providers/auth-provider';
import { useWorkspace } from '@/hooks/use-workspace';
import { useConfirm } from '@/hooks/use-confirm';
import { usePageTitle } from '@/hooks/use-page-title';
import { workspaceSettingQuery } from '@/queries/workspace-settings';
import {
    createWorkspaceInviteMutation,
    deleteWorkspaceInviteMutation,
    removeWorkspaceMemberMutation,
    workspaceInvitesQuery,
    workspaceMembersQuery,
} from '@/queries/collaborators';
import { cn } from '@/helpers/utils';

const INVITE_FORM_ID = 'invite-form';
const DAY_MS = 24 * 60 * 60 * 1000;
const EXPIRY_OPTIONS = { 1: '1 día', 7: '7 días', 30: '30 días' };
const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

const IconAction = ({ label, onClick, children }) => (
    <Tooltip>
        <TooltipTrigger render={<Button size='icon-sm' variant='outline' aria-label={label} onClick={onClick} className='[&>svg]:size-4' />}>{children}</TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
    </Tooltip>
);

const CollaboratorsLoading = () => (
    <div data-block='CollaboratorsLoading' className='mx-auto flex w-full max-w-lg flex-col gap-4 p-4'>
        <Skeleton className='h-24 w-full rounded-2xl' />
        <Skeleton className='h-16 w-full rounded-2xl' />
        <Skeleton className='h-16 w-full rounded-2xl' />
    </div>
);

const CollaboratorsError = ({ onRetry }) => (
    <Empty data-block='CollaboratorsError' className='mx-auto max-w-lg p-8'>
        <EmptyHeader>
            <EmptyMedia variant='icon' className='bg-destructive/10 text-destructive'>
                <WarningCircleIcon />
            </EmptyMedia>
            <EmptyTitle>No se pudo cargar</EmptyTitle>
            <EmptyDescription>Ocurrió un error al cargar los colaboradores.</EmptyDescription>
        </EmptyHeader>
        <Button variant='outline' size='sm' onClick={onRetry}>
            Reintentar
        </Button>
    </Empty>
);

const InviteDialog = ({ workspaceId, invitedBy, open, onOpenChange }) => {
    const queryClient = useQueryClient();
    const [maxUses, setMaxUses] = useState(10);
    const [expiryDays, setExpiryDays] = useState('7');

    const create = useMutation(
        createWorkspaceInviteMutation({
            onSuccess: () => {
                queryClient.invalidateQueries({ queryKey: ['workspace-invites', workspaceId] });
                onOpenChange(false);
                toast.success('Invitación creada');
            },
            onError: error => toast.error(error.message ?? 'No se pudo crear la invitación'),
        }),
    );

    const handleOpenChange = next => {
        if (next) {
            setMaxUses(10);
            setExpiryDays('7');
        }
        onOpenChange(next);
    };

    const handleSubmit = event => {
        event.preventDefault();
        const expiresAt = new Date(Date.now() + Number(expiryDays) * DAY_MS).toISOString();
        create.mutate({ workspaceId, invitedBy, maxUses: Math.max(1, maxUses || 1), expiresAt });
    };

    return (
        <ResponsiveDialog open={open} onOpenChange={handleOpenChange}>
            <ResponsiveDialogContent data-block='InviteDialog'>
                <ResponsiveDialogHeader>
                    <ResponsiveDialogTitle>Generar enlace de invitación</ResponsiveDialogTitle>
                </ResponsiveDialogHeader>
                <form id={INVITE_FORM_ID} onSubmit={handleSubmit} className='px-4 sm:px-0'>
                    <FieldGroup>
                        <Field>
                            <FieldLabel>Usos máximos</FieldLabel>
                            <StepperInput value={maxUses} onChange={setMaxUses} min={1} max={100} className='h-11 w-full' />
                        </Field>
                        <Field>
                            <FieldLabel>Expira en</FieldLabel>
                            <Tabs value={expiryDays} onValueChange={setExpiryDays}>
                                <TabsList className='h-11 w-full'>
                                    {Object.entries(EXPIRY_OPTIONS).map(([value, label]) => (
                                        <TabsTrigger key={value} value={value}>
                                            {label}
                                        </TabsTrigger>
                                    ))}
                                </TabsList>
                            </Tabs>
                        </Field>
                    </FieldGroup>
                </form>
                <ResponsiveDialogFooter>
                    <Button type='submit' form={INVITE_FORM_ID} disabled={create.isPending}>
                        {create.isPending && <Spinner data-icon='inline-start' />}
                        Generar
                    </Button>
                </ResponsiveDialogFooter>
            </ResponsiveDialogContent>
        </ResponsiveDialog>
    );
};

const InviteRow = ({ invite, canDelete, onDelete }) => {
    const [copied, setCopied] = useState(false);
    const [, copyToClipboard] = useCopyToClipboard();
    const link = `${window.location.origin}/invite/${invite.token}`;
    const isExpired = new Date(invite.expires_at) < new Date();
    const isExhausted = invite.uses_count >= invite.max_uses;
    const status = (() => {
        if (isExpired) return 'expirada';
        if (isExhausted) return 'agotada';
        return `expira ${new Date(invite.expires_at).toLocaleDateString('es-MX')}`;
    })();

    const handleShare = () => navigator.share({ title: 'Invitación a Books', url: link }).catch(() => {});

    const handleCopy = () => {
        copyToClipboard(link);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div data-block='InviteRow' className='flex flex-col gap-3 p-4'>
            <div className='flex items-center gap-3'>
                <span className='flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand/15 text-brand [&>svg]:size-4'>
                    <LinkSimpleIcon />
                </span>
                <div className='min-w-0 flex-1'>
                    <p className='truncate font-mono text-xs'>{link}</p>
                    <p className='truncate text-xs text-muted-foreground'>
                        {invite.uses_count}/{invite.max_uses} usos · {status}
                    </p>
                </div>
            </div>
            <div className='flex items-center gap-2'>
                <Button size='sm' onClick={handleCopy} className={cn('[&>svg]:size-4', { 'flex-1': canDelete, 'w-full': !canDelete })}>
                    {copied ? <CheckIcon /> : <CopyIcon />}
                    {copied ? 'Copiado' : 'Copiar enlace'}
                </Button>
                {canShare && !isExpired && !isExhausted && (
                    <IconAction label='Compartir' onClick={handleShare}>
                        <ShareNetworkIcon />
                    </IconAction>
                )}
                {canDelete && (
                    <IconAction label='Eliminar invitación' onClick={() => onDelete(invite.id)}>
                        <TrashIcon />
                    </IconAction>
                )}
            </div>
        </div>
    );
};

const MemberRow = ({ member, isOwnerRow, isSelf, canRemove, onRemove }) => {
    const profile = member.profiles;
    return (
        <div data-block='MemberRow' className='flex min-h-16 items-center gap-3 px-4 py-2.5 text-sm'>
            <UserAvatar user={profile} className='size-9' />
            <div className='min-w-0 flex-1'>
                <p className='truncate font-medium'>
                    {profile?.name}
                    {isSelf && <span className='text-muted-foreground'> (tú)</span>}
                </p>
                <p className='truncate text-xs text-muted-foreground'>
                    {profile?.email}
                    {member.joined_at && <span className='max-sm:hidden'> · desde {new Date(member.joined_at).toLocaleDateString('es-MX', { month: 'short', year: 'numeric' })}</span>}
                </p>
            </div>
            {isOwnerRow && (
                <span className='flex shrink-0 items-center gap-1 rounded-full bg-brand/15 px-2 py-0.5 text-xs font-medium text-brand [&>svg]:size-3'>
                    <CrownSimpleIcon weight='fill' />
                    <span className='hidden sm:inline'>Dueño</span>
                </span>
            )}
            {!isOwnerRow && <span className='hidden shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground sm:inline'>Colaborador</span>}
            {canRemove && (
                <IconAction label={isSelf ? 'Salir de la biblioteca' : 'Quitar colaborador'} onClick={onRemove}>
                    {isSelf ? <SignOutIcon /> : <TrashIcon />}
                </IconAction>
            )}
        </div>
    );
};

export const CollaboratorsPage = () => {
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const confirm = useConfirm();
    const { user } = useAuth();
    const { workspace, isLoading: isWorkspaceLoading } = useWorkspace();
    const [inviteOpen, setInviteOpen] = useState(false);
    usePageTitle(['Colaboradores', workspace?.name]);

    const members = useQuery(workspaceMembersQuery(workspace?.id));
    const invites = useQuery(workspaceInvitesQuery(workspace?.id));
    const collaboration = useQuery(workspaceSettingQuery(workspace?.id, 'collaborationSettings'));

    const removeMember = useMutation(
        removeWorkspaceMemberMutation({
            onSuccess: async removedUserId => {
                queryClient.invalidateQueries({ queryKey: ['workspace-members', workspace?.id] });
                if (removedUserId !== user.id) return;
                // The user left: refresh the workspace list so nothing keeps
                // pointing at the library they no longer belong to.
                await queryClient.invalidateQueries({ queryKey: ['workspaces'] });
                navigate({ to: '/' });
            },
            onError: error => toast.error(error.message ?? 'No se pudo quitar al colaborador'),
        }),
    );

    const deleteInvite = useMutation(
        deleteWorkspaceInviteMutation({
            onSuccess: () => queryClient.invalidateQueries({ queryKey: ['workspace-invites', workspace?.id] }),
            onError: error => toast.error(error.message ?? 'No se pudo eliminar la invitación'),
        }),
    );

    const handleRemoveMember = async member => {
        const isSelf = member.user_id === user?.id;
        const ok = await confirm({
            title: isSelf ? '¿Salir de esta biblioteca?' : `¿Quitar a ${member.profiles?.name} de esta biblioteca?`,
            confirmLabel: isSelf ? 'Salir' : 'Quitar',
            variant: 'destructive',
            confirmText: isSelf ? 'eliminar' : member.profiles?.name,
        });
        if (!ok) return;
        removeMember.mutate({ workspaceId: workspace.id, userId: member.user_id });
    };

    const handleDeleteInvite = async inviteId => {
        const ok = await confirm({
            title: '¿Eliminar esta invitación?',
            description: 'El enlace deja de funcionar de inmediato.',
            confirmLabel: 'Eliminar',
            variant: 'destructive',
            confirmText: 'eliminar',
        });
        if (!ok) return;
        deleteInvite.mutate(inviteId);
    };

    const isError = members.isError || invites.isError || collaboration.isError;
    if (isError) return <CollaboratorsError onRetry={() => [members, invites, collaboration].forEach(query => query.refetch())} />;
    if (isWorkspaceLoading || !user || !workspace || members.isPending || invites.isPending || collaboration.isPending) return <CollaboratorsLoading />;

    const isOwner = workspace.owner_id === user.id;
    // The owner always can; a member only when the owner enabled the toggle.
    // RLS enforces both regardless of what the UI shows.
    const canInvite = isOwner || !!collaboration.data?.allowMemberInvites;
    const canRemoveOthers = isOwner || !!collaboration.data?.allowMemberRemove;

    return (
        <SettingsLayout
            title='Colaboradores'
            subtitle={`${workspace.name} · ${members.data.length}`}
            trail={[{ label: 'Ajustes', to: '/settings' }, { label: 'Colaboradores' }]}
            actions={
                canInvite && (
                    <Button size='sm' className='shrink-0 [&>svg]:size-4' onClick={() => setInviteOpen(true)}>
                        <PlusIcon /> Invitar
                    </Button>
                )
            }
        >
            <div data-block='CollaboratorsPage' className='contents'>
                <SettingsGroup title={`Miembros · ${members.data.length}`}>
                    {members.data.map(member => {
                        const isOwnerRow = member.user_id === workspace.owner_id;
                        const isSelf = member.user_id === user.id;
                        // The owner is never removable, not even by themselves:
                        // they leave a library only by deleting it.
                        const canRemove = !isOwnerRow && (isSelf || canRemoveOthers);
                        return <MemberRow key={member.user_id} member={member} isOwnerRow={isOwnerRow} isSelf={isSelf} canRemove={canRemove} onRemove={() => handleRemoveMember(member)} />;
                    })}
                </SettingsGroup>

                {canInvite && (
                    <>
                        {invites.data.length === 0 ? (
                            <SettingsGroup title='Invitaciones'>
                                <Empty data-block='InvitesEmpty' className='py-8'>
                                    <EmptyHeader>
                                        <EmptyMedia variant='icon' className='bg-brand/15 text-brand'>
                                            <LinkSimpleIcon />
                                        </EmptyMedia>
                                        <EmptyTitle>Sin invitaciones activas</EmptyTitle>
                                    </EmptyHeader>
                                    <Button size='sm' variant='outline' onClick={() => setInviteOpen(true)} className='[&>svg]:size-4'>
                                        <PlusIcon /> Generar enlace
                                    </Button>
                                </Empty>
                            </SettingsGroup>
                        ) : (
                            <SettingsGroup title={`Invitaciones · ${invites.data.length}`}>
                                {invites.data.map(invite => (
                                    <InviteRow key={invite.id} invite={invite} canDelete={isOwner} onDelete={handleDeleteInvite} />
                                ))}
                            </SettingsGroup>
                        )}
                        <InviteDialog workspaceId={workspace.id} invitedBy={user.id} open={inviteOpen} onOpenChange={setInviteOpen} />
                    </>
                )}
            </div>
        </SettingsLayout>
    );
};
