import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CaretUpDownIcon, CheckIcon, GearSixIcon, PlusIcon } from '@phosphor-icons/react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/ui/dropdown-menu';
import { ResponsiveDialog, ResponsiveDialogContent, ResponsiveDialogFooter, ResponsiveDialogHeader, ResponsiveDialogTitle } from '@/ui/responsive-dialog';
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/ui/sidebar';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Spinner } from '@/ui/spinner';
import { useAuth } from '@/providers/auth-provider';
import { useWorkspace } from '@/hooks/use-workspace';
import { createWorkspaceMutation } from '@/queries/workspaces';
import { resolveWorkspaceColor } from '@/helpers/workspace-color';
import { cn } from '@/helpers/utils';

// Colored square with the library's initial (same identity language as stuffbox's switcher).
export const WorkspaceAvatar = ({ workspace, size = 'default', className }) => (
    <span
        className={cn(
            'flex shrink-0 items-center justify-center rounded-md bg-(--workspace-color) font-merriweather font-semibold text-white',
            {
                'size-8 text-xs group-data-[collapsible=icon]:size-6 group-data-[collapsible=icon]:text-[0.65rem]': size === 'default',
                'size-6 text-xs': size === 'sm',
            },
            className,
        )}
        style={{ '--workspace-color': resolveWorkspaceColor(workspace) }}
    >
        {workspace?.name?.charAt(0)?.toUpperCase() ?? '?'}
    </span>
);

// Controlled from outside (no trigger of its own): nesting a dialog trigger inside a menu item
// races with the menu's close-on-click, so the two portaled trees stay siblings.
const CreateWorkspaceDialog = ({ open, onOpenChange }) => {
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const { setWorkspaceId } = useWorkspace();
    const [name, setName] = useState('');

    const mutation = useMutation({
        ...createWorkspaceMutation(),
        onSuccess: async workspace => {
            await queryClient.invalidateQueries({ queryKey: ['workspaces'] });
            setWorkspaceId(workspace.id);
            setName('');
            onOpenChange(false);
            navigate({ to: '/' });
            toast.success(`Biblioteca «${workspace.name}» creada`);
        },
        onError: error => toast.error(error.message ?? 'No se pudo crear la biblioteca'),
    });

    const handleSubmit = event => {
        event.preventDefault();
        if (name.trim()) mutation.mutate({ name: name.trim(), userId: user.id });
    };

    return (
        <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
            <ResponsiveDialogContent data-block='CreateWorkspaceDialog'>
                <ResponsiveDialogHeader>
                    <ResponsiveDialogTitle className='font-merriweather'>Nueva biblioteca</ResponsiveDialogTitle>
                </ResponsiveDialogHeader>
                <form id='create-workspace-form' onSubmit={handleSubmit} className='px-4 sm:px-0'>
                    <label className='flex flex-col gap-1 text-xs text-muted-foreground'>
                        Nombre
                        <Input autoFocus value={name} onChange={event => setName(event.target.value)} placeholder='Ej. Libros de casa' />
                    </label>
                </form>
                <ResponsiveDialogFooter>
                    <Button type='submit' form='create-workspace-form' disabled={mutation.isPending || !name.trim()}>
                        {mutation.isPending && <Spinner data-icon='inline-start' />}
                        Crear
                    </Button>
                </ResponsiveDialogFooter>
            </ResponsiveDialogContent>
        </ResponsiveDialog>
    );
};

export const WorkspaceSwitcher = () => {
    const navigate = useNavigate();
    const { workspace, workspaces, setWorkspaceId } = useWorkspace();
    const [createOpen, setCreateOpen] = useState(false);

    return (
        <SidebarMenu data-block='WorkspaceSwitcher'>
            <SidebarMenuItem>
                <DropdownMenu>
                    <DropdownMenuTrigger render={<SidebarMenuButton size='lg' className='group-data-[collapsible=icon]:justify-center' />}>
                        <WorkspaceAvatar workspace={workspace} />
                        <span className='truncate font-merriweather font-medium group-data-[collapsible=icon]:hidden'>{workspace?.name}</span>
                        <CaretUpDownIcon className='ml-auto text-muted-foreground group-data-[collapsible=icon]:hidden' />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className='w-64' side='bottom' align='start'>
                        <DropdownMenuGroup>
                        <DropdownMenuLabel>Bibliotecas</DropdownMenuLabel>
                        {workspaces.map(item => (
                            <DropdownMenuItem
                                key={item.id}
                                onClick={() => {
                                    setWorkspaceId(item.id);
                                    navigate({ to: '/' });
                                }}
                            >
                                <WorkspaceAvatar workspace={item} size='sm' />
                                <span className='flex-1 truncate'>{item.name}</span>
                                {item.id === workspace?.id && <CheckIcon />}
                            </DropdownMenuItem>
                        ))}
                        </DropdownMenuGroup>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => navigate({ to: '/workspace/settings' })}>
                            <span className='flex size-6 shrink-0 items-center justify-center rounded-md border border-dashed border-muted-foreground/40 text-muted-foreground'>
                                <GearSixIcon />
                            </span>
                            Ajustes de la biblioteca
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setCreateOpen(true)}>
                            <span className='flex size-6 shrink-0 items-center justify-center rounded-md border border-dashed border-muted-foreground/40 text-muted-foreground'>
                                <PlusIcon />
                            </span>
                            Nueva biblioteca
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </SidebarMenuItem>
            <CreateWorkspaceDialog open={createOpen} onOpenChange={setCreateOpen} />
        </SidebarMenu>
    );
};
