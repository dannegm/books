import { useNavigate } from '@tanstack/react-router';
import { CaretUpDownIcon, CheckIcon, GearSixIcon, PlusIcon, SquaresFourIcon } from '@phosphor-icons/react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/ui/dropdown-menu';
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/ui/sidebar';
import { useWorkspace } from '@/hooks/use-workspace';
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
                'size-11 rounded-xl text-lg shadow-sm shadow-black/15': size === 'lg',
            },
            className,
        )}
        style={{ '--workspace-color': resolveWorkspaceColor(workspace) }}
    >
        {workspace?.name?.charAt(0)?.toUpperCase() ?? '?'}
    </span>
);

export const WorkspaceSwitcher = () => {
    const navigate = useNavigate();
    const { workspace, workspaces, setWorkspaceId } = useWorkspace();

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
                        <DropdownMenuItem onClick={() => navigate({ to: '/workspaces' })}>
                            <span className='flex size-6 shrink-0 items-center justify-center rounded-md border border-dashed border-muted-foreground/40 text-muted-foreground'>
                                <SquaresFourIcon />
                            </span>
                            Ver todas
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => navigate({ to: '/workspace/new' })}>
                            <span className='flex size-6 shrink-0 items-center justify-center rounded-md border border-dashed border-muted-foreground/40 text-muted-foreground'>
                                <PlusIcon />
                            </span>
                            Nueva biblioteca
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </SidebarMenuItem>
        </SidebarMenu>
    );
};
