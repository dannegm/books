import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowDownIcon, ArrowUpIcon, CaretLeftIcon, CaretRightIcon, MagnifyingGlassIcon, ShieldCheckIcon, UsersIcon, WarningCircleIcon, XIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Skeleton } from '@/ui/skeleton';
import { UserAvatar } from '@/ui/user-avatar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/tooltip';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/ui/empty';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/ui/dropdown-menu';
import { StatTile } from '@/components/settings/settings-ui';
import { useAuth } from '@/providers/auth-provider';
import { useConfirm } from '@/hooks/use-confirm';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { usePageTitle } from '@/hooks/use-page-title';
import { ADMIN_PER_PAGE, adminUsersQuery, myProfileQuery, setSuperAdminMutation } from '@/queries/workspaces';
import { cn } from '@/helpers/utils';

const SORT_OPTIONS = { created_at: 'Creado', name: 'Nombre' };

const AdminUsersLoading = () => (
    <div data-block='AdminUsersLoading' className='flex flex-col gap-2'>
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

export const AdminUsersPage = () => {
    usePageTitle(['Usuarios', 'Admin']);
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

    const { data, isPending, isError, refetch } = useQuery(adminUsersQuery({ page, search, sortBy, sortDir }, { enabled: isAdmin }));
    const toggleAdmin = useMutation(
        setSuperAdminMutation({
            onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-users'] }),
            onError: error => toast.error(error.message ?? 'No se pudo actualizar el permiso'),
        }),
    );

    if (isProfilePending) return <AdminUsersLoading />;
    if (!isAdmin) return <Message block='AdminUsersForbidden' icon={ShieldCheckIcon} tone='bg-destructive/10 text-destructive' title='Sin acceso' description='Esta sección es solo para administradores.' />;

    const handleSearch = value => {
        setSearchInput(value);
        setPage(1);
    };

    const handleSortBy = value => {
        setSortBy(value);
        setPage(1);
    };

    const handleToggleAdmin = async target => {
        const next = !target.is_super_admin;
        const ok = await confirm({
            title: next ? `¿Hacer admin a "${target.name}"?` : `¿Quitarle admin a "${target.name}"?`,
            confirmLabel: next ? 'Hacer admin' : 'Quitar admin',
        });
        if (!ok) return;
        toggleAdmin.mutate({ id: target.uuid, isSuperAdmin: next });
    };

    const total = data?.total ?? 0;
    const totalPages = Math.max(1, Math.ceil(total / ADMIN_PER_PAGE));
    const adminsOnPage = data?.rows.filter(row => row.is_super_admin).length ?? 0;

    const renderRows = () => {
        if (isPending) return <AdminUsersLoading />;
        if (isError) {
            return (
                <div className='flex flex-col items-center gap-2'>
                    <Message block='AdminUsersError' icon={WarningCircleIcon} tone='bg-destructive/10 text-destructive' title='Error al cargar' description='Ocurrió un error al cargar los usuarios.' />
                    <Button variant='outline' size='sm' onClick={refetch}>
                        Reintentar
                    </Button>
                </div>
            );
        }
        if (data.rows.length === 0) return <Message block='AdminUsersEmpty' icon={UsersIcon} tone='bg-brand/15 text-brand' title='Sin usuarios' description={search ? 'No hay resultados para tu búsqueda.' : 'Todavía no se ha registrado ningún usuario.'} />;
        const adminAction = row => (
            <Tooltip>
                <TooltipTrigger
                    render={
                        <Button
                            size='icon-sm'
                            variant='ghost'
                            aria-label={row.is_super_admin ? 'Quitar admin' : 'Hacer admin'}
                            disabled={row.uuid === user?.id || toggleAdmin.isPending}
                            onClick={() => handleToggleAdmin(row)}
                            className={cn('[&>svg]:size-5', { 'text-brand': row.is_super_admin })}
                        />
                    }
                >
                    <ShieldCheckIcon weight={row.is_super_admin ? 'fill' : 'regular'} />
                </TooltipTrigger>
                <TooltipContent>{row.is_super_admin ? 'Quitar admin' : 'Hacer admin'}</TooltipContent>
            </Tooltip>
        );
        const roleBadge = row => (
            <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', { 'bg-brand/15 text-brand': row.is_super_admin, 'bg-muted text-muted-foreground': !row.is_super_admin })}>{row.is_super_admin ? 'Admin' : 'Usuario'}</span>
        );
        return (
            <>
                <ul className='surface-paper flex flex-col divide-y divide-border/60 overflow-hidden rounded-2xl md:hidden'>
                    {data.rows.map(row => (
                        <li key={row.uuid} className='flex min-h-16 items-center gap-3 px-4 py-2.5'>
                            <UserAvatar user={row} className='size-9' />
                            <div className='min-w-0 flex-1'>
                                <p className='flex items-center gap-2 text-sm font-medium'>
                                    <span className='truncate'>{row.name}</span>
                                    {row.is_super_admin && roleBadge(row)}
                                </p>
                                <p className='truncate text-xs text-muted-foreground'>{row.email}</p>
                                <p className='text-xs text-muted-foreground'>
                                    {row.workspace_members?.[0]?.count ?? 0} bibliotecas · {new Date(row.created_at).toLocaleDateString('es-MX')}
                                </p>
                            </div>
                            {adminAction(row)}
                        </li>
                    ))}
                </ul>
                <div className='surface-paper hidden overflow-hidden rounded-2xl md:block'>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className='pl-4'>Usuario</TableHead>
                                <TableHead>Rol</TableHead>
                                <TableHead className='text-right'>Bibliotecas</TableHead>
                                <TableHead>Creado</TableHead>
                                <TableHead className='w-12 pr-4' />
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {data.rows.map(row => (
                                <TableRow key={row.uuid}>
                                    <TableCell className='pl-4'>
                                        <div className='flex items-center gap-3'>
                                            <UserAvatar user={row} className='size-8' />
                                            <div className='min-w-0'>
                                                <p className='truncate font-medium'>{row.name}</p>
                                                <p className='truncate text-xs text-muted-foreground'>{row.email}</p>
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell>{roleBadge(row)}</TableCell>
                                    <TableCell className='text-right tabular-nums'>{row.workspace_members?.[0]?.count ?? 0}</TableCell>
                                    <TableCell className='text-muted-foreground'>{new Date(row.created_at).toLocaleDateString('es-MX')}</TableCell>
                                    <TableCell className='pr-4 text-right'>{adminAction(row)}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </>
        );
    };

    return (
        <section data-block='AdminUsersPage' className='flex w-full flex-col gap-4'>
            <h1 className='sr-only'>Usuarios</h1>

            <div className='grid grid-cols-2 gap-2 sm:flex sm:gap-4'>
                <StatTile icon={UsersIcon} value={total} label={search ? 'resultados' : 'usuarios en total'} />
                <StatTile icon={ShieldCheckIcon} value={adminsOnPage} label='admins en esta página' />
            </div>

            <div className='flex items-center gap-2'>
                <div className='relative flex-1'>
                    <MagnifyingGlassIcon className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground' />
                    <Input value={searchInput} onChange={event => handleSearch(event.target.value)} placeholder='Buscar por nombre o correo' className='px-9' />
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
