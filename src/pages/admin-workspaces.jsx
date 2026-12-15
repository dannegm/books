import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowDownIcon, ArrowUpIcon, CaretLeftIcon, CaretRightIcon, MagnifyingGlassIcon, HouseIcon, ShieldCheckIcon, TrashIcon, UsersIcon, WarningCircleIcon, XIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Skeleton } from '@/ui/skeleton';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/tooltip';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/ui/empty';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/ui/dropdown-menu';
import { StatTile } from '@/components/settings/settings-ui';
import { useAuth } from '@/providers/auth-provider';
import { useConfirm } from '@/hooks/use-confirm';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { usePageTitle } from '@/hooks/use-page-title';
import { ADMIN_PER_PAGE, adminWorkspacesQuery, deleteWorkspaceMutation, myProfileQuery } from '@/queries/workspaces';
import { resolveWorkspaceColor } from '@/helpers/workspace-color';

const SORT_OPTIONS = { created_at: 'Creada', name: 'Nombre' };

const AdminWorkspacesLoading = () => (
    <div data-block='AdminWorkspacesLoading' className='flex flex-col gap-2'>
        {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className='h-14 w-full rounded-2xl' />
        ))}
    </div>
);

const Message = ({ block, icon: Icon, tone, title, description }) => (
    <Empty data-block={block} className='rounded-2xl border border-dashed p-8'>
        <EmptyHeader>
            <EmptyMedia variant='icon' className={tone}>
                <Icon />
            </EmptyMedia>
            <EmptyTitle>{title}</EmptyTitle>
            <EmptyDescription>{description}</EmptyDescription>
        </EmptyHeader>
    </Empty>
);

export const AdminWorkspacesPage = () => {
    usePageTitle(['Bibliotecas', 'Admin']);
    const queryClient = useQueryClient();
    const confirm = useConfirm();
    const { user } = useAuth();
    const { data: profile, isPending: isProfilePending } = useQuery(myProfileQuery(user?.id, { enabled: !!user }));
    const [searchInput, setSearchInput] = useState('');
    const [page, setPage] = useState(1);
    const [sortBy, setSortBy] = useState('created_at');
    const [sortDir, setSortDir] = useState('desc');
    const search = useDebouncedValue(searchInput, 300);
    const isAdmin = !!profile?.is_super_admin;

    const { data, isPending, isError, refetch } = useQuery(adminWorkspacesQuery({ page, search, sortBy, sortDir }, { enabled: isAdmin }));
    const destroy = useMutation(
        deleteWorkspaceMutation({
            onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-workspaces'] }),
            onError: error => toast.error(error.message ?? 'No se pudo eliminar la biblioteca'),
        }),
    );

    if (isProfilePending) return <AdminWorkspacesLoading />;
    if (!isAdmin) return <Message block='AdminWorkspacesForbidden' icon={ShieldCheckIcon} tone='bg-destructive/10 text-destructive' title='Sin acceso' description='Esta sección es solo para administradores.' />;

    const handleSearch = value => {
        setSearchInput(value);
        setPage(1);
    };

    const handleSortBy = value => {
        setSortBy(value);
        setPage(1);
    };

    const handleDelete = async target => {
        const ok = await confirm({
            title: `¿Eliminar "${target.name}"?`,
            description: 'Se borra todo lo que contiene: libreros, repisas, libros y fotos. Esto no se puede deshacer.',
            confirmLabel: 'Eliminar',
            variant: 'destructive',
            confirmText: target.name || 'eliminar',
        });
        if (!ok) return;
        destroy.mutate(target.id);
    };

    const total = data?.total ?? 0;
    const totalPages = Math.max(1, Math.ceil(total / ADMIN_PER_PAGE));
    const membersOnPage = data?.rows.reduce((sum, row) => sum + (row.workspace_members?.[0]?.count ?? 0), 0) ?? 0;

    const renderRows = () => {
        if (isPending) return <AdminWorkspacesLoading />;
        if (isError) {
            return (
                <div className='flex flex-col items-center gap-2'>
                    <Message block='AdminWorkspacesError' icon={WarningCircleIcon} tone='bg-destructive/10 text-destructive' title='Error al cargar' description='Ocurrió un error al cargar las bibliotecas.' />
                    <Button variant='outline' size='sm' onClick={refetch}>
                        Reintentar
                    </Button>
                </div>
            );
        }
        if (data.rows.length === 0) return <Message block='AdminWorkspacesEmpty' icon={HouseIcon} tone='bg-brand/15 text-brand' title='Sin bibliotecas' description={search ? 'No hay resultados para tu búsqueda.' : 'Todavía no se ha creado ninguna biblioteca.'} />;
        const deleteAction = row => (
            <Tooltip>
                <TooltipTrigger render={<Button size='icon-sm' variant='ghost' aria-label='Eliminar biblioteca' disabled={destroy.isPending} onClick={() => handleDelete(row)} className='[&>svg]:size-4' />}>
                    <TrashIcon />
                </TooltipTrigger>
                <TooltipContent>Eliminar biblioteca</TooltipContent>
            </Tooltip>
        );
        const dot = row => <span className='size-3 shrink-0 rounded-full bg-(--workspace-color)' style={{ '--workspace-color': resolveWorkspaceColor(row) }} />;
        return (
            <>
                <ul className='surface-paper flex flex-col divide-y divide-border/60 overflow-hidden rounded-2xl md:hidden'>
                    {data.rows.map(row => (
                        <li key={row.id} className='flex min-h-16 items-center gap-3 px-4 py-2.5'>
                            {dot(row)}
                            <div className='min-w-0 flex-1'>
                                <p className='truncate text-sm font-medium'>{row.name}</p>
                                <p className='truncate text-xs text-muted-foreground'>Dueño: {row.profiles?.name ?? '—'}</p>
                                <p className='text-xs text-muted-foreground'>
                                    {row.workspace_members?.[0]?.count ?? 0} miembros · {new Date(row.created_at).toLocaleDateString('es-MX')}
                                </p>
                            </div>
                            {deleteAction(row)}
                        </li>
                    ))}
                </ul>
                <div className='surface-paper hidden overflow-hidden rounded-2xl md:block'>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className='pl-4'>Biblioteca</TableHead>
                                <TableHead>Dueño</TableHead>
                                <TableHead className='text-right'>Miembros</TableHead>
                                <TableHead>Creada</TableHead>
                                <TableHead className='w-12 pr-4' />
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {data.rows.map(row => (
                                <TableRow key={row.id}>
                                    <TableCell className='pl-4'>
                                        <div className='flex items-center gap-3'>
                                            {dot(row)}
                                            <span className='truncate font-medium'>{row.name}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className='text-muted-foreground'>{row.profiles?.name ?? '—'}</TableCell>
                                    <TableCell className='text-right tabular-nums'>{row.workspace_members?.[0]?.count ?? 0}</TableCell>
                                    <TableCell className='text-muted-foreground'>{new Date(row.created_at).toLocaleDateString('es-MX')}</TableCell>
                                    <TableCell className='pr-4 text-right'>{deleteAction(row)}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </>
        );
    };

    return (
        <section data-block='AdminWorkspacesPage' className='flex w-full flex-col gap-4'>
            <h1 className='sr-only'>Bibliotecas</h1>

            <div className='grid grid-cols-2 gap-2 sm:flex sm:gap-4'>
                <StatTile icon={HouseIcon} value={total} label={search ? 'resultados' : 'bibliotecas en total'} />
                <StatTile icon={UsersIcon} value={membersOnPage} label='miembros en esta página' />
            </div>

            <div className='flex items-center gap-2'>
                <div className='relative flex-1'>
                    <MagnifyingGlassIcon className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground' />
                    <Input value={searchInput} onChange={event => handleSearch(event.target.value)} placeholder='Buscar biblioteca' className='px-9' />
                    {searchInput && (
                        <button type='button' aria-label='Limpiar búsqueda' onClick={() => handleSearch('')} className='absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground [&>svg]:size-4'>
                            <XIcon />
                        </button>
                    )}
                </div>
                <DropdownMenu>
                    <DropdownMenuTrigger render={<Button variant='outline' size='sm' />}>{SORT_OPTIONS[sortBy]}</DropdownMenuTrigger>
                    <DropdownMenuContent align='end'>
                        <DropdownMenuRadioGroup value={sortBy} onValueChange={handleSortBy}>
                            {Object.entries(SORT_OPTIONS).map(([value, label]) => (
                                <DropdownMenuRadioItem key={value} value={value}>
                                    {label}
                                </DropdownMenuRadioItem>
                            ))}
                        </DropdownMenuRadioGroup>
                    </DropdownMenuContent>
                </DropdownMenu>
                <Button variant='outline' size='icon-sm' aria-label={sortDir === 'asc' ? 'Orden ascendente' : 'Orden descendente'} onClick={() => setSortDir(sortDir === 'asc' ? 'desc' : 'asc')} className='[&>svg]:size-4'>
                    {sortDir === 'asc' ? <ArrowUpIcon /> : <ArrowDownIcon />}
                </Button>
            </div>

            {renderRows()}

            <div className='flex items-center justify-between gap-2 text-sm text-muted-foreground'>
                <span>{total} en total</span>
                <div className='flex items-center gap-2'>
                    <Button size='icon-sm' variant='outline' aria-label='Página anterior' disabled={page <= 1} onClick={() => setPage(page - 1)}>
                        <CaretLeftIcon />
                    </Button>
                    <span>
                        {page} / {totalPages}
                    </span>
                    <Button size='icon-sm' variant='outline' aria-label='Página siguiente' disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                        <CaretRightIcon />
                    </Button>
                </div>
            </div>
        </section>
    );
};
