import { useState } from 'react';
import { toast } from 'sonner';
import { LinkSimpleIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Spinner } from '@/ui/spinner';
import { ResponsiveDialog, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogHeader, ResponsiveDialogTitle } from '@/ui/responsive-dialog';
import { isBookwormsEnabled, matchBookworms } from '@/services/bookworms';

const authorsOf = book => (book.authors ?? []).map(author => (typeof author === 'string' ? author : author?.name)).filter(Boolean).join(', ');

// Manual link to a bookworms book: a conservative automatic match is offered first
// (high title similarity + author match), otherwise the candidates are listed for a pick.
export const BookwormsLinker = ({ book, onLink }) => {
    const [open, setOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [candidates, setCandidates] = useState([]);

    if (!isBookwormsEnabled()) return null;

    const handleOpen = async () => {
        setOpen(true);
        setIsLoading(true);
        try {
            const { candidates } = await matchBookworms({ title: book.title, authors: book.authors });
            setCandidates(candidates);
        } catch {
            toast.error('No se pudo consultar bookworms');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <>
            <Button variant='outline' className='self-start' onClick={handleOpen}>
                <LinkSimpleIcon /> Buscar en bookworms
            </Button>
            <ResponsiveDialog open={open} onOpenChange={setOpen}>
                <ResponsiveDialogContent>
                    <ResponsiveDialogHeader>
                        <ResponsiveDialogTitle className='font-merriweather'>Vincular con bookworms</ResponsiveDialogTitle>
                        <ResponsiveDialogDescription>Elige la edición correcta para ofrecer la descarga digital.</ResponsiveDialogDescription>
                    </ResponsiveDialogHeader>
                    <div className='flex max-h-80 flex-col gap-1 overflow-y-auto px-4 pb-4 sm:px-0'>
                        {isLoading && <Spinner className='mx-auto my-6' />}
                        {!isLoading && candidates.length === 0 && <p className='py-6 text-center text-sm text-muted-foreground'>Sin coincidencias.</p>}
                        {candidates.map(candidate => (
                            <button
                                key={candidate.libid}
                                type='button'
                                onClick={() => {
                                    onLink(candidate);
                                    setOpen(false);
                                }}
                                className='rounded-xl px-3 py-2 text-left transition-colors hover:bg-brand/5'
                            >
                                <p className='font-merriweather text-sm'>{candidate.title}</p>
                                <p className='text-xs text-muted-foreground'>{authorsOf(candidate)}</p>
                            </button>
                        ))}
                    </div>
                </ResponsiveDialogContent>
            </ResponsiveDialog>
        </>
    );
};
