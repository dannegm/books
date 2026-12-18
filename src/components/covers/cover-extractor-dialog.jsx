import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { ArrowLeftIcon, ArrowsOutIcon, CameraIcon, CheckIcon, FolderOpenIcon, FrameCornersIcon, ImageIcon, ImagesIcon, MagicWandIcon, SparkleIcon, WarningIcon } from '@phosphor-icons/react';
import { ResponsiveDialog, ResponsiveDialogContent, ResponsiveDialogFooter, ResponsiveDialogHeader, ResponsiveDialogTitle } from '@/ui/responsive-dialog';
import { Button } from '@/ui/button';
import { Comparison, ComparisonHandle, ComparisonItem } from '@/ui/comparison';
import { Spinner } from '@/ui/spinner';
import { IconAction, IconSegments } from '@/components/books/form-primitives';
import { detectCoverCorners, restoreCoverWithAi, upscaleCoverImage } from '@/services/ai-cover';
import { SHAPES, shapeFromAspect } from '@/helpers/book-shape';
import {
    AI_SIMILARITY_WARNING,
    bitmapToCanvas,
    blobToDataUrl,
    canvasToBlob,
    canvasToDataUrl,
    dataUrlToCanvas,
    enhanceFaithful,
    measureAspect,
    quadLongSide,
    resizeSharp,
    snapAspect,
    structuralSimilarity,
    toBitmap,
    warpQuad,
} from '@/helpers/cover-image';
import { cn } from '@/helpers/utils';
import { useIsMobile } from '@/hooks/use-mobile';
import { useFileDrop } from '@/hooks/use-file-drop';

const DEFAULT_CORNERS = [[0.18, 0.1], [0.82, 0.1], [0.82, 0.9], [0.18, 0.9]];
// Each corner has a handle pushed diagonally outward (so the finger never hides the corner), joined by a line.
const HANDLE_REACH = 16;
const HANDLE_DIRS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const MAGNIFIER_ZOOM = 4;
const clamp01 = value => Math.min(1, Math.max(0, value));

const VERSIONS = { original: 'Original', enhanced: 'Mejora fiel', sr: 'Súper resolución', ai: 'Redibujada con IA' };
const VERSION_ICONS = { original: ImageIcon, enhanced: SparkleIcon, sr: ArrowsOutIcon, ai: MagicWandIcon };
// Under this many real pixels on the long side the cover is considered low resolution.
const LOW_RES = 1000;
const SR_MAX_OUTPUT = 2800;
const STEPS = [
    { id: 'pick', label: 'Foto', icon: CameraIcon },
    { id: 'corners', label: 'Esquinas', icon: FrameCornersIcon },
    { id: 'treat', label: 'Acabado', icon: MagicWandIcon },
];

const toUrl = canvas => canvas.toDataURL('image/jpeg', 0.85);

// Photo of a book -> front-facing cover. Steps: pick photo -> corners (AI-detected, draggable)
// -> treatment (original / faithful enhancement / AI redraw, compared before saving).
// onConfirm({ blob, originalBlob, treatment, aspect, shape, model }). referenceUrl = clean cover
// of the same book (Open Library) so the AI copies the right text instead of guessing.
export const CoverExtractorDialog = ({ open, onOpenChange, onConfirm, referenceUrl }) => {
    const $file = useRef(null);
    const $gallery = useRef(null);
    const $files = useRef(null);
    const isMobile = useIsMobile();
    const $stage = useRef(null);
    const [step, setStep] = useState('pick');
    const [source, setSource] = useState(null); // canvas, up to 3000 px
    const [preview, setPreview] = useState(null);
    const [corners, setCorners] = useState(DEFAULT_CORNERS);
    const [isDetecting, setIsDetecting] = useState(false);
    const [versions, setVersions] = useState({});
    const [activeCorner, setActiveCorner] = useState(0);
    const [dragRect, setDragRect] = useState(null); // stage size while a corner is being dragged (null = not dragging)
    const [stageSize, setStageSize] = useState({ width: 0, height: 0 });
    const [aspect, setAspect] = useState(2 / 3);
    const [choice, setChoice] = useState('enhanced');
    const [native, setNative] = useState(null); // the cover at the photo's real resolution (no stretching)
    const [isUpscaling, setIsUpscaling] = useState(false);
    const [ai, setAi] = useState({ loading: false, similarity: null, model: null });
    const [isWorking, setIsWorking] = useState(false);

    useEffect(() => {
        if (!open) return;
        setStep('pick');
        setSource(null);
        setPreview(null);
        setCorners(DEFAULT_CORNERS);
        setActiveCorner(0);
        setVersions({});
        setNative(null);
        setAi({ loading: false, similarity: null, model: null });
        setChoice('enhanced');
    }, [open]);

    const handleFile = event => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (file) processFile(file);
    };

    const processFile = async file => {
        setIsDetecting(true);
        try {
            const canvas = bitmapToCanvas(await toBitmap(file));
            setSource(canvas);
            setPreview(canvasToDataUrl(canvas, 1280, 0.85));
            setStep('corners');
            try {
                const result = await detectCoverCorners(canvasToDataUrl(canvas, 1280, 0.85));
                if (result.found) setCorners(result.corners.map(([x, y]) => [clamp01(x), clamp01(y)]));
                else toast.info('No pude ubicar la portada; ajusta las esquinas a mano.');
            } catch (error) {
                toast.info(`${error.message}. Ajusta las esquinas a mano.`);
            }
        } catch {
            toast.error('No se pudo leer la imagen');
        } finally {
            setIsDetecting(false);
        }
    };

    const { isOver, dropProps } = useFileDrop({ onFile: processFile, disabled: isDetecting || step !== 'pick' });

    useEffect(() => {
        if (step !== 'corners' || !$stage.current) return;
        const measure = () => {
            const rect = $stage.current?.getBoundingClientRect();
            if (rect) setStageSize({ width: rect.width, height: rect.height });
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe($stage.current);
        return () => observer.disconnect();
    }, [step, preview]);

    // The handle sits HANDLE_REACH away from its corner; dragging it moves the corner by the same delta.
    const dragCorner = (index, event) => {
        const rect = $stage.current.getBoundingClientRect();
        const [startX, startY] = corners[index];
        const originX = event.clientX;
        const originY = event.clientY;
        setActiveCorner(index);
        setDragRect({ width: rect.width, height: rect.height });
        const move = moveEvent =>
            setCorners(current =>
                current.map((point, i) => (i === index ? [clamp01(startX + (moveEvent.clientX - originX) / rect.width), clamp01(startY + (moveEvent.clientY - originY) / rect.height)] : point)),
            );
        const stop = () => {
            setDragRect(null);
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', stop);
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', stop);
        event.preventDefault();
    };

    const handleStraighten = async () => {
        setIsWorking(true);
        await new Promise(resolve => setTimeout(resolve, 30)); // let the spinner paint before the heavy loop
        try {
            const pixels = corners.map(([x, y]) => [x * source.width, y * source.height]);
            const nextAspect = snapAspect(measureAspect(pixels));
            const original = warpQuad(source, pixels, nextAspect);
            const enhanced = enhanceFaithful(original);
            // Same crop at the photo's real size: this is what super-resolution should start from.
            setNative(warpQuad(source, pixels, nextAspect, Math.max(64, Math.min(2000, quadLongSide(pixels)))));
            setAspect(nextAspect);
            setVersions({ original, enhanced });
            setChoice('enhanced');
            setStep('treat');
        } finally {
            setIsWorking(false);
        }
    };

    const nativeLong = native ? Math.max(native.width, native.height) : 0;
    const isLowRes = nativeLong > 0 && nativeLong < LOW_RES;

    const handleUpscale = async () => {
        const scale = [4, 2].find(factor => nativeLong * factor <= SR_MAX_OUTPUT);
        if (!scale) {
            toast.info('La portada ya tiene buena resolución real.');
            return;
        }
        setIsUpscaling(true);
        try {
            const result = await upscaleCoverImage({ image: canvasToDataUrl(native, 2000, 0.95), scale });
            const upscaled = await dataUrlToCanvas(result.image);
            const sr = resizeSharp(upscaled, versions.original.width, versions.original.height);
            setVersions(current => ({ ...current, sr }));
            setChoice('sr');
        } catch (error) {
            toast.error(error.message);
        } finally {
            setIsUpscaling(false);
        }
    };

    const handleRedraw = async () => {
        setAi({ loading: true, similarity: null, model: null });
        try {
            let reference = null;
            if (referenceUrl) {
                try {
                    reference = await blobToDataUrl(await (await fetch(referenceUrl)).blob());
                } catch {
                    reference = null; // CORS or missing: redraw without a reference
                }
            }
            const result = await restoreCoverWithAi({ image: canvasToDataUrl(versions.sr ?? versions.original, 1920, 0.9), reference });
            const redrawn = await dataUrlToCanvas(result.image);
            // The model usually returns less than Full HD: upscale to the straightened size (>= 1920 px long side)
            // with edge-aware sharpening so shapes and lettering stay crisp.
            const fitted = resizeSharp(redrawn, versions.original.width, versions.original.height);
            const similarity = structuralSimilarity(versions.original, fitted);
            setVersions(current => ({ ...current, ai: fitted }));
            setAi({ loading: false, similarity, model: result.model });
            setChoice('ai');
        } catch (error) {
            setAi({ loading: false, similarity: null, model: null });
            toast.error(error.message);
        }
    };

    const handleConfirm = async () => {
        setIsWorking(true);
        try {
            const blob = await canvasToBlob(versions[choice]);
            const treatment = choice === 'original' ? 'none' : choice === 'sr' ? 'enhanced' : choice;
            onConfirm({
                blob,
                originalBlob: choice === 'ai' ? await canvasToBlob(versions.original) : null,
                treatment,
                aspect,
                shape: shapeFromAspect(aspect),
                model: choice === 'ai' ? ai.model : null,
            });
            onOpenChange(false);
        } finally {
            setIsWorking(false);
        }
    };

    const polygon = corners.map(([x, y]) => `${x},${y}`).join(' ');
    const dim = `M0,0H1V1H0Z M${corners.map(([x, y]) => `${x},${y}`).join(' L')}Z`;
    const shown = versions[choice] ?? versions.original;
    const originalUrl = useMemo(() => (versions.original ? toUrl(versions.original) : null), [versions.original]);
    const shownUrl = useMemo(() => (shown ? toUrl(shown) : null), [shown]);
    const suspicious = choice === 'ai' && ai.similarity !== null && ai.similarity < AI_SIMILARITY_WARNING;
    const stepIndex = STEPS.findIndex(item => item.id === step);
    const versionOptions = Object.entries(VERSIONS).map(([id, label]) => ({ id, label, icon: VERSION_ICONS[id], disabled: (id === 'ai' || id === 'sr') && !versions[id] }));

    return (
        <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
            <ResponsiveDialogContent data-block='CoverExtractorDialog' className='sm:max-w-xl'>
                <ResponsiveDialogHeader>
                    <ResponsiveDialogTitle className='font-merriweather'>Portada desde una foto</ResponsiveDialogTitle>
                    <ol className='mt-2 flex items-center gap-2' aria-label='Pasos'>
                        {STEPS.map((item, index) => (
                            <li key={item.id} className='flex flex-1 items-center gap-2 last:flex-none'>
                                <span
                                    className={cn('flex-center size-7 shrink-0 rounded-full border text-muted-foreground transition-colors [&>svg]:size-3.5', {
                                        'border-brand bg-brand text-brand-foreground shadow-sm shadow-black/20': index === stepIndex,
                                        'border-brand/40 bg-brand/10 text-brand': index < stepIndex,
                                        'border-border bg-background': index > stepIndex,
                                    })}
                                >
                                    {index < stepIndex ? <CheckIcon weight='bold' /> : <item.icon />}
                                </span>
                                {index < STEPS.length - 1 && <span className={cn('h-px flex-1 transition-colors', { 'bg-brand/50': index < stepIndex, 'bg-border': index >= stepIndex })} />}
                            </li>
                        ))}
                    </ol>
                </ResponsiveDialogHeader>

                <div className='flex max-h-[62dvh] flex-col gap-4 overflow-y-auto px-4 pb-2 sm:px-0'>
                    {step === 'pick' && (
                        <div {...dropProps} className={cn('flex flex-col items-center gap-4 rounded-2xl border border-dashed border-border bg-muted/25 px-6 py-10 transition-colors', { 'border-brand bg-brand/10': isOver })}>
                            <span className='flex-center size-16 rounded-2xl bg-brand/10 text-brand shadow-inner shadow-black/10 [&>svg]:size-8'>
                                {isDetecting ? <Spinner /> : <CameraIcon />}
                            </span>
                            {isOver && <p className='text-sm font-medium text-brand'>Suelta la foto aquí</p>}
                            <div className='flex flex-wrap justify-center gap-2'>
                                {isMobile ? (
                                    <>
                                        <Button type='button' disabled={isDetecting} onClick={() => $file.current?.click()}>
                                            <CameraIcon /> Cámara
                                        </Button>
                                        <Button type='button' variant='outline' disabled={isDetecting} onClick={() => $gallery.current?.click()}>
                                            <ImagesIcon /> Galería
                                        </Button>
                                        <Button type='button' variant='outline' disabled={isDetecting} onClick={() => $files.current?.click()}>
                                            <FolderOpenIcon /> Archivos
                                        </Button>
                                    </>
                                ) : (
                                    <Button type='button' disabled={isDetecting} onClick={() => $files.current?.click()}>
                                        <FolderOpenIcon /> Explorar
                                    </Button>
                                )}
                            </div>
                            <input ref={$file} type='file' accept='image/*' capture='environment' hidden onChange={handleFile} />
                            <input ref={$gallery} type='file' accept='image/*' hidden onChange={handleFile} />
                            <input ref={$files} type='file' accept='image/*,.heic,.heif,.webp,.avif' hidden onChange={handleFile} />
                        </div>
                    )}

                    {step === 'corners' && (
                        <div className='flex flex-col items-center gap-3'>
                            <div className='p-6'>
                                <div ref={$stage} className='relative inline-block max-w-full touch-none select-none'>
                                    <img src={preview} alt='' className='block max-h-[40dvh] w-auto max-w-full rounded-xl' draggable={false} />
                                    <svg viewBox='0 0 1 1' preserveAspectRatio='none' className='pointer-events-none absolute inset-0 size-full'>
                                        <path d={dim} fillRule='evenodd' fill='rgb(0 0 0 / 0.5)' />
                                        <polygon points={polygon} fill='none' stroke='white' strokeWidth='2' vectorEffect='non-scaling-stroke' />
                                    </svg>
                                    <svg width={stageSize.width} height={stageSize.height} className='pointer-events-none absolute top-0 left-0 overflow-visible'>
                                        {corners.map(([x, y], index) => {
                                            const px = x * stageSize.width;
                                            const py = y * stageSize.height;
                                            const [dirX, dirY] = HANDLE_DIRS[index];
                                            return (
                                                <g key={index}>
                                                    <line x1={px} y1={py} x2={px + dirX * HANDLE_REACH} y2={py + dirY * HANDLE_REACH} stroke='white' strokeWidth='1.5' />
                                                    <circle cx={px} cy={py} r={3.5} fill='var(--color-brand)' stroke='white' strokeWidth='1.5' />
                                                </g>
                                            );
                                        })}
                                    </svg>
                                    {corners.map(([x, y], index) => (
                                        <span
                                            key={index}
                                            role='slider'
                                            aria-label={`Esquina ${index + 1}`}
                                            onPointerDown={event => dragCorner(index, event)}
                                            style={{ '--x': `calc(${x * 100}% + ${HANDLE_DIRS[index][0] * HANDLE_REACH}px)`, '--y': `calc(${y * 100}% + ${HANDLE_DIRS[index][1] * HANDLE_REACH}px)` }}
                                            className={cn('absolute top-(--y) left-(--x) size-4 -translate-1/2 cursor-grab rounded-full border-2 border-brand bg-white/90 shadow-md shadow-black/40 active:scale-125 active:cursor-grabbing', {
                                                'ring-2 ring-brand/30': index === activeCorner,
                                            })}
                                        />
                                    ))}
                                    {dragRect && (
                                        <div
                                            data-block='CornerMagnifier'
                                            className={cn('pointer-events-none absolute left-1/2 z-10 size-28 -translate-x-1/2 overflow-hidden rounded-xl bg-black shadow-lg ring-2 shadow-black/50 ring-brand', {
                                                'bottom-2': corners[activeCorner][1] < 0.5,
                                                'top-2': corners[activeCorner][1] >= 0.5,
                                            })}
                                        >
                                            <img
                                                src={preview}
                                                alt=''
                                                draggable={false}
                                                style={{
                                                    width: dragRect.width * MAGNIFIER_ZOOM,
                                                    height: dragRect.height * MAGNIFIER_ZOOM,
                                                    left: `calc(50% - ${corners[activeCorner][0] * dragRect.width * MAGNIFIER_ZOOM}px)`,
                                                    top: `calc(50% - ${corners[activeCorner][1] * dragRect.height * MAGNIFIER_ZOOM}px)`,
                                                }}
                                                className='absolute max-w-none'
                                            />
                                            <span className='absolute inset-x-0 top-1/2 h-px bg-white mix-blend-difference' />
                                            <span className='absolute inset-y-0 left-1/2 w-px bg-white mix-blend-difference' />
                                            <span className='absolute right-1 bottom-1 rounded bg-black/60 px-1 text-[0.6rem] leading-4 font-semibold text-white'>×{MAGNIFIER_ZOOM}</span>
                                        </div>
                                    )}
                                    {isDetecting && (
                                        <span className='flex-center absolute inset-0 bg-black/35 text-white'>
                                            <Spinner className='size-6' />
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {step === 'treat' && shown && (
                        <>
                            <div className='flex flex-wrap items-center justify-between gap-2'>
                                <IconSegments value={choice} options={versionOptions.filter(option => !option.disabled)} onChange={setChoice} />
                                <span className='inline-flex items-center gap-1.5 rounded-full bg-muted/70 px-2.5 py-1 text-xs text-muted-foreground tabular-nums [&>svg]:size-3.5'>
                                    <FrameCornersIcon /> {SHAPES[shapeFromAspect(aspect)].name} · {aspect.toFixed(2)}
                                </span>
                            </div>

                            <Comparison
                                lens
                                defaultValue={50}
                                style={{ '--cover-aspect': aspect }}
                                className='mx-auto aspect-(--cover-aspect) w-[min(100%,calc(40dvh*var(--cover-aspect)))] shrink-0 rounded-lg bg-muted ring-1 shadow-black/25 ring-black/10'
                            >
                                <ComparisonItem position='start'>
                                    <img src={originalUrl} alt='Original' draggable={false} className='size-full object-cover' />
                                    {choice !== 'original' && <span className='absolute top-1 left-1 rounded bg-black/65 px-1.5 text-[0.65rem] leading-5 font-semibold text-white'>Original</span>}
                                </ComparisonItem>
                                <ComparisonItem position='end'>
                                    <img src={shownUrl} alt={VERSIONS[choice]} draggable={false} className='size-full object-cover' />
                                    {choice !== 'original' && <span className='absolute top-1 right-1 rounded bg-black/65 px-1.5 text-[0.65rem] leading-5 font-semibold text-white'>{choice === 'ai' ? 'IA' : VERSIONS[choice]}</span>}
                                </ComparisonItem>
                                {choice !== 'original' && <ComparisonHandle />}
                            </Comparison>
                            {choice !== 'original' && <p className='text-center text-xs text-muted-foreground'>Arrastra la línea para comparar · pasa el cursor sobre la imagen para ampliar</p>}
                            {suspicious && (
                                <p className='flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/15 p-3 text-sm [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0'>
                                    <WarningIcon /> La IA cambió mucho esta portada. Compárala con el original.
                                </p>
                            )}

                            <p className={cn('text-center text-xs', { 'text-amber-600 dark:text-amber-400': isLowRes, 'text-muted-foreground': !isLowRes })}>
                                Resolución real de la foto: {native?.width}×{native?.height} px{isLowRes ? ' · baja: usa Súper resolución antes de redibujar' : ''}
                            </p>
                            <div className='flex flex-wrap justify-center gap-2'>
                                <Button type='button' variant={isLowRes && !versions.sr ? 'default' : 'outline'} size='sm' onClick={handleUpscale} disabled={isUpscaling || ai.loading}>
                                    {isUpscaling ? <Spinner /> : <ArrowsOutIcon />} {versions.sr ? 'Súper resolución de nuevo' : 'Súper resolución'}
                                </Button>
                                <Button type='button' variant='outline' size='sm' onClick={handleRedraw} disabled={ai.loading || isUpscaling}>
                                    {ai.loading ? <Spinner /> : <MagicWandIcon />} {versions.ai ? 'Redibujar de nuevo' : 'Redibujar con IA'}
                                </Button>
                            </div>
                        </>
                    )}
                </div>

                <ResponsiveDialogFooter className='flex-row items-center sm:justify-between'>
                    <div className='flex items-center gap-2'>
                        {step === 'corners' && <IconAction label='Otra foto' icon={ArrowLeftIcon} onClick={() => setStep('pick')} />}
                        {step === 'treat' && <IconAction label='Ajustar esquinas' icon={ArrowLeftIcon} onClick={() => setStep('corners')} />}
                        <Button type='button' variant='ghost' onClick={() => onOpenChange(false)}>
                            Cancelar
                        </Button>
                    </div>
                    {step === 'corners' && (
                        <Button type='button' onClick={handleStraighten} disabled={isWorking || isDetecting}>
                            {isWorking && <Spinner data-icon='inline-start' />}
                            Enderezar
                        </Button>
                    )}
                    {step === 'treat' && (
                        <Button type='button' onClick={handleConfirm} disabled={isWorking}>
                            {isWorking ? <Spinner data-icon='inline-start' /> : <CheckIcon />}
                            Usar portada
                        </Button>
                    )}
                </ResponsiveDialogFooter>
            </ResponsiveDialogContent>
        </ResponsiveDialog>
    );
};
