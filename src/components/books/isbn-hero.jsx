import { ArrowsClockwiseIcon, BarcodeIcon, CheckCircleIcon, CheckIcon, MagicWandIcon, MagnifyingGlassIcon, WarningCircleIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Spinner } from '@/ui/spinner';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/tooltip';
import { PAPER } from '@/components/books/form-primitives';
import { IsbnInput } from '@/components/books/isbn-input';
import { cleanIsbn, parseIsbn } from '@/helpers/isbn';
import { cn } from '@/helpers/utils';

// The primary datum of a book: the ISBN. Type/paste it or scan the barcode, then "Autocompletar" runs the ISBN
// pipeline and fills the rest of the form (only empty fields unless told to replace). `status`:
// 'idle' | 'loading' | 'found' | 'empty' | 'error'; `summary` = { filled: string[], skipped: number }.
export const IsbnHero = ({ value, onChange, onScan, onAutofill, onReplace, status = 'idle', summary }) => {
    const length = cleanIsbn(value).length;
    const valid = Boolean(value && parseIsbn(value));
    const invalid = length >= 10 && !valid;
    const isLoading = status === 'loading';

    return (
        <section data-block='IsbnHero' className={cn(PAPER, 'relative flex flex-col gap-3 overflow-hidden p-4')}>
            <div className='flex items-center gap-2'>
                <span className='flex-center size-7 shrink-0 rounded-lg bg-brand/10 text-brand [&>svg]:size-4'>
                    <BarcodeIcon />
                </span>
                <h2 className='font-merriweather text-sm'>ISBN</h2>
            </div>

            <div className='flex flex-col gap-2 sm:flex-row'>
                <div className='relative flex-1'>
                    <IsbnInput
                        value={value}
                        onChange={onChange}
                        placeholder='978 …'
                        aria-label='ISBN'
                        aria-invalid={invalid}
                        onKeyDown={event => {
                            if (event.key === 'Enter' && valid) {
                                event.preventDefault();
                                onAutofill();
                            }
                        }}
                        className='pr-20 tabular-nums'
                    />
                    <span className={cn('pointer-events-none absolute top-1/2 right-11 -translate-y-1/2 [&>svg]:size-4', { 'text-brand': valid, 'text-amber-500': invalid })}>
                        {valid && <CheckCircleIcon weight='fill' />}
                        {invalid && <WarningCircleIcon weight='fill' />}
                    </span>
                    <Tooltip>
                        <TooltipTrigger render={<Button type='button' variant='ghost' size='icon-sm' aria-label='Escanear código de barras' onClick={onScan} className='absolute top-1/2 right-1.5 -translate-y-1/2' />}>
                            <BarcodeIcon />
                        </TooltipTrigger>
                        <TooltipContent>Escanear código de barras</TooltipContent>
                    </Tooltip>
                </div>
                <div className='flex gap-2'>
                    <Button type='button' className='flex-1 sm:flex-none' disabled={!valid || isLoading} onClick={onAutofill}>
                        {isLoading ? <Spinner data-icon='inline-start' /> : <MagicWandIcon data-icon='inline-start' />}
                        Autocompletar
                    </Button>
                </div>
            </div>

            {status === 'found' && summary && (
                <div className='flex flex-wrap items-center gap-1.5'>
                    {summary.filled.map(label => (
                        <span key={label} className='inline-flex items-center gap-1 rounded-full bg-brand/10 px-2 py-0.5 text-xs text-brand [&>svg]:size-3'>
                            <CheckIcon weight='bold' /> {label}
                        </span>
                    ))}
                    {summary.filled.length === 0 && <span className='text-xs text-muted-foreground'>Todo estaba completo</span>}
                    {summary.skipped > 0 && (
                        <Button type='button' variant='ghost' size='xs' className='ml-auto text-muted-foreground' onClick={onReplace}>
                            <ArrowsClockwiseIcon /> Reemplazar todo
                        </Button>
                    )}
                </div>
            )}
            {status === 'empty' && (
                <p className='flex items-center gap-1.5 text-xs text-muted-foreground [&>svg]:size-3.5'>
                    <MagnifyingGlassIcon /> Sin datos para este ISBN
                </p>
            )}
            {status === 'error' && (
                <p className='flex items-center gap-1.5 text-xs text-destructive [&>svg]:size-3.5'>
                    <WarningCircleIcon /> No se pudo consultar
                </p>
            )}
        </section>
    );
};
