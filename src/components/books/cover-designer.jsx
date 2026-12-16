import { AlignCenterHorizontalIcon, ArrowUUpLeftIcon, FrameCornersIcon, PaletteIcon, TextAaIcon, TextAlignCenterIcon, TextAlignLeftIcon, TextAlignRightIcon, UserIcon, ArrowLineDownIcon, ArrowLineUpIcon } from '@phosphor-icons/react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/ui/tabs';
import { Button } from '@/ui/button';
import { CoverArt } from '@/components/books/cover-art';
import { ColorTile } from '@/components/books/spine-designer';
import { FieldRow, IconAction, IconSegments, PillToggle, SliderField } from '@/components/books/form-primitives';
import { COVER_DECORS, normalizeCoverDesign } from '@/helpers/cover-design';
import { SCALE_MAX, SCALE_MIN, SPINE_FONTS } from '@/helpers/spine-design';
import { cn } from '@/helpers/utils';

const ALIGNS = [
    { id: 'left', label: 'Texto a la izquierda', icon: TextAlignLeftIcon },
    { id: 'center', label: 'Texto centrado', icon: TextAlignCenterIcon },
    { id: 'right', label: 'Texto a la derecha', icon: TextAlignRightIcon },
];

const VALIGNS = [
    { id: 'top', label: 'Arriba', icon: ArrowLineUpIcon },
    { id: 'center', label: 'Al centro', icon: AlignCenterHorizontalIcon },
    { id: 'bottom', label: 'Abajo', icon: ArrowLineDownIcon },
];

// Editor for a book that has no cover image: colors, type, layout and ornament, like the spine designer.
// `design` = books.cover_design (null = none yet); every change calls onChange(next); onChange(null) removes it.
// The live preview is the cover shown beside the tabs; a small one repeats here for mobile.
export const CoverDesigner = ({ book, design, onChange }) => {
    if (!design) {
        return (
            <div data-block='CoverDesigner' className='flex flex-col items-start gap-3'>
                <p className='text-sm text-muted-foreground'>Este libro no tiene portada. Diséñala con colores, tipografía y un adorno.</p>
                <Button type='button' variant='outline' size='sm' onClick={() => onChange({})}>
                    <PaletteIcon data-icon='inline-start' />
                    Diseñar portada
                </Button>
            </div>
        );
    }

    const current = normalizeCoverDesign(design);
    const set = patch => onChange({ ...design, ...patch });
    const scalePercent = Math.round(current.font_scale * 100);

    return (
        <div data-block='CoverDesigner' className='flex flex-col gap-4'>
            <div className='flex items-center gap-3'>
                <div className='aspect-book w-20 shrink-0 overflow-hidden rounded-md ring-1 ring-black/10 lg:hidden'>
                    <CoverArt book={book} design={design} />
                </div>
                <Button type='button' variant='ghost' size='sm' onClick={() => onChange(null)} className='ml-auto'>
                    <ArrowUUpLeftIcon data-icon='inline-start' />
                    Quitar diseño
                </Button>
            </div>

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

                <TabsContent value='color' className='grid grid-cols-2 gap-2 sm:grid-cols-4'>
                    <ColorTile label='Fondo' value={current.bg} onChange={value => set({ bg: value })} />
                    <ColorTile label='Degradado' value={current.bg2 ?? current.bg} onChange={value => set({ bg2: value })} auto={!current.bg2} onAuto={() => set({ bg2: undefined })} autoLabel='Sin' />
                    <ColorTile label='Texto' value={current.text_color} onChange={value => set({ text_color: value })} />
                    <ColorTile label='Adorno' value={current.accent_color} onChange={value => set({ accent_color: value })} />
                </TabsContent>

                <TabsContent value='text' className='flex flex-col gap-4'>
                    <div className='grid grid-cols-2 gap-2 sm:grid-cols-5'>
                        {SPINE_FONTS.map(font => {
                            const active = current.font === font.id;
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
                        {current.font_scale !== 1 && <IconAction label='Restablecer tamaño' icon={ArrowUUpLeftIcon} size='icon-sm' onClick={() => set({ font_scale: 1 })} />}
                    </div>
                    <div className='flex flex-wrap items-center gap-3'>
                        <IconSegments value={current.align} options={ALIGNS} onChange={value => set({ align: value })} />
                        <IconSegments value={current.valign} options={VALIGNS} onChange={value => set({ valign: value })} />
                        <PillToggle active={current.show_author} icon={UserIcon} onClick={() => set({ show_author: !current.show_author })}>
                            Autor
                        </PillToggle>
                    </div>
                </TabsContent>

                <TabsContent value='decor'>
                    <FieldRow as='div'>
                        <div className='grid grid-cols-4 gap-2'>
                            {COVER_DECORS.map(decor => {
                                const active = current.decor === decor.id;
                                return (
                                    <button
                                        key={decor.id}
                                        type='button'
                                        aria-pressed={active}
                                        aria-label={decor.label}
                                        onClick={() => set({ decor: decor.id })}
                                        className={cn('flex flex-col items-center gap-1 rounded-xl border p-1.5 transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50', {
                                            'border-brand bg-brand/10': active,
                                            'border-border/60 bg-background/50 hover:bg-brand/5': !active,
                                        })}
                                    >
                                        <span className='block aspect-book w-full overflow-hidden rounded-sm'>
                                            <CoverArt book={{ title: '', authors: [] }} design={{ ...design, decor: decor.id }} />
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
