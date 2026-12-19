import { useEffect, useRef, useState } from 'react';
import { ReactReader, ReactReaderStyle } from 'react-reader';
import { BookOpenIcon, CaretLeftIcon, CaretRightIcon, ListIcon, XIcon } from '@phosphor-icons/react';
import { cn } from '@/helpers/utils';
import { useResolvedTheme } from '@/hooks/use-resolved-theme';
import { getBookFileUrl, requestBookFile, validateBookFile } from '@/services/bookworms';
import { Button } from '@/ui/button';
import { Spinner } from '@/ui/spinner';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/ui/popover';
import { ScrollArea } from '@/ui/scroll-area';

const VALIDATE_AFTER_MS = 3000;

const readStored = (key, fallback) => {
    try {
        const raw = localStorage.getItem(key);
        return raw == null ? fallback : JSON.parse(raw);
    } catch {
        return fallback;
    }
};

const useStored = (key, fallback) => {
    const [value, setValue] = useState(() => readStored(key, fallback));
    const update = next => {
        setValue(next);
        try {
            localStorage.setItem(key, JSON.stringify(next));
        } catch {
            // storage may be full or blocked; the reader still works without remembering the place
        }
    };
    return [value, update];
};

const clean = (label = '') => label.replace(/\n/g, '').trim();

const readerStyles = {
    ...ReactReaderStyle,
    arrow: { ...ReactReaderStyle.arrow, display: 'none' },
    readerArea: { ...ReactReaderStyle.readerArea, backgroundColor: 'var(--background)' },
    titleArea: { ...ReactReaderStyle.titleArea, color: 'var(--foreground)' },
    reader: { ...ReactReaderStyle.reader, right: 0, left: 0, top: 0, bottom: 20 },
};

const TableOfContents = ({ toc, onSelect }) => {
    const [open, setOpen] = useState(false);
    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger render={<Button size='icon' variant='ghost' className='text-brand' aria-label='Tabla de contenidos' />}>
                <ListIcon />
            </PopoverTrigger>
            <PopoverContent align='start' className='z-[100] w-72 p-0'>
                <ScrollArea className='h-[40svh]'>
                    <div className='flex flex-col gap-1 py-3'>
                        <h2 className='px-4 text-xs font-bold tracking-wide text-muted-foreground uppercase'>Tabla de contenidos</h2>
                        {toc.length === 0 && <p className='px-4 py-2 text-sm text-muted-foreground'>Este libro no trae índice.</p>}
                        {toc.map(item => (
                            <Button
                                key={item.id ?? item.href}
                                variant='ghost'
                                className='mx-1 justify-start px-3 text-left'
                                onClick={() => {
                                    setOpen(false);
                                    onSelect(item);
                                }}
                            >
                                <span className='line-clamp-1'>{clean(item.label)}</span>
                            </Button>
                        ))}
                    </div>
                </ScrollArea>
            </PopoverContent>
        </Popover>
    );
};

// The reader itself (epub.js through react-reader), same behavior as bookworms': remembers the place, chapter and
// progress per book, tap the sides to turn the page (or swipe), follows the app's theme.
const Reader = ({ title, libid, url, onClose }) => {
    const theme = useResolvedTheme();
    const $rendition = useRef(null);
    const [toc, setToc] = useState([]);
    const [location, setLocation] = useStored(`books:reader:${libid}:location`, 0);
    const [chapter, setChapter] = useStored(`books:reader:${libid}:chapter`, '');
    const [progress, setProgress] = useStored(`books:reader:${libid}:progress`, 0);
    const [swipeable, setSwipeable] = useStored('books:reader:swipeable', false);

    const handleLocation = next => {
        setLocation(next);
        const rendition = $rendition.current;
        if (!rendition) return;
        const { href, percentage } = rendition.location?.start ?? {};
        setChapter(clean(toc.find(item => item.href === href)?.label) || '');
        if (percentage != null && percentage > 0) setProgress(Math.round(percentage * 100));
    };

    useEffect(() => {
        $rendition.current?.themes.override('color', theme === 'dark' ? '#fff' : '#000');
    }, [theme, url]);

    return (
        <div data-block='BookReader' className='relative flex h-full animate-in flex-col duration-500 fade-in-0'>
            <div className='flex shrink-0 items-center justify-between gap-2 border-b border-border bg-background px-1 py-1.5'>
                <div className='flex min-w-0 items-center gap-1'>
                    <TableOfContents toc={toc} onSelect={({ href }) => handleLocation(href)} />
                    <DialogTitle className='line-clamp-1 font-merriweather text-lg font-bold'>{title}</DialogTitle>
                    {chapter && <span className='hidden shrink-0 text-xs text-muted-foreground sm:block'>· {chapter}</span>}
                </div>
                <div className='flex shrink-0 items-center gap-1'>
                    <Button variant='ghost' size='sm' className='text-brand' onClick={() => setSwipeable(!swipeable)}>
                        {swipeable ? 'Deslizar' : 'Tocar bordes'}
                    </Button>
                    <Button size='icon' variant='ghost' className='text-brand' onClick={onClose} aria-label='Cerrar'>
                        <XIcon />
                    </Button>
                </div>
            </div>

            {progress > 0 && (
                <span className='absolute bottom-4 left-1/2 z-20 -translate-x-1/2 animate-in rounded-full duration-300 fade-in-0 border border-border/50 bg-background/80 px-2 py-0.5 text-[11px] text-muted-foreground backdrop-blur-sm'>{progress}%</span>
            )}

            {!swipeable &&
                [
                    { side: 'left', icon: CaretLeftIcon, go: () => $rendition.current?.prev() },
                    { side: 'right', icon: CaretRightIcon, go: () => $rendition.current?.next() },
                ].map(({ side, icon: Icon, go }) => (
                    <button
                        key={side}
                        type='button'
                        aria-label={side === 'left' ? 'Página anterior' : 'Página siguiente'}
                        onClick={go}
                        className={cn('group absolute top-12 bottom-0 z-20 flex w-16 cursor-pointer items-center justify-center select-none', {
                            'left-0': side === 'left',
                            'right-0': side === 'right',
                        })}
                    >
                        <span className='flex h-[80%] w-full items-center justify-center rounded-2xl bg-brand/0 text-brand opacity-0 transition-all group-hover:bg-brand/15 group-hover:opacity-100 group-active:bg-brand/25 max-xl:opacity-0'>
                            <Icon />
                        </span>
                    </button>
                ))}

            <div className='relative min-h-0 w-full flex-1'>
                <ReactReader
                    url={url}
                    location={location}
                    locationChanged={handleLocation}
                    tocChanged={setToc}
                    showToc={false}
                    getRendition={rendition => {
                        $rendition.current = rendition;
                        rendition.themes.override('color', theme === 'dark' ? '#fff' : '#000');
                        rendition.book.locations.generate(1024).then(() => {
                            const percentage = rendition.currentLocation()?.start?.percentage;
                            if (percentage != null && percentage > 0) setProgress(Math.round(percentage * 100));
                        });
                    }}
                    readerStyles={readerStyles}
                    swipeable={swipeable}
                />
            </div>

            <div className='absolute right-0 bottom-0 left-0 z-20 h-0.5 bg-border'>
                <div className='h-full bg-brand transition-[width]' style={{ width: `${progress}%` }} />
            </div>
        </div>
    );
};

// "Leer en línea": asks bookworms for the file, waits for it to be ready and opens it in a full-screen reader.
export const BookReader = ({ open, onOpenChange, book, filename }) => {
    const [state, setState] = useState('loading'); // loading | ready | failed
    const [url, setUrl] = useState(null);
    const $timer = useRef(null);

    useEffect(() => {
        if (!open || !filename) return;
        let cancelled = false;
        setState('loading');
        setUrl(null);

        const load = async () => {
            const publicUrl = await getBookFileUrl(filename);
            if (cancelled) return;
            if (publicUrl) {
                setUrl(publicUrl);
                setState('ready');
            } else {
                setState('failed');
            }
        };

        const start = async () => {
            try {
                // Already prepared on the server? Then it opens right away; otherwise request it and wait a moment.
                if (await validateBookFile(filename)) return await load();
                await requestBookFile(filename);
                $timer.current = setTimeout(async () => {
                    if (cancelled) return;
                    if (await validateBookFile(filename)) await load();
                    else setState('failed');
                }, VALIDATE_AFTER_MS);
            } catch {
                if (!cancelled) setState('failed');
            }
        };
        start();

        return () => {
            cancelled = true;
            clearTimeout($timer.current);
        };
    }, [open, filename]);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent showCloseButton={false} className='h-[92svh] max-h-[92svh] gap-0 overflow-hidden p-0 sm:max-w-[calc(100%-2rem)]'>
                <DialogDescription className='sr-only'>Lector de libros</DialogDescription>
                {state === 'ready' && url && <Reader title={book.title} libid={book.bookworms_libid} url={url} onClose={() => onOpenChange(false)} />}
                {state === 'loading' && (
                    <div className='flex h-full animate-in flex-col items-center justify-center gap-3 text-muted-foreground duration-300 fade-in-0'>
                        <DialogTitle className='sr-only'>{book.title}</DialogTitle>
                        <Spinner className='size-6' />
                        <p className='text-sm'>Preparando el libro…</p>
                    </div>
                )}
                {state === 'failed' && (
                    <div className='flex h-full animate-in flex-col items-center justify-center gap-3 p-6 text-center duration-300 fade-in-0 zoom-in-95'>
                        <DialogTitle className='sr-only'>{book.title}</DialogTitle>
                        <BookOpenIcon className='size-10 text-muted-foreground' />
                        <p className='font-merriweather'>No fue posible abrir el libro.</p>
                        <p className='text-sm text-muted-foreground'>Inténtalo de nuevo más tarde.</p>
                        <Button variant='outline' onClick={() => onOpenChange(false)}>
                            Cerrar
                        </Button>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
};
