import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { DownloadSimpleIcon, EnvelopeSimpleIcon, WarningCircleIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Spinner } from '@/ui/spinner';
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

// "Disponible en digital" for books linked to bookworms: request -> wait ~5 s -> validate ->
// download / send to Kindle. Terminal "No disponible" state. Only rendered when the API key is set.
export const DigitalSection = ({ book }) => {
    const [state, setState] = useState('idle'); // idle | requesting | ready | downloading | unavailable
    const [filename, setFilename] = useState(null);
    const [kindleEmail, setKindleEmail] = useState(() => localStorage.getItem('books:kindle-email') ?? '');
    const [repositoryOnline, setRepositoryOnline] = useState(true);
    const $timer = useRef(null);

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
        const remote = await getBookwormsBook(book.bookworms_libid);
        setFilename(remote.filename);
        return remote.filename;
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

    return (
        <div data-block='DigitalSection' className='flex flex-col gap-3 rounded-2xl bg-muted/25 p-3'>
            <p className='text-sm'>
                <span className='font-merriweather'>Disponible en digital</span> <span className='text-muted-foreground'>(bookworms)</span>
            </p>
            {!repositoryOnline && <p className='text-xs text-muted-foreground'>El repositorio está fuera de línea por ahora.</p>}
            {state === 'idle' && (
                <Button className='self-start' disabled={!repositoryOnline} onClick={startRequest}>
                    <DownloadSimpleIcon /> Descargar ePub
                </Button>
            )}
            {state === 'requesting' && (
                <Button className='self-start' disabled>
                    <Spinner /> Solicitando…
                </Button>
            )}
            {(state === 'ready' || state === 'downloading') && (
                <div className='flex flex-col gap-2'>
                    <Button className='self-start' onClick={handleDownload} disabled={state === 'downloading'}>
                        {state === 'downloading' ? <Spinner /> : <DownloadSimpleIcon />} Descargar ePub
                    </Button>
                    <div className='flex gap-2'>
                        <Input type='email' placeholder='tu-kindle@kindle.com' value={kindleEmail} onChange={event => setKindleEmail(event.target.value)} />
                        <Button variant='outline' onClick={handleKindle}>
                            <EnvelopeSimpleIcon /> Enviar a Kindle
                        </Button>
                    </div>
                </div>
            )}
            {state === 'unavailable' && (
                <p className='flex items-center gap-2 text-sm text-muted-foreground [&>svg]:size-4'>
                    <WarningCircleIcon /> No disponible por ahora.
                </p>
            )}
        </div>
    );
};
