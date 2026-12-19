import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { BookOpenTextIcon, DownloadSimpleIcon, EnvelopeSimpleIcon, WarningCircleIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Skeleton } from '@/ui/skeleton';
import { Spinner } from '@/ui/spinner';
import { BookCover } from '@/components/books/book-cover';
import { BookReader } from '@/components/digital/book-reader';
import { BookwormsMark } from '@/components/digital/bookworms-mark';
import { bookwormsBookQuery, bookwormsCoverQuery } from '@/queries/bookworms';
import { downloadBookFile, getBookwormsBook, getBookwormsSettings, isBookwormsEnabled, requestBookFile, sendBookToKindle, validateBookFile } from '@/services/bookworms';

const POLL_MS = 5000;

const downloadBlob = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
};

// The "Bookworms" box in the book's main column, for books linked to bookworms: read online (reader) or download the
// ePub (request -> wait ~5 s -> validate -> download / send to Kindle). Terminal "No disponible" state.
export const DigitalSection = ({ book }) => {
    const [state, setState] = useState('idle'); // idle | requesting | ready | downloading | unavailable
    const [filename, setFilename] = useState(null);
    const [reading, setReading] = useState(false);
    const [isOpening, setIsOpening] = useState(false);
    const [kindleEmail, setKindleEmail] = useState(() => localStorage.getItem('books:kindle-email') ?? '');
    const [repositoryOnline, setRepositoryOnline] = useState(true);
    const $timer = useRef(null);
    // bookworms' own record: its cover can differ from the one I have locally.
    const remote = useQuery(bookwormsBookQuery(book.bookworms_libid, { enabled: isBookwormsEnabled() && Boolean(book.bookworms_libid) }));
    const coverId = remote.data?.cover_id ?? null;
    const coverCheck = useQuery(bookwormsCoverQuery(coverId, { enabled: coverId != null }));
    const isCheckingCover = remote.isLoading || (coverId != null && coverCheck.isLoading);
    const hasCover = coverCheck.data === true;

    useEffect(() => {
        if (!isBookwormsEnabled() || !book.bookworms_libid) return;
        getBookwormsSettings()
            .then(settings => setRepositoryOnline(settings?.repository_online ?? settings?.repositoryOnline ?? true))
            .catch(() => {});
        return () => clearTimeout($timer.current);
    }, [book.bookworms_libid]);

    if (!isBookwormsEnabled() || !book.bookworms_libid) return null;

    const resolveFilename = async () => {
        if (filename) return filename;
        const record = remote.data ?? (await getBookwormsBook(book.bookworms_libid));
        setFilename(record.filename);
        return record.filename;
    };

    const startRequest = async () => {
        setState('requesting');
        try {
            const name = await resolveFilename();
            await requestBookFile(name);
            $timer.current = setTimeout(async () => {
                const ok = await validateBookFile(name);
                setState(ok ? 'ready' : 'unavailable');
            }, POLL_MS);
        } catch {
            setState('unavailable');
        }
    };

    const handleDownload = async () => {
        setState('downloading');
        try {
            downloadBlob(await downloadBookFile(filename), filename);
            setState('ready');
        } catch {
            setState('unavailable');
        }
    };

    const handleRead = async () => {
        setIsOpening(true);
        try {
            await resolveFilename();
            setReading(true);
        } catch {
            toast.error('No se pudo abrir el libro');
        } finally {
            setIsOpening(false);
        }
    };

    const handleKindle = async () => {
        if (!kindleEmail.trim()) return toast.error('Escribe tu correo de Kindle');
        localStorage.setItem('books:kindle-email', kindleEmail.trim());
        try {
            await sendBookToKindle({ filename, email: kindleEmail.trim() });
            toast.success('Enviado a tu Kindle');
        } catch {
            toast.error('No se pudo enviar a Kindle');
        }
    };

    const busy = state === 'requesting' || state === 'downloading';

    return (
        <section data-block='BookwormsSection' className='group/bookworms relative flex min-w-0 items-start gap-4 overflow-hidden rounded-2xl border border-brand/25 bg-linear-to-br from-brand/10 via-card to-card p-4'>
            <BookOpenTextIcon aria-hidden weight='duotone' className='pointer-events-none absolute -top-3 -right-3 size-24 -rotate-12 text-brand/10 transition-transform duration-500 group-hover/bookworms:rotate-0' />
            <div className='relative flex min-w-0 flex-1 flex-col gap-3'>
                <div className='relative flex flex-col gap-0.5'>
                    <BookwormsMark />
                    <p className='text-xs text-muted-foreground'>Disponible en digital: léelo aquí mismo o descárgalo.</p>
                </div>
                {!repositoryOnline && <p className='relative animate-in text-xs text-muted-foreground duration-300 fade-in-0'>El repositorio está fuera de línea por ahora.</p>}

                <div className='relative flex flex-wrap gap-2'>
                    <Button disabled={!repositoryOnline || isOpening} onClick={handleRead} className='bg-brand text-brand-foreground hover:bg-brand/90'>
                        {isOpening ? <Spinner /> : <BookOpenTextIcon />} Leer en línea
                    </Button>
                    {(state === 'idle' || state === 'requesting') && (
                        <Button key='request' variant='outline' disabled={!repositoryOnline || busy} onClick={startRequest} className='animate-in duration-300 fade-in-0'>
                            {state === 'requesting' ? <Spinner /> : <DownloadSimpleIcon />} {state === 'requesting' ? 'Solicitando…' : 'Descargar ePub'}
                        </Button>
                    )}
                    {(state === 'ready' || state === 'downloading') && (
                        <Button key='download' variant='outline' onClick={handleDownload} disabled={busy} className='animate-in duration-300 fade-in-0'>
                            {state === 'downloading' ? <Spinner /> : <DownloadSimpleIcon />} Descargar ePub
                        </Button>
                    )}
                </div>

                {(state === 'ready' || state === 'downloading') && (
                    <div className='relative flex animate-in gap-2 duration-300 fade-in-0 slide-in-from-top-1'>
                        <Input type='email' placeholder='tu-kindle@kindle.com' value={kindleEmail} onChange={event => setKindleEmail(event.target.value)} />
                        <Button variant='outline' onClick={handleKindle}>
                            <EnvelopeSimpleIcon /> Enviar a Kindle
                        </Button>
                    </div>
                )}
                {state === 'unavailable' && (
                    <p className='relative flex animate-in items-center gap-2 text-sm text-muted-foreground duration-300 fade-in-0 slide-in-from-top-1 [&>svg]:size-4'>
                        <WarningCircleIcon /> No disponible por ahora.
                    </p>
                )}
            </div>

            {(isCheckingCover || hasCover) && (
                <div className='relative w-20 shrink-0 sm:w-24'>
                    {isCheckingCover ? (
                        <Skeleton className='aspect-book w-full rounded-lg' />
                    ) : (
                        <BookCover
                            book={{ id: String(book.bookworms_libid), title: remote.data?.title ?? book.title, cover_source: 'bookworms', cover_ref: String(coverId) }}
                            className='animate-in shadow-md shadow-black/20 duration-500 fade-in-0 zoom-in-95'
                        />
                    )}
                </div>
            )}

            {reading && <BookReader open={reading} onOpenChange={setReading} book={book} filename={filename} />}
        </section>
    );
};
