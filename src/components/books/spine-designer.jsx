import { ArrowDownIcon, ArrowUpIcon, ArrowUUpLeftIcon, EqualsIcon, FrameCornersIcon, MagicWandIcon, MinusIcon, PaletteIcon, TextAaIcon, UserIcon } from '@phosphor-icons/react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/ui/tabs';
import { BookSpine } from '@/components/books/book-spine';
import { ColorSwatch, FieldRow, IconAction, IconSegments, PillToggle, SliderField } from '@/components/books/form-primitives';
import { SCALE_MAX, SCALE_MIN, SPINE_DECORS, SPINE_FONTS, normalizeSpineDesign } from '@/helpers/spine-design';
import { getSpineWidth } from '@/helpers/spine';
import { cn } from '@/helpers/utils';

const LINES = [
    { id: 1, label: 'Una línea', icon: MinusIcon },
    { id: 2, label: 'Doble línea', icon: EqualsIcon },
];

const ORIENTATIONS = [
    { id: 'up', label: 'Texto hacia arriba', icon: ArrowUpIcon },
    { id: 'down', label: 'Texto hacia abajo', icon: ArrowDownIcon },
];

// Placeholder neighbours so the spine reads as part of a shelf: blank spines, all one colour, with the
// same widths (from pages) and similar heights as real ones.
const NEIGHBOURS_LEFT = [
    { id: 'l1', pages: 180, h: 160 },
    { id: 'l2', pages: 320, h: 176 },
];
const NEIGHBOURS_RIGHT = [
    { id: 'r1', pages: 240, h: 150 },
    { id: 'r2', pages: 400, h: 168 },
    { id: 'r3', pages: 150, h: 156 },
];
const Neighbour = ({ pages, h }) => (
    <span aria-hidden style={{ '--w': `${getSpineWidth(pages)}px`, '--h': `${h}px` }} className='h-(--h) w-(--w) shrink-0 rounded-xs bg-foreground/10' />
);

// A small wooden ledge with the spine standing on it like the stands.
const Preview = ({ book, spine }) => (
    <div data-block='SpinePreview' className='relative flex h-52 items-end justify-center gap-1.5 overflow-hidden rounded-xl border border-border bg-muted/40 px-4 pb-3'>
        {NEIGHBOURS_LEFT.map(item => <Neighbour key={item.id} {...item} />)}
        <BookSpine book={{ ...book, spine }} />
        {NEIGHBOURS_RIGHT.map(item => <Neighbour key={item.id} {...item} />)}
        <span aria-hidden className='absolute inset-x-0 bottom-0 h-3 bg-foreground/15' />
    </div>
);

export const ColorTile = ({ label, value, onChange, auto, onAuto, autoLabel = 'Auto' }) => (
    <div className='flex flex-1 flex-col items-center gap-2 rounded-xl border border-border/60 bg-background/50 p-3'>
        <ColorSwatch value={value} onChange={onChange} label={label} className='size-10' />
        <span className='text-xs font-medium text-muted-foreground'>{label}</span>
        {onAuto && (
            <PillToggle active={auto} icon={MagicWandIcon} onClick={onAuto} className='px-2 py-1'>
                {autoLabel}
            </PillToggle>
        )}
    </div>
);

// Spine design editor with a live preview on a real BookSpine. `spine` = books.spine; every change calls onSpine(next).
export const SpineDesigner = ({ book, spine, onSpine, spineColor, spineAuto, onSpineColor, onSpineAuto }) => {
    const design = normalizeSpineDesign(spine);
    const set = patch => onSpine({ ...spine, ...patch });
    const scalePercent = Math.round(design.font_scale * 100);

    return (
        <div data-block='SpineDesigner' className='flex flex-col gap-4'>
            <Preview book={book} spine={spine} />

            <Tabs defaultValue='color' className='gap-4'>
                <TabsList className='w-full group-data-[orientation=horizontal]/tabs:h-10'>
                    <TabsTrigger value='color'>
                        <PaletteIcon /> Color
                    </TabsTrigger>
                    <TabsTrigger value='text'>
                        <TextAaIcon /> Texto
                    </TabsTrigger>
                    <TabsTrigger value='decor'>
                        <FrameCornersIcon /> Adorno
                    </TabsTrigger>
                </TabsList>

                <TabsContent value='color' className='flex gap-2'>
                    <ColorTile
                        label='Lomo'
                        value={spineColor ?? '#8a6d4b'}
                        onChange={value => {
                            onSpineColor(value);
                            onSpineAuto(false);
                        }}
                        auto={spineAuto}
                        onAuto={() => onSpineAuto(true)}
                    />
                    <ColorTile label='Texto' value={design.text_color ?? '#ffffff'} onChange={value => set({ text_color: value })} auto={!spine.text_color} onAuto={() => set({ text_color: undefined })} />
                    <ColorTile label='Adorno' value={design.accent_color} onChange={value => set({ accent_color: value })} />
                </TabsContent>

                <TabsContent value='text' className='flex flex-col gap-4'>
                    <div className='grid grid-cols-2 gap-2 sm:grid-cols-5'>
                        {SPINE_FONTS.map(font => {
                            const active = design.font === font.id;
                            return (
                                <button
                                    key={font.id}
                                    type='button'
                                    aria-pressed={active}
                                    onClick={() => set({ font: font.id })}
                                    className={cn('flex flex-col items-center gap-0.5 rounded-xl border px-2 py-2 transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50', {
                                        'border-brand bg-brand/10 text-brand': active,
                                        'border-border/60 bg-background/50 hover:bg-brand/5': !active,
                                    })}
                                >
                                    <span style={{ fontFamily: font.family, fontWeight: font.weight }} className='text-2xl leading-none'>
                                        Aa
                                    </span>
                                    <span className='max-w-full truncate text-[0.65rem] text-muted-foreground'>{font.label}</span>
                                </button>
                            );
                        })}
                    </div>

                    <div className='flex items-center gap-2'>
                        <SliderField
                            className='flex-1'
                            icon={TextAaIcon}
                            min={Math.round(SCALE_MIN * 100)}
                            max={Math.round(SCALE_MAX * 100)}
                            step={5}
                            unit='%'
                            value={scalePercent}
                            onChange={value => value !== '' && set({ font_scale: Math.min(SCALE_MAX, Math.max(SCALE_MIN, Number(value) / 100)) })}
                        />
                        {design.font_scale !== 1 && <IconAction label='Restablecer tamaño' icon={ArrowUUpLeftIcon} size='icon-sm' onClick={() => set({ font_scale: 1 })} />}
                    </div>

                    <div className='flex flex-wrap items-center gap-3'>
                        <IconSegments value={design.lines} options={LINES} onChange={value => set({ lines: value })} />
                        <IconSegments value={design.orientation} options={ORIENTATIONS} onChange={value => set({ orientation: value })} />
                        <PillToggle active={design.show_author} icon={UserIcon} onClick={() => set({ show_author: !design.show_author })}>
                            Autor
                        </PillToggle>
                    </div>
                </TabsContent>

                <TabsContent value='decor'>
                    <FieldRow as='div'>
                        <div className='grid grid-cols-4 gap-2'>
                            {SPINE_DECORS.map(decor => {
                                const active = design.decor === decor.id;
                                return (
                                    <button
                                        key={decor.id}
                                        type='button'
                                        aria-pressed={active}
                                        aria-label={decor.label}
                                        onClick={() => set({ decor: decor.id, band: undefined })}
                                        className={cn('flex flex-col items-center gap-1 rounded-xl border p-1.5 transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50', {
                                            'border-brand bg-brand/10': active,
                                            'border-border/60 bg-background/50 hover:bg-brand/5': !active,
                                        })}
                                    >
                                        <span className='relative block h-16 w-full overflow-hidden rounded-md bg-muted/50'>
                                            <span className='absolute top-1 left-1/2 origin-top -translate-x-1/2 scale-[0.32]'>
                                                <BookSpine book={{ ...book, title: '', authors: [], pages: 260, id: 'decor-thumb', spine: { ...spine, decor: decor.id } }} />
                                            </span>
                                        </span>
                                        <span className='line-clamp-2 min-h-7 max-w-full text-center text-[0.65rem] leading-tight text-muted-foreground'>{decor.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </FieldRow>
                </TabsContent>
            </Tabs>
        </div>
    );
};
