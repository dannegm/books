import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { HandshakeIcon, KeyReturnIcon, UserIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { DatePicker } from '@/ui/date-picker';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/ui/input-group';
import { ResponsiveDialog, ResponsiveDialogContent, ResponsiveDialogFooter, ResponsiveDialogHeader, ResponsiveDialogTitle } from '@/ui/responsive-dialog';
import { bookLoansQuery, lendBookMutation, returnBookMutation } from '@/queries/loans';

const formatDate = value => (value ? new Date(`${value}T00:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }) : '');

// An open loan (returned_at is null) keeps books.status = 'lent' in sync in the same mutation.
export const LoanSection = ({ book, workspaceId }) => {
    const queryClient = useQueryClient();
    const { data: loans = [] } = useQuery(bookLoansQuery(book.id));
    const [open, setOpen] = useState(false);
    const [borrower, setBorrower] = useState('');
    const [dueAt, setDueAt] = useState('');
    const lend = useMutation(lendBookMutation());
    const giveBack = useMutation(returnBookMutation());

    const openLoan = loans.find(loan => !loan.returned_at);
    const refresh = () =>
        Promise.all([queryClient.invalidateQueries({ queryKey: ['book-loans', book.id] }), queryClient.invalidateQueries({ queryKey: ['books', workspaceId] })]);

    const handleLend = async event => {
        event.preventDefault();
        if (!borrower.trim()) return;
        try {
            await lend.mutateAsync({ bookId: book.id, borrower, dueAt });
            await refresh();
            setOpen(false);
            setBorrower('');
            setDueAt('');
        } catch (error) {
            toast.error(error.message ?? 'No se pudo registrar el préstamo');
        }
    };

    const handleReturn = async () => {
        await giveBack.mutateAsync({ bookId: book.id, loanId: openLoan.id });
        await refresh();
    };

    return (
        <div data-block='LoanSection' className='flex flex-col gap-3'>
            {openLoan ? (
                <div className='flex items-center justify-between gap-3 rounded-2xl border border-brand/25 bg-brand/10 p-3 shadow-sm shadow-black/5'>
                    <div className='min-w-0'>
                        <p className='text-sm'>
                            Prestado a <strong className='font-merriweather'>{openLoan.borrower}</strong>
                        </p>
                        <p className='text-xs text-muted-foreground'>
                            Desde {formatDate(openLoan.lent_at)}
                            {openLoan.due_at ? ` · devolver el ${formatDate(openLoan.due_at)}` : ''}
                        </p>
                    </div>
                    <Button size='sm' onClick={handleReturn} disabled={giveBack.isPending}>
                        <KeyReturnIcon /> Devuelto
                    </Button>
                </div>
            ) : (
                <Button variant='outline' className='self-start' onClick={() => setOpen(true)}>
                    <HandshakeIcon /> Prestar
                </Button>
            )}
            {loans.filter(loan => loan.returned_at).length > 0 && (
                <ul className='flex flex-col gap-1 text-xs text-muted-foreground'>
                    {loans
                        .filter(loan => loan.returned_at)
                        .map(loan => (
                            <li key={loan.id}>
                                {loan.borrower} · {formatDate(loan.lent_at)} → {formatDate(loan.returned_at)}
                            </li>
                        ))}
                </ul>
            )}
            <ResponsiveDialog open={open} onOpenChange={setOpen}>
                <ResponsiveDialogContent>
                    <form onSubmit={handleLend} className='flex flex-col gap-4'>
                        <ResponsiveDialogHeader>
                            <ResponsiveDialogTitle className='font-merriweather'>Prestar libro</ResponsiveDialogTitle>
                        </ResponsiveDialogHeader>
                        <div className='flex flex-col gap-3 px-4 sm:px-0'>
                            <InputGroup>
                                <InputGroupAddon>
                                    <UserIcon />
                                </InputGroupAddon>
                                <InputGroupInput autoFocus placeholder='¿A quién?' value={borrower} onChange={event => setBorrower(event.target.value)} />
                            </InputGroup>
                            <DatePicker clearable placeholder='Fecha de devolución' value={dueAt} onChange={setDueAt} min={new Date().toISOString().slice(0, 10)} />
                        </div>
                        <ResponsiveDialogFooter>
                            <Button type='button' variant='outline' onClick={() => setOpen(false)}>
                                Cancelar
                            </Button>
                            <Button type='submit' disabled={lend.isPending || !borrower.trim()}>
                                Prestar
                            </Button>
                        </ResponsiveDialogFooter>
                    </form>
                </ResponsiveDialogContent>
            </ResponsiveDialog>
        </div>
    );
};
