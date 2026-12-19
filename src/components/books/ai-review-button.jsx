import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CaretRightIcon, SparkleIcon, StarIcon, WarningIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Spinner } from '@/ui/spinner';
import { Switch } from '@/ui/switch';
import { ResponsiveDialog, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogHeader, ResponsiveDialogTitle } from '@/ui/responsive-dialog';
import { canSearchWeb, isAIConfigured } from '@/services/ai';
import { generateEditionReview } from '@/services/book-review';
import { updateBookMutation } from '@/queries/books';
import { useLibraryData } from '@/providers/library-provider';

const CONFIDENCE = { alta: 'Confianza alta', media: 'Confianza media', baja: 'Confianza baja' };
const BASIS = { fuentes: 'según fuentes públicas', conocimiento: 'según el conocimiento del modelo', ambos: 'según fuentes y conocimiento del modelo' };

const RatingRow = ({ label, value, onChange }) => (
    <div className='flex items-center justify-between gap-3'>
        <span className='font-merriweather text-sm'>{label}</span>
        <div className='flex items-center'>
            {[1, 2, 3, 4, 5].map(star => (
                <button key={star} type='button' aria-label={`${star} estrellas`} onClick={() => onChange(value === star ? null : star)} className='rounded-full p-0.5 text-brand transition-transform outline-none hover:scale-110 focus-visible:ring-3 focus-visible:ring-ring/50 [&>svg]:size-5'>
                    <StarIcon weight={(value ?? 0) >= star ? 'fill' : 'regular'} />
                </button>
            ))}
        </div>
    </div>
);

// One quality block (translation or edition): my stars + notes (private), plus the AI's suggestion below.
const QualityBlock = ({ label, rating, notes, noteKey, ai, onRating, onNotes, onUseAi }) => (
    <div className='flex flex-col gap-2 rounded-xl border border-border/60 bg-muted/25 p-3'>
        <RatingRow label={label} value={rating} onChange={onRating} />
        <Input key={noteKey} defaultValue={notes ?? ''} placeholder='Tus notas' onBlur={event => event.target.value !== (notes ?? '') && onNotes(event.target.value || null)} />
        {ai && (
            <div className='flex animate-in flex-col gap-1 rounded-lg bg-background/70 p-2.5 text-xs duration-300 fade-in-0 slide-in-from-bottom-1'>
                <div className='flex items-center justify-between gap-2'>
                    <span className='inline-flex items-center gap-1 font-semibold text-brand [&>svg]:size-3'>
                        <SparkleIcon weight='fill' /> Reseña de la IA {ai.rating != null && <span className='ml-1 text-foreground'>{ai.rating}/5</span>}
                    </span>
                    {(ai.rating != null || ai.review) && (
                        <button type='button' onClick={onUseAi} className='text-brand transition-colors hover:underline'>
                            Usar como mía
                        </button>
                    )}
                </div>
                <p className='leading-relaxed text-foreground/80'>{ai.review}</p>
            </div>
        )}
    </div>
);

// Entry point (a striking card button, like bookworms') + dialog for the AI review of the translation and the edition.
// The review is shared (books.ai_review); "Usar como mía" copies it into my private reading row, and generating only
// fills my fields that are still empty, never overwriting what I wrote or rated.
export const AiReviewButton = ({ book, reading, translatorNames, onReading }) => {
    const { workspaceId } = useLibraryData();
    const queryClient = useQueryClient();
    const update = useMutation(updateBookMutation());
    const [open, setOpen] = useState(false);
    const [isGenerating, setIsGenerating] = useState(false);
    const [web, setWeb] = useState(false);
    const review = book.ai_review;
    const configured = isAIConfigured();
    const status = reading?.status ?? 'read';
    const mine = patch => onReading(status, patch);

    const applyEmpty = (data, row) => {
        const patch = {};
        if (row?.translation_rating == null && data.translation.rating != null) patch.translation_rating = data.translation.rating;
        if (!row?.translation_notes && data.translation.review) patch.translation_notes = data.translation.review;
        if (row?.edition_rating == null && data.edition.rating != null) patch.edition_rating = data.edition.rating;
        if (!row?.edition_notes && data.edition.review) patch.edition_notes = data.edition.review;
        return patch;
    };

    const handleGenerate = async () => {
        setIsGenerating(true);
        try {
            const data = await generateEditionReview({ book, translatorNames, web: web && canSearchWeb() });
            await update.mutateAsync({ id: book.id, patch: { ai_review: data } });
            await queryClient.invalidateQueries({ queryKey: ['books', workspaceId] });
            // Only touch my private fields if I already have a reading row (never mark a book as read from here).
            const patch = reading ? applyEmpty(data, reading) : {};
            if (Object.keys(patch).length > 0) await onReading(reading.status, patch);
            toast.success(reading && Object.keys(patch).length > 0 ? 'Reseña generada y campos vacíos rellenados' : 'Reseña generada');
        } catch (error) {
            toast.error(error.message ?? 'No se pudo generar la reseña');
        } finally {
            setIsGenerating(false);
        }
    };

    const useAi = kind => () => {
        const data = review[kind];
        onReading(status, kind === 'translation' ? { translation_rating: data.rating, translation_notes: data.review } : { edition_rating: data.rating, edition_notes: data.review });
        toast.success('Copiada a tu calificación');
    };

    return (
        <>
            <button
                type='button'
                data-block='AiReviewButton'
                onClick={() => setOpen(true)}
                className='group relative flex w-full items-center gap-3 overflow-hidden rounded-2xl border border-brand/25 bg-linear-to-br from-brand/12 via-card to-card p-3.5 text-left transition-all hover:border-brand/45 hover:shadow-md hover:shadow-brand/10 focus-visible:ring-3 focus-visible:ring-brand/30 focus-visible:outline-none active:translate-y-px'
            >
                <SparkleIcon aria-hidden weight='duotone' className='pointer-events-none absolute -top-3 -right-3 size-20 rotate-12 text-brand/10 transition-transform duration-500 group-hover:rotate-0 group-hover:scale-110' />
                <span className='relative flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand text-brand-foreground shadow-sm shadow-brand/30 transition-transform group-hover:scale-105'>
                    <SparkleIcon weight='fill' className='size-5' />
                </span>
                <span className='relative flex min-w-0 flex-1 flex-col gap-0.5'>
                    <span className='font-merriweather text-base leading-tight'>Reseña con IA</span>
                    <span className='text-xs text-muted-foreground'>{review ? `Generada el ${new Date(review.generated_at).toLocaleDateString('es-MX')}. Revísala o regenérala.` : 'Traducción y edición: impresión, erratas, fidelidad.'}</span>
                </span>
                <CaretRightIcon className='relative size-4 shrink-0 text-brand transition-transform group-hover:translate-x-0.5' />
            </button>

            <ResponsiveDialog open={open} onOpenChange={setOpen}>
                <ResponsiveDialogContent className='sm:max-w-xl'>
                    <ResponsiveDialogHeader>
                        <ResponsiveDialogTitle className='flex items-center gap-2 font-merriweather [&>svg]:size-4 [&>svg]:text-brand'>
                            <SparkleIcon weight='fill' /> Calidad de la traducción y de la edición
                        </ResponsiveDialogTitle>
                        <ResponsiveDialogDescription>Impresión, erratas, fidelidad de la traducción. Tus calificaciones son privadas; la reseña de la IA es una sugerencia, contrástala con tu ejemplar.</ResponsiveDialogDescription>
                    </ResponsiveDialogHeader>

                    <div className='flex max-h-[60svh] flex-col gap-3 overflow-y-auto px-4 pb-4 sm:max-h-[65vh] sm:px-0 sm:pb-0'>
                        {!configured && (
                            <p className='text-xs text-muted-foreground'>
                                Para usar la IA, <Link to='/settings' className='text-brand underline'>configura tu proveedor y tu API key en Ajustes</Link>.
                            </p>
                        )}
                        <div className='flex flex-wrap items-center gap-x-4 gap-y-2'>
                            <Button type='button' disabled={!configured || isGenerating} onClick={handleGenerate} className='bg-brand text-brand-foreground hover:bg-brand/90'>
                                {isGenerating ? <Spinner data-icon='inline-start' /> : <SparkleIcon />}
                                {isGenerating ? 'Generando…' : review ? 'Regenerar con IA' : 'Generar reseña'}
                            </Button>
                            {configured && canSearchWeb() && (
                                <label className='flex items-center gap-2 text-xs text-muted-foreground'>
                                    <Switch checked={web} onCheckedChange={setWeb} />
                                    Buscar también en la web (OpenRouter)
                                </label>
                            )}
                        </div>

                        <QualityBlock label='Traducción' rating={reading?.translation_rating} notes={reading?.translation_notes} noteKey={`tn-${reading?.updated_at}`} ai={review?.translation} onRating={value => mine({ translation_rating: value })} onNotes={value => mine({ translation_notes: value })} onUseAi={useAi('translation')} />
                        <QualityBlock label='Edición (impresión, erratas)' rating={reading?.edition_rating} notes={reading?.edition_notes} noteKey={`en-${reading?.updated_at}`} ai={review?.edition} onRating={value => mine({ edition_rating: value })} onNotes={value => mine({ edition_notes: value })} onUseAi={useAi('edition')} />

                        {review && (
                            <>
                                <div className='flex animate-in flex-col gap-1 text-[0.7rem] text-muted-foreground duration-300 fade-in-0'>
                                    <p>
                                        <span className='rounded bg-black/65 px-1 font-semibold text-white'>IA</span> {CONFIDENCE[review.confidence]} · {BASIS[review.basedOn]}
                                        {review.sources?.length > 0 && ` (${review.sources.join(', ')})`} · {review.model} · {new Date(review.generated_at).toLocaleDateString('es-MX')}
                                    </p>
                                    {review.caveats && (
                                        <p className='flex items-start gap-1 [&>svg]:mt-0.5 [&>svg]:size-3 [&>svg]:shrink-0'>
                                            <WarningIcon /> {review.caveats}
                                        </p>
                                    )}
                                    <p>Puede contener errores.</p>
                                </div>
                            </>
                        )}
                    </div>
                </ResponsiveDialogContent>
            </ResponsiveDialog>
        </>
    );
};
