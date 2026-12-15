import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { CameraIcon, MagicWandIcon, WarningIcon } from '@phosphor-icons/react';
import { ResponsiveDialog, ResponsiveDialogContent, ResponsiveDialogFooter, ResponsiveDialogHeader, ResponsiveDialogTitle } from '@/ui/responsive-dialog';
import { Button } from '@/ui/button';
import { Slider } from '@/ui/slider';
import { Spinner } from '@/ui/spinner';
import { detectCoverCorners, restoreCoverWithAi } from '@/services/ai-cover';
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
    snapAspect,
    structuralSimilarity,
    toBitmap,
    warpQuad,
} from '@/helpers/cover-image';
import { cn } from '@/helpers/utils';

const DEFAULT_CORNERS = [[0.18, 0.1], [0.82, 0.1], [0.82, 0.9], [0.18, 0.9]];
const clamp01 = value => Math.min(1, Math.max(0, value));

const VERSIONS = { original: 'Original', enhanced: 'Mejora fiel', ai: 'Redibujada con IA' };

const toUrl = canvas => canvas.toDataURL('image/jpeg', 0.85);

// Photo of a book -> front-facing cover. Steps: pick photo -> corners (AI-detected, draggable)
// -> treatment (original / faithful enhancement / AI redraw, compared before saving).
// onConfirm({ blob, originalBlob, treatment, aspect, shape, model }). referenceUrl = clean cover
// of the same book (Open Library) so the AI copies the right text instead of guessing.
export const CoverExtractorDialog = ({ open, onOpenChange, onConfirm, referenceUrl }) => {
    const $file = useRef(null);
    const $stage = useRef(null);
    const [step, setStep] = useState('pick');
    const [source, setSource] = useState(null); // canvas, up to 3000 px
    const [preview, setPreview] = useState(null);
    const [corners, setCorners] = useState(DEFAULT_CORNERS);
    const [isDetecting, setIsDetecting] = useState(false);
    const [versions, setVersions] = useState({});
    const [aspect, setAspect] = useState(2 / 3);
    const [choice, setChoice] = useState('enhanced');
    const [compare, setCompare] = useState(50);
    const [ai, setAi] = useState({ loading: false, similarity: null, model: null });
    const [isWorking, setIsWorking] = useState(false);

    useEffect(() => {
        if (!open) return;
        setStep('pick');
        setSource(null);
        setPreview(null);
        setCorners(DEFAULT_CORNERS);
        setVersions({});
        setAi({ loading: false, similarity: null, model: null });
        setChoice('enhanced');
    }, [open]);

    const handleFile = async event => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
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

    const dragCorner = (index, event) => {
        const rect = $stage.current.getBoundingClientRect();
        const move = moveEvent =>
            setCorners(current => current.map((point, i) => (i === index ? [clamp01((moveEvent.clientX - rect.left) / rect.width), clamp01((moveEvent.clientY - rect.top) / rect.height)] : point)));
        const stop = () => {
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
            setAspect(nextAspect);
            setVersions({ original, enhanced });
            setChoice('enhanced');
            setStep('treat');
        } finally {
            setIsWorking(false);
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
            const result = await restoreCoverWithAi({ image: canvasToDataUrl(versions.original, 1280, 0.88), reference });
            const redrawn = await dataUrlToCanvas(result.image);
            // The model may return another size: fit it to the straightened proportion.
            const fitted = document.createElement('canvas');
            fitted.width = versions.original.width;
            fitted.height = versions.original.height;
            fitted.getContext('2d').drawImage(redrawn, 0, 0, fitted.width, fitted.height);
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
            const treatment = choice === 'original' ? 'none' : choice;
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
    const shown = versions[choice] ?? versions.original;
    const suspicious = choice === 'ai' && ai.similarity !== null && ai.similarity < AI_SIMILARITY_WARNING;

    return (
        <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
            <ResponsiveDialogContent data-block='CoverExtractorDialog' className='sm:max-w-xl'>
                <ResponsiveDialogHeader>
                    <ResponsiveDialogTitle className='font-merriweather'>Portada desde una foto</ResponsiveDialogTitle>
                </ResponsiveDialogHeader>

                <div className='flex max-h-[68dvh] flex-col gap-4 overflow-y-auto px-4 pb-2 sm:px-0'>
                    {step === 'pick' && (
                        <div className='flex flex-col items-center gap-3 rounded-2xl border border-dashed p-8 text-center'>
                            <CameraIcon className='size-10 text-brand' />
                            <p className='text-sm text-muted-foreground'>Toma o elige una foto del libro. Puede estar en ángulo; la IA ubica la portada y la enderezamos.</p>
                            <Button type='button' disabled={isDetecting} onClick={() => $file.current?.click()}>
                                {isDetecting && <Spinner data-icon='inline-start' />}
                                Elegir foto
                            </Button>
                            <input ref={$file} type='file' accept='image/*' capture='environment' hidden onChange={handleFile} />
                        </div>
                    )}

                    {step === 'corners' && (
                        <>
                            <p className='text-sm text-muted-foreground'>Arrastra las esquinas para que rodeen solo la portada.</p>
                            <div ref={$stage} className='relative mx-auto inline-block max-w-full touch-none select-none'>
                                <img src={preview} alt='' className='block max-h-[50dvh] w-auto max-w-full rounded-lg' draggable={false} />
                                <svg viewBox='0 0 1 1' preserveAspectRatio='none' className='pointer-events-none absolute inset-0 size-full'>
                                    <polygon points={polygon} fill='rgb(255 255 255 / 0.12)' stroke='white' strokeWidth='2' vectorEffect='non-scaling-stroke' />
                                </svg>
                                {corners.map(([x, y], index) => (
                                    <span
                                        key={index}
                                        role='slider'
                                        aria-label={`Esquina ${index + 1}`}
                                        onPointerDown={event => dragCorner(index, event)}
                                        style={{ '--x': `${x * 100}%`, '--y': `${y * 100}%` }}
                                        className='absolute top-(--y) left-(--x) size-7 -translate-1/2 cursor-grab rounded-full border-2 border-brand bg-white/85 shadow-md shadow-black/40'
                                    />
                                ))}
                            </div>
                        </>
                    )}

                    {step === 'treat' && shown && (
                        <>
                            <div className='flex flex-wrap gap-1.5'>
                                {Object.entries(VERSIONS).map(([id, label]) => (
                                    <button
                                        key={id}
                                        type='button'
                                        disabled={id === 'ai' && !versions.ai}
                                        onClick={() => setChoice(id)}
                                        className={cn('rounded-full border px-3 py-1 text-xs transition-colors disabled:opacity-40', {
                                            'border-brand bg-brand/10 text-brand': choice === id,
                                            'border-border hover:bg-brand/5': choice !== id,
                                        })}
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>

                            <div style={{ '--cover-aspect': aspect, '--clip': `${compare}%` }} className='relative mx-auto aspect-(--cover-aspect) max-h-[44dvh] overflow-hidden rounded-lg bg-muted shadow-md shadow-black/20'>
                                <img src={toUrl(shown)} alt='' className='absolute inset-0 size-full object-cover' />
                                {choice !== 'original' && <img src={toUrl(versions.original)} alt='' className='absolute inset-0 size-full [clip-path:inset(0_calc(100%-var(--clip))_0_0)] object-cover' />}
                            </div>
                            {choice !== 'original' && (
                                <label className='flex items-center gap-3 text-xs text-muted-foreground'>
                                    Original
                                    <Slider value={compare} min={0} max={100} step={1} onValueChange={value => setCompare(Array.isArray(value) ? value[0] : value)} />
                                    {VERSIONS[choice]}
                                </label>
                            )}

                            {suspicious && (
                                <p className='flex items-start gap-2 rounded-xl bg-amber-500/15 p-3 text-sm [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0'>
                                    <WarningIcon /> La IA cambió mucho esta portada. Compárala con el original antes de quedarte con ella.
                                </p>
                            )}
                            {choice === 'ai' && <p className='text-xs text-muted-foreground'>Se guardará marcada como “IA”: puede contener errores, sobre todo en el texto pequeño.</p>}

                            <div className='flex flex-wrap items-center gap-2'>
                                <Button type='button' variant='outline' size='sm' onClick={handleRedraw} disabled={ai.loading}>
                                    {ai.loading ? <Spinner /> : <MagicWandIcon />} {versions.ai ? 'Redibujar de nuevo' : 'Redibujar con IA'}
                                </Button>
                                <span className='text-xs text-muted-foreground'>
                                    Proporción {SHAPES[shapeFromAspect(aspect)].name.toLowerCase()} ({aspect.toFixed(2)})
                                </span>
                            </div>
                        </>
                    )}
                </div>

                <ResponsiveDialogFooter>
                    {step === 'corners' && (
                        <Button type='button' variant='outline' onClick={() => setStep('pick')}>
                            Otra foto
                        </Button>
                    )}
                    {step === 'treat' && (
                        <Button type='button' variant='outline' onClick={() => setStep('corners')}>
                            Ajustar esquinas
                        </Button>
                    )}
                    <Button type='button' variant='ghost' onClick={() => onOpenChange(false)}>
                        Cancelar
                    </Button>
                    {step === 'corners' && (
                        <Button type='button' onClick={handleStraighten} disabled={isWorking}>
                            {isWorking && <Spinner data-icon='inline-start' />}
                            Enderezar
                        </Button>
                    )}
                    {step === 'treat' && (
                        <Button type='button' onClick={handleConfirm} disabled={isWorking}>
                            {isWorking && <Spinner data-icon='inline-start' />}
                            Usar esta portada
                        </Button>
                    )}
                </ResponsiveDialogFooter>
            </ResponsiveDialogContent>
        </ResponsiveDialog>
    );
};
