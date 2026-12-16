import { useMemo, useState } from 'react';
import { useFloatingBar } from '@/hooks/use-floating-bar';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/ui/button';
import { Slider } from '@/ui/slider';
import { Switch } from '@/ui/switch';
import { Spinner } from '@/ui/spinner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/ui/tabs';
import { OptionSelect } from '@/components/books/form-primitives';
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

// A titled group: a flat bordered list of rows split by hairlines.
const Group = ({ title, children }) => (
    <section className='flex flex-col gap-2'>
        <h3 className='px-1 text-xs font-medium text-muted-foreground'>{title}</h3>
        <div className='flex flex-col divide-y divide-border/60 overflow-hidden rounded-xl border border-border bg-card'>{children}</div>
    </section>
);

// Label on the left, control on the right. `stack` puts the control under the label (swatch rows).
const Row = ({ label, hint, stack = false, children }) => (
    <div className={cn('flex min-h-12 gap-3 px-3 py-2', { 'items-center justify-between': !stack, 'flex-col': stack })}>
        <div className='flex min-w-0 flex-col'>
            <span className='text-sm'>{label}</span>
            {hint && <span className='text-xs text-muted-foreground'>{hint}</span>}
        </div>
        <div className={cn('flex min-w-0 items-center gap-2', { 'shrink-0': !stack, 'flex-wrap': stack })}>{children}</div>
    </div>
);

const Segmented = ({ value, options, onChange }) => (
    <div role='radiogroup' className='inline-flex gap-0.5 rounded-lg bg-muted p-0.5'>
        {options.map(option => (
            <button
                key={option.value}
                type='button'
                role='radio'
                aria-checked={value === option.value}
                onClick={() => onChange(option.value)}
                className={cn('h-7 rounded-md border border-transparent px-2.5 text-xs font-medium transition-colors', {
                    'border-border bg-background text-foreground': value === option.value,
                    'text-muted-foreground hover:text-foreground': value !== option.value,
                })}
            >
                {option.label}
            </button>
        ))}
    </div>
);

const Swatch = ({ color, active, onClick, label }) => (
    <button
        type='button'
        aria-label={label}
        onClick={onClick}
        style={{ '--c': color }}
        className={cn('size-8 rounded-full border border-border bg-(--c)', { 'ring-2 ring-brand ring-offset-2 ring-offset-card': active })}
    />
);

const ColorInput = ({ value, onChange, label }) => (
    <input type='color' aria-label={label} value={value} onChange={event => onChange(event.target.value)} className='size-8 cursor-pointer rounded-full border border-border bg-transparent p-0' />
);

const SliderRow = ({ label, value, min, max, step, onChange }) => (
    <Row label={label}>
        <Slider className='data-[orientation=horizontal]:w-36 sm:data-[orientation=horizontal]:w-48' value={value} min={min} max={max} step={step} onValueChange={next => onChange(Array.isArray(next) ? next[0] : next)} />
    </Row>
);

const SwitchRow = ({ label, hint, checked, onChange }) => (
    <Row label={label} hint={hint}>
        <Switch checked={checked} onCheckedChange={onChange} />
    </Row>
);

const MATERIALS = { wood: 'Madera', lacquer: 'Laca', metal: 'Metal', gold: 'Dorado', marble: 'Mármol' };
const FRAMES = { panel: 'Paneles', tube: 'Tubo' };
const toOptions = map => Object.entries(map).map(([value, label]) => ({ value, label }));
const MATERIAL_OPTIONS = toOptions(MATERIALS);
const FRAME_OPTIONS = toOptions(FRAMES);
const BACK_OPTIONS = toOptions({ open: 'Abierto', solid: 'Cerrado', slats: 'Listones' });
const FLOOR_OPTIONS = Object.entries(FLOORS).map(([value, item]) => ({ value, label: item.name }));
const WALL_OPTIONS = WALL_PATTERNS.map(item => ({ value: item.id, label: item.name }));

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
export const StandDesigner = ({ stand, onDone, onCancel }) => {
    useFloatingBar();
    const { workspaceId } = useLibraryData();
    const queryClient = useQueryClient();
    const update = useMutation(updateStandMutation());
    const [draft, setDraft] = useState(stand?.style ?? {});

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
            onDone();
        } catch (error) {
            toast.error(error.message ?? 'No se pudo guardar el diseño');
        }
    };

    const woodPart = [frameMaterial, shelfMaterial, style.back.material].find(material => material.kind === 'wood');
    const tone = style.tone ?? { hue: woodPart?.hue ?? 65, lightness: woodPart?.lightness ?? 0.6 };

    return (
        <div data-block='StandDesigner' className='flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start lg:gap-8'>
            <div className='sticky top-[calc(var(--app-header-h)+4rem)] z-30 bg-background pb-2 lg:hidden'>
                <Preview style={draft} compact />
            </div>
            <div className='sticky top-[calc(var(--app-header-h)+4rem)] hidden lg:block'>
                <Preview style={draft} />
            </div>

            <div className='flex min-w-0 flex-col gap-4'>
            <Tabs defaultValue='style'>
            <TabsList className='w-full'>
                <TabsTrigger value='style'>Estilo</TabsTrigger>
                <TabsTrigger value='wall'>Entorno</TabsTrigger>
                <TabsTrigger value='furniture'>Librero</TabsTrigger>
                <TabsTrigger value='details'>Ambiente</TabsTrigger>
            </TabsList>

            <TabsContent value='style' className='flex flex-col gap-5 pt-3'>
                <div className='grid grid-cols-2 gap-3 sm:grid-cols-3'>
                    {STAND_PRESETS.map(item => (
                        <button
                            key={item.id}
                            type='button'
                            onClick={() => setDraft({ preset: item.id })}
                            className={cn('flex flex-col gap-1.5 rounded-xl border p-1.5 text-left text-xs transition-colors hover:bg-brand/5', {
                                'border-brand bg-brand/5': activePreset === item.id,
                                'border-border': activePreset !== item.id,
                            })}
                        >
                            <Preview style={{ preset: item.id }} compact />
                            <span className='px-1 pb-0.5 font-medium'>{item.name}</span>
                        </button>
                    ))}
                </div>
            </TabsContent>

            <TabsContent value='wall' className='flex flex-col gap-5 pt-3'>
                <Group title='Pared'>
                    <Row label='Color' stack>
                        {WALL_SWATCHES.map(item => (
                            <Swatch
                                key={item.name}
                                label={item.name}
                                color={item.color}
                                active={style.wall.color === item.color}
                                onClick={() => setDraft(current => setIn(setIn(current, 'wall.color', item.color), 'wall.ink', item.ink))}
                            />
                        ))}
                        <ColorInput label='Otro color' value={style.wall.color} onChange={color => setDraft(current => setIn(setIn(current, 'wall.color', color), 'wall.ink', darken(color, 0.07)))} />
                    </Row>
                    <Row label='Textura'>
                        <OptionSelect className='w-40' value={style.wall.pattern} options={WALL_OPTIONS} onChange={value => set('wall.pattern', value)} />
                    </Row>
                    {!['solid', 'plaster', 'concrete'].includes(style.wall.pattern) && (
                        <>
                            <Row label='Color del dibujo'>
                                <ColorInput label='Color del dibujo' value={style.wall.ink} onChange={color => set('wall.ink', color)} />
                            </Row>
                            <SliderRow label='Escala' value={style.wall.scale ?? 1} min={0.5} max={2.5} step={0.1} onChange={value => set('wall.scale', value)} />
                        </>
                    )}
                </Group>
                <Group title='Piso'>
                    <Row label='Material'>
                        <OptionSelect className='w-44' value={floorId(style.floor)} options={FLOOR_OPTIONS} onChange={value => set('floor', FLOORS[value].value)} />
                    </Row>
                </Group>
            </TabsContent>

            <TabsContent value='furniture' className='flex flex-col gap-5 pt-3'>
                <Group title='Estructura'>
                    <Row label='Tipo'>
                        <Segmented value={style.frame.type} options={FRAME_OPTIONS} onChange={value => set('frame.type', value)} />
                    </Row>
                    <SwitchRow label='Marco' hint='Costados y tapa' checked={style.frame.visible} onChange={value => set('frame.visible', value)} />
                    <SwitchRow label='Esquinas redondeadas' checked={Boolean(style.frame.arch)} onChange={value => set('frame.arch', value)} />
                    <Row label='Fondo'>
                        <Segmented value={style.back.type} options={BACK_OPTIONS} onChange={value => set('back.type', value)} />
                    </Row>
                </Group>
                <Group title='Materiales'>
                    <Row label='Marco'>
                        {['lacquer', 'metal'].includes(frameMaterial.kind) && <ColorInput label='Color del marco' value={frameMaterial.color ?? '#f6f3ee'} onChange={setFrameColor} />}
                        <OptionSelect className='w-32' value={materialId(frameMaterial)} options={MATERIAL_OPTIONS} onChange={setFrameMaterial} />
                    </Row>
                    <Row label='Repisas'>
                        {['lacquer', 'metal'].includes(shelfMaterial.kind) && <ColorInput label='Color de las repisas' value={shelfMaterial.color ?? '#f6f3ee'} onChange={color => set('shelf.material.color', color)} />}
                        <OptionSelect className='w-32' value={materialId(shelfMaterial)} options={MATERIAL_OPTIONS} onChange={value => set('shelf.material', makeMaterial(value, shelfMaterial))} />
                    </Row>
                    {hasWood(style) && (
                        <>
                            <SliderRow label='Tono de la madera' value={tone.hue} min={20} max={100} step={1} onChange={hue => set('tone', { ...tone, hue })} />
                            <SliderRow label='Claridad' value={tone.lightness} min={0.1} max={0.9} step={0.01} onChange={lightness => set('tone', { ...tone, lightness })} />
                        </>
                    )}
                </Group>
                <Group title='Grosor'>
                    <SliderRow label='Marco' value={style.frame.thickness ?? 1} min={0.5} max={1.8} step={0.05} onChange={value => set('frame.thickness', value)} />
                    <SliderRow label='Repisas' value={style.shelf.thickness ?? 1} min={0.5} max={1.8} step={0.05} onChange={value => set('shelf.thickness', value)} />
                </Group>
            </TabsContent>

            <TabsContent value='details' className='flex flex-col gap-5 pt-3'>
                <Group title='Luz y remates'>
                    <SwitchRow label='Luz de ventana' checked={Boolean(style.extras.sunlight)} onChange={value => set('extras.sunlight', value)} />
                    <SwitchRow label='Luz cálida arriba' checked={style.extras.lighting} onChange={value => set('extras.lighting', value)} />
                    <SwitchRow label='Moldura superior' checked={style.extras.crown} onChange={value => set('extras.crown', value)} />
                </Group>
            </TabsContent>
            </Tabs>

                <div data-block='DesignerActions' className='sticky bottom-[calc(var(--bottom-nav-h,5rem)-1px)] z-10 flex flex-wrap items-center justify-end gap-2 rounded-t-2xl border border-border bg-popover p-2 md:static md:rounded-none md:border-x-0 md:border-b-0 md:bg-transparent md:px-0 md:pb-0'>
                    <Button type='button' variant='ghost' onClick={() => setDraft({ preset: activePreset })}>
                        Restablecer
                    </Button>
                    <Button type='button' variant='outline' onClick={onCancel}>
                        Cancelar
                    </Button>
                    <Button type='button' onClick={handleSave} disabled={update.isPending}>
                        {update.isPending && <Spinner data-icon='inline-start' />}
                        Guardar
                    </Button>
                </div>
            </div>
        </div>
    );
};
