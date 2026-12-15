import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ResponsiveDialog, ResponsiveDialogContent, ResponsiveDialogFooter, ResponsiveDialogHeader, ResponsiveDialogTitle } from '@/ui/responsive-dialog';
import { Button } from '@/ui/button';
import { Slider } from '@/ui/slider';
import { Switch } from '@/ui/switch';
import { Spinner } from '@/ui/spinner';
import { Plank, StandFrame } from '@/components/stands/stand-frame';
import { updateStandMutation } from '@/queries/stands';
import { useLibraryData } from '@/providers/library-provider';
import { DEFAULT_PRESET, FLOORS, STAND_PRESETS, WALL_PATTERNS, WALL_SWATCHES, darken, floorId, hasWood, lacquer, marble, metal, resolveStyle, setIn, wood } from '@/helpers/stand-style';
import { cn } from '@/helpers/utils';

const SPINES = ['#7a4b3a', '#2f5560', '#b08d57', '#4e6b52', '#8a3b3b', '#3c3f5c', '#c4a77d', '#5a4a6b'];

// Fake books so the preview shows the furniture even when the stand is empty.
const FakeShelf = ({ offset = 0, compact }) => (
    <>
        <div className={cn('flex items-end gap-1 px-3', { 'h-9 px-1.5 pt-1': compact, 'h-24 pt-3': !compact })}>
            {SPINES.map((color, index) => (
                <span
                    key={index}
                    style={{ '--c': color, '--h': `${70 + ((index + offset) * 13) % 28}%` }}
                    className={cn('h-(--h) rounded-[2px] bg-(--c) shadow-[0_0.2rem_0.35rem_rgb(0_0_0/0.35)]', { 'w-1.5': compact, 'w-5': !compact })}
                />
            ))}
        </div>
        <Plank />
    </>
);

const Preview = ({ style, compact = false }) => (
    <StandFrame style={style} compact={compact}>
        <FakeShelf compact={compact} />
        <FakeShelf compact={compact} offset={3} />
    </StandFrame>
);

const Section = ({ title, children }) => (
    <section className='flex flex-col gap-2'>
        <h3 className='font-merriweather text-sm text-brand'>{title}</h3>
        {children}
    </section>
);

const Chip = ({ active, onClick, children }) => (
    <button
        type='button'
        onClick={onClick}
        className={cn('rounded-full border px-3 py-1 text-xs transition-colors', {
            'border-brand bg-brand/10 text-brand': active,
            'border-border hover:bg-brand/5': !active,
        })}
    >
        {children}
    </button>
);

const Swatch = ({ color, active, onClick, label }) => (
    <button
        type='button'
        aria-label={label}
        onClick={onClick}
        style={{ '--c': color }}
        className={cn('size-7 rounded-full border bg-(--c) shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1)]', { 'ring-2 ring-brand ring-offset-2 ring-offset-background': active })}
    />
);

const SliderRow = ({ label, value, min, max, step, onChange }) => (
    <label className='flex items-center gap-3 text-sm'>
        <span className='w-24 shrink-0'>{label}</span>
        <Slider value={value} min={min} max={max} step={step} onValueChange={next => onChange(Array.isArray(next) ? next[0] : next)} />
    </label>
);

const SwitchRow = ({ label, checked, onChange }) => (
    <label className='flex items-center justify-between gap-3 text-sm'>
        {label}
        <Switch checked={checked} onCheckedChange={onChange} />
    </label>
);

const BACKS = { open: 'Abierto (se ve la pared)', solid: 'Cerrado', slats: 'Listones' };
const MATERIALS = { wood: 'Madera', lacquer: 'Laca', metal: 'Metal', gold: 'Dorado', marble: 'Mármol' };
const FRAMES = { panel: 'Paneles', tube: 'Tubo' };

const materialId = material => (material.kind === 'metal' && (material.shine ?? 0) > 0.3 ? 'gold' : material.kind);

const makeMaterial = (id, previous) => {
    if (id === 'wood') return previous.kind === 'wood' ? previous : wood(65, 0.6, 0.07);
    if (id === 'lacquer') return lacquer('#f6f3ee');
    if (id === 'metal') return metal('#2b2d30');
    if (id === 'gold') return metal('#c9a227', 0.55);
    return marble();
};

// Design editor for a stand: presets, wall (solid color or wallpaper), furniture material and back.
// Edits are kept as { preset, ...overrides } in stands.style.
export const StandDesignDialog = ({ open, onOpenChange, stand }) => {
    const { workspaceId } = useLibraryData();
    const queryClient = useQueryClient();
    const update = useMutation(updateStandMutation());
    const [draft, setDraft] = useState({});

    useEffect(() => {
        if (open) setDraft(stand?.style ?? {});
    }, [open, stand]);

    const style = useMemo(() => resolveStyle(draft), [draft]);
    const set = (path, value) => setDraft(current => setIn(current, path, value));
    const frameMaterial = style.frame.material;
    const shelfMaterial = style.shelf.material;
    const activePreset = draft.preset ?? DEFAULT_PRESET;

    const setFrameMaterial = id => {
        const next = makeMaterial(id, style.frame.material);
        setDraft(current => {
            const withFrame = setIn(current, 'frame.material', next);
            return setIn(withFrame, 'back.material', id === 'wood' ? wood(next.hue ?? 65, Math.max(0.15, (next.lightness ?? 0.6) - 0.08), next.chroma ?? 0.07) : { ...next, color: next.color ? darken(next.color, 0.05) : next.color });
        });
    };

    const setFrameColor = color => {
        set('frame.material.color', color);
        set('back.material.color', darken(color, 0.06));
    };

    const handleSave = async () => {
        try {
            await update.mutateAsync({ id: stand.id, patch: { style: draft } });
            await queryClient.invalidateQueries({ queryKey: ['stands', workspaceId] });
            toast.success('Diseño guardado');
            onOpenChange(false);
        } catch (error) {
            toast.error(error.message ?? 'No se pudo guardar el diseño');
        }
    };

    const woodPart = [frameMaterial, shelfMaterial, style.back.material].find(material => material.kind === 'wood');
    const tone = style.tone ?? { hue: woodPart?.hue ?? 65, lightness: woodPart?.lightness ?? 0.6 };

    return (
        <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
            <ResponsiveDialogContent data-block='StandDesignDialog' className='sm:max-w-2xl'>
                <ResponsiveDialogHeader>
                    <ResponsiveDialogTitle className='font-merriweather'>Diseñar “{stand?.name}”</ResponsiveDialogTitle>
                </ResponsiveDialogHeader>

                <div className='flex max-h-[70dvh] flex-col gap-5 overflow-y-auto px-4 pb-2 sm:px-0'>
                    <div className='sticky top-0 z-30'>
                        <Preview style={draft} />
                    </div>

                    <Section title='Estilo'>
                        <div className='grid grid-cols-3 gap-2 sm:grid-cols-5'>
                            {STAND_PRESETS.map(item => (
                                <button
                                    key={item.id}
                                    type='button'
                                    onClick={() => setDraft({ preset: item.id })}
                                    className={cn('flex flex-col gap-1 rounded-xl p-1 text-left text-xs transition-colors hover:bg-brand/5', { 'ring-2 ring-brand': activePreset === item.id })}
                                >
                                    <Preview style={{ preset: item.id }} compact />
                                    <span className='px-1'>{item.name}</span>
                                </button>
                            ))}
                        </div>
                    </Section>

                    <Section title='Pared'>
                        <div className='flex flex-wrap gap-1.5'>
                            {WALL_PATTERNS.map(item => (
                                <Chip key={item.id} active={style.wall.pattern === item.id} onClick={() => set('wall.pattern', item.id)}>
                                    {item.name}
                                </Chip>
                            ))}
                        </div>
                        <div className='flex flex-wrap items-center gap-2'>
                            {WALL_SWATCHES.map(item => (
                                <Swatch
                                    key={item.name}
                                    label={item.name}
                                    color={item.color}
                                    active={style.wall.color === item.color}
                                    onClick={() => setDraft(current => setIn(setIn(current, 'wall.color', item.color), 'wall.ink', item.ink))}
                                />
                            ))}
                            <label className='flex items-center gap-1.5 text-xs text-muted-foreground'>
                                Otro
                                <input
                                    type='color'
                                    value={style.wall.color}
                                    onChange={event => setDraft(current => setIn(setIn(current, 'wall.color', event.target.value), 'wall.ink', darken(event.target.value, 0.07)))}
                                    className='size-7 cursor-pointer rounded-full border bg-transparent p-0'
                                />
                            </label>
                        </div>
                        {!['solid', 'plaster', 'concrete'].includes(style.wall.pattern) && (
                            <>
                                <label className='flex items-center gap-2 text-xs text-muted-foreground'>
                                    Color del dibujo
                                    <input type='color' value={style.wall.ink} onChange={event => set('wall.ink', event.target.value)} className='size-7 cursor-pointer rounded-full border bg-transparent p-0' />
                                </label>
                                <SliderRow label='Escala' value={style.wall.scale ?? 1} min={0.5} max={2.5} step={0.1} onChange={value => set('wall.scale', value)} />
                            </>
                        )}
                    </Section>

                    <Section title='Librero'>
                        <p className='text-xs text-muted-foreground'>Marco</p>
                        <div className='flex flex-wrap items-center gap-1.5'>
                            {Object.entries(MATERIALS).map(([id, label]) => (
                                <Chip key={id} active={materialId(frameMaterial) === id} onClick={() => setFrameMaterial(id)}>
                                    {label}
                                </Chip>
                            ))}
                            {['lacquer', 'metal'].includes(frameMaterial.kind) && (
                                <input type='color' value={frameMaterial.color ?? '#f6f3ee'} onChange={event => setFrameColor(event.target.value)} className='size-7 cursor-pointer rounded-full border bg-transparent p-0' />
                            )}
                        </div>
                        <p className='text-xs text-muted-foreground'>Repisas</p>
                        <div className='flex flex-wrap items-center gap-1.5'>
                            {Object.entries(MATERIALS).map(([id, label]) => (
                                <Chip key={id} active={materialId(shelfMaterial) === id} onClick={() => set('shelf.material', makeMaterial(id, shelfMaterial))}>
                                    {label}
                                </Chip>
                            ))}
                            {['lacquer', 'metal'].includes(shelfMaterial.kind) && (
                                <input type='color' value={shelfMaterial.color ?? '#f6f3ee'} onChange={event => set('shelf.material.color', event.target.value)} className='size-7 cursor-pointer rounded-full border bg-transparent p-0' />
                            )}
                        </div>
                        {hasWood(style) && (
                            <>
                                <SliderRow label='Tono' value={tone.hue} min={20} max={100} step={1} onChange={hue => set('tone', { ...tone, hue })} />
                                <SliderRow label='Claridad' value={tone.lightness} min={0.1} max={0.9} step={0.01} onChange={lightness => set('tone', { ...tone, lightness })} />
                            </>
                        )}
                        <div className='flex flex-wrap items-center gap-1.5'>
                            <span className='mr-1 text-sm'>Estructura</span>
                            {Object.entries(FRAMES).map(([id, label]) => (
                                <Chip key={id} active={style.frame.type === id} onClick={() => set('frame.type', id)}>
                                    {label}
                                </Chip>
                            ))}
                        </div>
                        <SwitchRow label='Remate en arco' checked={Boolean(style.frame.arch)} onChange={value => set('frame.arch', value)} />
                        <SwitchRow label='Marco (costados y tapa)' checked={style.frame.visible} onChange={value => set('frame.visible', value)} />
                        <SliderRow label='Grosor marco' value={style.frame.thickness ?? 1} min={0.5} max={1.8} step={0.05} onChange={value => set('frame.thickness', value)} />
                        <SliderRow label='Grosor repisas' value={style.shelf.thickness ?? 1} min={0.5} max={1.8} step={0.05} onChange={value => set('shelf.thickness', value)} />
                        <div className='flex flex-wrap items-center gap-1.5'>
                            <span className='mr-1 text-sm'>Fondo</span>
                            {Object.entries(BACKS).map(([id, label]) => (
                                <Chip key={id} active={style.back.type === id} onClick={() => set('back.type', id)}>
                                    {label}
                                </Chip>
                            ))}
                        </div>
                        <div className='flex flex-wrap items-center gap-1.5'>
                            <span className='mr-1 text-sm'>Piso</span>
                            {Object.entries(FLOORS).map(([id, item]) => (
                                <Chip key={id} active={floorId(style.floor) === id} onClick={() => set('floor', item.value)}>
                                    {item.name}
                                </Chip>
                            ))}
                        </div>
                        <SwitchRow label='Luz de ventana' checked={Boolean(style.extras.sunlight)} onChange={value => set('extras.sunlight', value)} />
                        <SwitchRow label='Moldura superior' checked={style.extras.crown} onChange={value => set('extras.crown', value)} />
                        <SwitchRow label='Luz cálida arriba' checked={style.extras.lighting} onChange={value => set('extras.lighting', value)} />
                    </Section>
                </div>

                <ResponsiveDialogFooter>
                    <Button type='button' variant='ghost' onClick={() => setDraft({ preset: activePreset })}>
                        Restablecer estilo
                    </Button>
                    <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
                        Cancelar
                    </Button>
                    <Button type='button' onClick={handleSave} disabled={update.isPending}>
                        {update.isPending && <Spinner data-icon='inline-start' />}
                        Guardar
                    </Button>
                </ResponsiveDialogFooter>
            </ResponsiveDialogContent>
        </ResponsiveDialog>
    );
};
