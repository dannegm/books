import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react';
import { Slider } from '@/ui/slider';
import { BookSpine } from '@/components/books/book-spine';
import { SCALE_MAX, SCALE_MIN, SPINE_DECORS, SPINE_FONTS, normalizeSpineDesign } from '@/helpers/spine-design';
import { cn } from '@/helpers/utils';

const Chip = ({ active, className, ...props }) => (
    <button type='button' className={cn('rounded-full border px-2.5 py-0.5 text-xs transition-colors', { 'border-brand bg-brand/10 text-brand': active, 'border-border hover:bg-muted': !active }, className)} {...props} />
);

const Group = ({ label, children }) => (
    <div className='flex flex-col gap-1.5'>
        <span className='text-xs font-medium text-muted-foreground'>{label}</span>
        {children}
    </div>
);

// Spine design editor with live preview. `value` = books.spine; every change calls onChange(next).
export const SpineDesigner = ({ book, spine, onSpine, spineColor, spineAuto, onSpineColor, onSpineAuto }) => {
    const design = normalizeSpineDesign(spine);
    const set = patch => onSpine({ ...spine, ...patch });
    const scale = design.font_scale;

    return (
        <div data-block='SpineDesigner' className='flex flex-col gap-4 sm:flex-row'>
            <div className='flex shrink-0 items-end justify-center gap-3 rounded-2xl bg-muted/40 px-6 py-4 sm:self-start'>
                <BookSpine book={{ ...book, spine }} />
                <BookSpine book={{ ...book, spine, id: `${book.id}-b`, pages: 120 }} className='opacity-60' />
            </div>

            <div className='flex min-w-0 flex-1 flex-col gap-3'>
                <Group label='Colores'>
                    <div className='flex flex-wrap items-center gap-2 text-xs'>
                        <label className='flex items-center gap-1.5'>
                            Lomo
                            <input type='color' value={spineColor ?? '#8a6d4b'} onChange={event => { onSpineColor(event.target.value); onSpineAuto(false); }} className='size-7 cursor-pointer rounded-full border bg-transparent p-0' />
                        </label>
                        <Chip active={spineAuto} onClick={() => onSpineAuto(true)}>
                            Automático (de la portada)
                        </Chip>
                        <label className='flex items-center gap-1.5'>
                            Texto
                            <input type='color' value={design.text_color ?? '#ffffff'} onChange={event => set({ text_color: event.target.value })} className='size-7 cursor-pointer rounded-full border bg-transparent p-0' />
                        </label>
                        {spine.text_color && (
                            <button type='button' onClick={() => set({ text_color: undefined })} className='underline'>
                                Auto
                            </button>
                        )}
                        <label className='flex items-center gap-1.5'>
                            Adorno
                            <input type='color' value={design.accent_color} onChange={event => set({ accent_color: event.target.value })} className='size-7 cursor-pointer rounded-full border bg-transparent p-0' />
                        </label>
                    </div>
                </Group>

                <Group label='Tipografía'>
                    <div className='flex flex-wrap gap-1.5'>
                        {SPINE_FONTS.map(font => (
                            <Chip key={font.id} active={design.font === font.id} onClick={() => set({ font: font.id })} style={{ fontFamily: font.family, fontWeight: font.weight }}>
                                {font.label}
                            </Chip>
                        ))}
                    </div>
                </Group>

                <Group label={`Tamaño del texto (${Math.round(scale * 100)} %)`}>
                    <div className='flex items-center gap-3'>
                        <span className='text-xs'>A</span>
                        <Slider min={SCALE_MIN} max={SCALE_MAX} step={0.05} value={[scale]} onValueChange={value => set({ font_scale: Array.isArray(value) ? value[0] : value })} />
                        <span className='text-base'>A</span>
                        {scale !== 1 && (
                            <button type='button' aria-label='Restablecer tamaño' onClick={() => set({ font_scale: 1 })} className='text-muted-foreground [&>svg]:size-4'>
                                <ArrowCounterClockwiseIcon />
                            </button>
                        )}
                    </div>
                </Group>

                <Group label='Texto'>
                    <div className='flex flex-wrap gap-1.5'>
                        <Chip active={design.lines === 1} onClick={() => set({ lines: 1 })}>
                            Una línea
                        </Chip>
                        <Chip active={design.lines === 2} onClick={() => set({ lines: 2 })}>
                            Doble línea
                        </Chip>
                        <Chip active={design.orientation === 'up'} onClick={() => set({ orientation: 'up' })}>
                            Texto ↑
                        </Chip>
                        <Chip active={design.orientation === 'down'} onClick={() => set({ orientation: 'down' })}>
                            Texto ↓
                        </Chip>
                        <Chip active={design.show_author} onClick={() => set({ show_author: !design.show_author })}>
                            Mostrar autor
                        </Chip>
                    </div>
                </Group>

                <Group label='Adornos'>
                    <div className='flex flex-wrap gap-1.5'>
                        {SPINE_DECORS.map(decor => (
                            <Chip key={decor.id} active={design.decor === decor.id} onClick={() => set({ decor: decor.id, band: undefined })}>
                                {decor.label}
                            </Chip>
                        ))}
                    </div>
                </Group>
            </div>
        </div>
    );
};
