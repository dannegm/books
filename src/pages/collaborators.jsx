import { Breadcrumbs, HOME_CRUMB } from '@/components/layout/breadcrumbs';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useCopyToClipboard } from '@uidotdev/usehooks';
import { toast } from 'sonner';
import { CheckIcon, CopyIcon, CrownSimpleIcon, LinkSimpleIcon, PlusIcon, SignOutIcon, TrashIcon, WarningCircleIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Spinner } from '@/ui/spinner';
import { Skeleton } from '@/ui/skeleton';
import { UserAvatar } from '@/ui/user-avatar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/tooltip';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/ui/empty';
import { Field, FieldGroup, FieldLabel } from '@/ui/field';
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/ui/dropdown-menu';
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

const SectionTitle = ({ children }) => <h2 className='text-xs font-medium tracking-wide text-muted-foreground uppercase'>{children}</h2>;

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
    const [maxUses, setMaxUses] = useState('10');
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
            setMaxUses('10');
            setExpiryDays('7');
        }
        onOpenChange(next);
    };

    const handleSubmit = event => {
        event.preventDefault();
        const expiresAt = new Date(Date.now() + Number(expiryDays) * DAY_MS).toISOString();
        create.mutate({ workspaceId, invitedBy, maxUses: Math.max(1, Number(maxUses) || 1), expiresAt });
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
                            <FieldLabel htmlFor='invite-max-uses'>Usos máximos</FieldLabel>
                            <Input id='invite-max-uses' type='number' inputMode='numeric' min={1} value={maxUses} onChange={event => setMaxUses(event.target.value)} />
                        </Field>
                        <Field>
                            <FieldLabel>Expira en</FieldLabel>
                            <DropdownMenu>
                                <DropdownMenuTrigger render={<Button type='button' variant='outline' className='justify-start' />}>{EXPIRY_OPTIONS[expiryDays]}</DropdownMenuTrigger>
                                <DropdownMenuContent align='start'>
                                    <DropdownMenuRadioGroup value={expiryDays} onValueChange={setExpiryDays}>
                                        {Object.entries(EXPIRY_OPTIONS).map(([value, label]) => (
                                            <DropdownMenuRadioItem key={value} value={value}>
                                                {label}
                                            </DropdownMenuRadioItem>
                                        ))}
                                    </DropdownMenuRadioGroup>
                                </DropdownMenuContent>
                            </DropdownMenu>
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

    const handleCopy = () => {
        copyToClipboard(link);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div data-block='InviteRow' className='flex flex-col gap-3 rounded-2xl bg-muted/25 p-3'>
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
        <div data-block='MemberRow' className='flex items-center gap-3 rounded-2xl bg-muted/25 p-3 text-sm'>
            <UserAvatar user={profile} className='size-9' />
            <div className='min-w-0 flex-1'>
                <p className='truncate font-medium'>
                    {profile?.name}
                    {isSelf && <span className='text-muted-foreground'> (tú)</span>}
                </p>
                <p className='truncate text-xs text-muted-foreground'>{profile?.email}</p>
            </div>
            {isOwnerRow && (
                <span className='flex shrink-0 items-center gap-1 rounded-full bg-brand/15 px-2 py-0.5 text-xs font-medium text-brand [&>svg]:size-3'>
                    <CrownSimpleIcon weight='fill' />
                    <span className='hidden sm:inline'>Dueño</span>
                </span>
            )}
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
        <section data-block='CollaboratorsPage' className='mx-auto flex w-full max-w-lg flex-col gap-4 p-4'>
            <Breadcrumbs trail={[HOME_CRUMB, { label: 'Ajustes', to: '/settings' }, { label: 'Colaboradores' }]} />
            <div className='flex items-start justify-between gap-2'>
                <div className='min-w-0'>
                    <p className='text-xs font-medium tracking-wide text-muted-foreground uppercase'>Colaboradores</p>
                    <h1 className='truncate font-merriweather text-2xl'>{workspace.name}</h1>
                    <p className='text-sm text-muted-foreground'>{members.data.length} en esta biblioteca</p>
                </div>
                {canInvite && (
                    <Button size='sm' variant='outline' className='shrink-0 [&>svg]:size-4' onClick={() => setInviteOpen(true)}>
                        <PlusIcon /> Invitar
                    </Button>
                )}
            </div>

            <div className='flex flex-col gap-2'>
                <SectionTitle>Miembros</SectionTitle>
                {members.data.map(member => {
                    const isOwnerRow = member.user_id === workspace.owner_id;
                    const isSelf = member.user_id === user.id;
                    // The owner is never removable, not even by themselves:
                    // they leave a library only by deleting it.
                    const canRemove = !isOwnerRow && (isSelf || canRemoveOthers);
                    return <MemberRow key={member.user_id} member={member} isOwnerRow={isOwnerRow} isSelf={isSelf} canRemove={canRemove} onRemove={() => handleRemoveMember(member)} />;
                })}
            </div>

            {canInvite && (
                <div className='flex flex-col gap-2'>
                    <SectionTitle>Invitaciones</SectionTitle>
                    {invites.data.length === 0 ? (
                        <Empty data-block='InvitesEmpty' className='rounded-2xl border border-dashed py-8'>
                            <EmptyHeader>
                                <EmptyMedia variant='icon' className='bg-brand/15 text-brand'>
                                    <LinkSimpleIcon />
                                </EmptyMedia>
                                <EmptyTitle>Sin invitaciones activas</EmptyTitle>
                                <EmptyDescription>Genera un enlace para invitar a alguien a esta biblioteca.</EmptyDescription>
                            </EmptyHeader>
                        </Empty>
                    ) : (
                        invites.data.map(invite => <InviteRow key={invite.id} invite={invite} canDelete={isOwner} onDelete={handleDeleteInvite} />)
                    )}
                    <InviteDialog workspaceId={workspace.id} invitedBy={user.id} open={inviteOpen} onOpenChange={setInviteOpen} />
                </div>
            )}
        </section>
    );
};
