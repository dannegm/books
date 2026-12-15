import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { SparkleIcon, StarIcon, WarningIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Spinner } from '@/ui/spinner';
import { Switch } from '@/ui/switch';
import { canSearchWeb, isAIConfigured } from '@/services/ai';
import { generateEditionReview } from '@/services/book-review';
import { updateBookMutation } from '@/queries/books';
import { useLibraryData } from '@/providers/library-provider';
import { cn } from '@/helpers/utils';

const RatingRow = ({ label, value, onChange }) => (
    <div className='flex items-center justify-between gap-3'>
        <span className='font-merriweather text-xs'>{label}</span>
        <div className='flex items-center'>
            {[1, 2, 3, 4, 5].map(star => (
                <button key={star} type='button' aria-label={`${star} estrellas`} onClick={() => onChange(value === star ? null : star)} className='rounded-full p-0.5 text-brand transition-transform outline-none hover:scale-110 focus-visible:ring-3 focus-visible:ring-ring/50 [&>svg]:size-5'>
                    <StarIcon weight={(value ?? 0) >= star ? 'fill' : 'regular'} />
                </button>
            ))}
        </div>
    </div>
);

const CONFIDENCE = { alta: 'Confianza alta', media: 'Confianza media', baja: 'Confianza baja' };
const BASIS = { fuentes: 'según fuentes públicas', conocimiento: 'según el conocimiento del modelo', ambos: 'según fuentes y conocimiento del modelo' };

// One quality block (translation or edition): my stars + notes, plus the AI's suggestion below.
const QualityBlock = ({ label, rating, notes, ai, onRating, onNotes, onUseAi, disabled, noteKey }) => (
    <div className='flex flex-col gap-2'>
        <RatingRow label={label} value={rating} onChange={onRating} />
        <Input key={noteKey} defaultValue={notes ?? ''} disabled={disabled} placeholder='Tus notas' onBlur={event => event.target.value !== (notes ?? '') && onNotes(event.target.value || null)} />
        {ai && (
            <div className='flex flex-col gap-1 rounded-xl bg-background/70 p-2.5 text-xs'>
                <div className='flex items-center justify-between gap-2'>
                    <span className='inline-flex items-center gap-1 font-semibold text-brand [&>svg]:size-3'>
                        <SparkleIcon weight='fill' /> Reseña de la IA {ai.rating != null && <span className='ml-1 text-foreground'>{ai.rating}/5</span>}
                    </span>
                    {(ai.rating != null || ai.review) && (
                        <button type='button' onClick={onUseAi} className='text-brand hover:underline'>
                            Usar como mía
                        </button>
                    )}
                </div>
                <p className='leading-relaxed text-foreground/80'>{ai.review}</p>
            </div>
        )}
    </div>
);

// Callout for translation + edition quality: my own stars/notes (private, in book_reading) and an
// AI review (shared, books.ai_review) generated from the ficha + public APIs (+ optional web).
export const EditionQualityCallout = ({ book, reading, translatorNames, onReading }) => {
    const { workspaceId } = useLibraryData();
    const queryClient = useQueryClient();
    const update = useMutation(updateBookMutation());
    const [isGenerating, setIsGenerating] = useState(false);
    const [web, setWeb] = useState(false);
    const review = book.ai_review;
    const configured = isAIConfigured();
    const status = reading?.status ?? 'read';

    const mine = (kind, patch) => onReading(status, patch);

    // Fill only what is still empty so the AI never overwrites what I wrote or rated.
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
    };

    return (
        <div data-block='EditionQualityCallout' className='flex flex-col gap-4 rounded-2xl border border-brand/25 bg-brand/5 p-4 shadow-sm shadow-black/5'>
            <div className='flex flex-wrap items-start justify-between gap-2'>
                <div className='min-w-0'>
                    <h3 className='font-merriweather text-sm text-brand'>Calidad de la traducción y de la edición</h3>
                    <p className='text-xs text-muted-foreground'>Impresión, erratas, fidelidad de la traducción. Tus calificaciones son privadas.</p>
                </div>
                <Button type='button' size='sm' variant='outline' disabled={!configured || isGenerating} onClick={handleGenerate}>
                    {isGenerating ? <Spinner data-icon='inline-start' /> : <SparkleIcon />}
                    {review ? 'Regenerar con IA' : 'Rellenar con IA'}
                </Button>
            </div>

            {!configured && (
                <p className='text-xs text-muted-foreground'>
                    Para usar la IA, <Link to='/settings' className='text-brand underline'>configura tu proveedor y tu API key en Ajustes</Link>.
                </p>
            )}
            {configured && canSearchWeb() && (
                <label className='flex items-center gap-2 text-xs text-muted-foreground'>
                    <Switch checked={web} onCheckedChange={setWeb} />
                    Buscar también en la web (OpenRouter)
                </label>
            )}

            <QualityBlock
                label='Traducción'
                rating={reading?.translation_rating}
                notes={reading?.translation_notes}
                noteKey={`tn-${reading?.updated_at}`}
                ai={review?.translation}
                onRating={value => mine('translation', { translation_rating: value })}
                onNotes={value => mine('translation', { translation_notes: value })}
                onUseAi={useAi('translation')}
            />
            <QualityBlock
                label='Edición (impresión, erratas)'
                rating={reading?.edition_rating}
                notes={reading?.edition_notes}
                noteKey={`en-${reading?.updated_at}`}
                ai={review?.edition}
                onRating={value => mine('edition', { edition_rating: value })}
                onNotes={value => mine('edition', { edition_notes: value })}
                onUseAi={useAi('edition')}
            />

            {review && (
                <div className={cn('flex flex-col gap-1 text-[0.7rem] text-muted-foreground')}>
                    <p>
                        <span className='rounded bg-black/65 px-1 font-semibold text-white'>IA</span> {CONFIDENCE[review.confidence]} · {BASIS[review.basedOn]}
                        {review.sources?.length > 0 && ` (${review.sources.join(', ')})`} · {review.model} · {new Date(review.generated_at).toLocaleDateString('es-MX')}
                    </p>
                    {review.caveats && (
                        <p className='flex items-start gap-1 [&>svg]:mt-0.5 [&>svg]:size-3 [&>svg]:shrink-0'>
                            <WarningIcon /> {review.caveats}
                        </p>
                    )}
                    <p>Puede contener errores: contrasta con lo que ves en tu ejemplar.</p>
                </div>
            )}
        </div>
    );
};
