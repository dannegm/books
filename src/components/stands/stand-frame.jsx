import { createContext, useContext, useMemo, useRef } from 'react';
import { EyeIcon, EyeSlashIcon, MagnifyingGlassIcon, RowsIcon, XIcon } from '@phosphor-icons/react';
import { Input } from '@/ui/input';
import { buildSkinVars, resolveStyle } from '@/helpers/stand-style';
import { cn } from '@/helpers/utils';

const SkinContext = createContext(null);

// Resolved style of the surrounding <StandFrame>, or null outside one (e.g. the "Sin ubicar" row).
export const useStandSkin = () => useContext(SkinContext);

// The plank a row of books stands on. Outside a frame it falls back to a plain hairline.
export const Plank = () => {
    const skin = useStandSkin();
    if (!skin) return <div className='h-1 rounded-full bg-brand/20' />;
    return (
        <div
            aria-hidden
            className='skin-plank relative z-10 h-(--plank-h) shadow-[0_0.5rem_0.6rem_-0.3rem_rgb(0_0_0/0.4),inset_0_1px_0_rgb(255_255_255/0.28),inset_0_-1px_0_rgb(0_0_0/0.3)]'
        />
    );
};

// Round icon button living inside the search field.
const FieldButton = ({ className, ...props }) => (
    <button
        type='button'
        className={cn('flex size-6 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/15 disabled:pointer-events-none disabled:opacity-40 [&>svg]:size-4', className)}
        {...props}
    />
);

// Search field that sits on the wall above the furniture (glass, so it reads on any wall color).
// Right side, left to right: eye (all books / only matches), repisas (all / only those with matches), clear (always there, disabled when empty).
export const StandSearch = ({ value, onChange, name, showAll, onToggleShowAll, showShelves, onToggleShelves }) => {
    const $input = useRef(null);
    return (
    <div data-block='StandSearch' className='relative'>
        <MagnifyingGlassIcon className='pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-white/80' />
        <Input
            type='search'
            value={value}
            onChange={event => onChange(event.target.value)}
            placeholder={`Buscar en ${name}…`}
            aria-label={`Buscar libros en ${name}`}
            ref={$input}
            // Focus selects the whole text (next frame, so the click's own caret placement doesn't undo it).
            onFocus={() => requestAnimationFrame(() => $input.current?.select())}
            className='h-10 rounded-xl border-white/20 bg-black/25 pr-28 pl-9 text-white shadow-sm shadow-black/20 backdrop-blur-sm placeholder:text-white/70 focus-visible:border-white/50 focus-visible:ring-white/25 dark:bg-black/30 [&::-webkit-search-cancel-button]:hidden'
        />
        <div className='absolute top-1/2 right-2 z-10 flex -translate-y-1/2 items-center gap-0.5'>
            <FieldButton aria-label={showAll ? 'Mostrar solo coincidencias' : 'Mostrar todos los libros'} aria-pressed={showAll} onClick={onToggleShowAll}>
                {showAll ? <EyeIcon /> : <EyeSlashIcon />}
            </FieldButton>
            <FieldButton
                aria-label={showShelves ? 'Ocultar repisas sin resultados' : 'Mostrar todas las repisas'}
                aria-pressed={showShelves}
                onClick={onToggleShelves}
                className={cn({ 'bg-white/20': showShelves })}
            >
                <RowsIcon weight={showShelves ? 'fill' : 'regular'} />
            </FieldButton>
            <FieldButton aria-label='Limpiar búsqueda' disabled={!value} onClick={() => onChange('')}>
                <XIcon />
            </FieldButton>
        </div>
    </div>
    );
};

const PANEL_SIDE = 'skin-side z-10 w-(--frame-w) shrink-0 shadow-[inset_1px_0_0_rgb(255_255_255/0.22),inset_-1px_0_0_rgb(0_0_0/0.3)]';
const TUBE_SIDE = 'skin-side z-10 w-(--frame-w) shrink-0 rounded-[1px] shadow-[inset_0.15rem_0_0.15rem_-0.1rem_rgb(255_255_255/0.4),inset_-0.15rem_0_0.15rem_-0.1rem_rgb(0_0_0/0.45)]';

// Furniture + wall (+ optional floor) around the shelves of one stand. Skeuomorphic but minimal:
// everything is CSS (gradients + SVG grain) driven by variables, so it scales with the viewport.
// style = raw stands.style; compact = tiny thumbnails in the design dialog.
export const StandFrame = ({ style, compact = false, header, children, className }) => {
    const resolved = useMemo(() => resolveStyle(style), [style]);
    const vars = useMemo(() => buildSkinVars(resolved, { compact }), [resolved, compact]);
    const { frame, back, extras, floor } = resolved;
    const tube = frame.type === 'tube';
    const rounded = Boolean(frame.arch && frame.visible); // rounded-corner box instead of the old arch
    const hasFloor = Boolean(floor?.material);
    const sideClass = tube ? TUBE_SIDE : PANEL_SIDE;

    return (
        <SkinContext.Provider value={resolved}>
            <div data-block='StandFrame' style={vars} className={cn('skin-wall relative flex flex-col overflow-clip rounded-2xl', className)}>
                {extras.sunlight && (
                    <div
                        aria-hidden
                        className='pointer-events-none absolute inset-0 z-30 opacity-70 mix-blend-soft-light [background:repeating-linear-gradient(112deg,rgb(255_240_200/0.55)_0,rgb(255_240_200/0.55)_2.2rem,transparent_2.2rem,transparent_6.5rem)] mask-[linear-gradient(to_bottom,#000,transparent_85%)]'
                    />
                )}

                <div className={cn('relative', { 'px-2 pt-2': compact, 'px-3 pt-5 sm:px-8 sm:pt-8': !compact, 'pb-2': compact && !hasFloor, 'pb-6 sm:pb-8': !compact && !hasFloor })}>
                    {hasFloor && floor.baseboard && (
                        <div aria-hidden className='absolute inset-x-0 bottom-0 h-[0.7rem] bg-(--baseboard-color) shadow-[0_-1px_0_rgb(0_0_0/0.12),inset_0_1px_0_rgb(255_255_255/0.5)]' />
                    )}

                    {header && <div className='sticky top-[calc(var(--sticky-below,var(--app-header-h))+0.5rem)] z-20 mx-auto mb-3 max-w-4xl sm:mb-5'>{header}</div>}

                    <div className={cn('relative z-10 mx-auto flex max-w-4xl flex-col', { 'mb-[calc(var(--floor-h)*-0.45)]': hasFloor })}>
                        {extras.crown && (
                            <div
                                aria-hidden
                                className='skin-top relative z-20 h-(--frame-w) mx-[calc(var(--frame-w)*-0.5)] rounded-[2px] shadow-[0_0.45rem_0.7rem_-0.25rem_rgb(0_0_0/0.4),inset_0_1px_0_rgb(255_255_255/0.3)]'
                            />
                        )}
                        {frame.visible && !rounded && (
                            <div aria-hidden className='skin-top relative z-10 h-(--frame-w) shadow-[inset_0_1px_0_rgb(255_255_255/0.28),inset_0_-1px_0_rgb(0_0_0/0.3)]' />
                        )}
                        <div className={cn('flex', { 'overflow-hidden rounded-[clamp(1.5rem,7vw,3.5rem)] border-solid border-(--top-color) [border-width:var(--frame-w)]': rounded })}>
                            {frame.visible && !rounded && <div aria-hidden className={sideClass} />}
                            <div className='relative min-w-0 flex-1'>
                                {back.type === 'solid' && (
                                    <div aria-hidden className='skin-back absolute inset-0 shadow-[inset_0_0.7rem_1rem_-0.5rem_rgb(0_0_0/0.5),inset_0.5rem_0_0.8rem_-0.5rem_rgb(0_0_0/0.3)]' />
                                )}
                                {back.type === 'slats' && (
                                    <div
                                        aria-hidden
                                        className='skin-back absolute inset-0 [-webkit-mask-image:repeating-linear-gradient(90deg,#000_0,#000_1.1rem,transparent_1.1rem,transparent_1.35rem)] mask-[repeating-linear-gradient(90deg,#000_0,#000_1.1rem,transparent_1.1rem,transparent_1.35rem)]'
                                    />
                                )}
                                {extras.lighting && (
                                    <div aria-hidden className='pointer-events-none absolute inset-x-0 top-0 z-20 h-20 bg-linear-to-b from-amber-200/55 via-amber-100/15 to-transparent mix-blend-soft-light' />
                                )}
                                <div className='relative'>{children}</div>
                            </div>
                            {frame.visible && !rounded && <div aria-hidden className={sideClass} />}
                        </div>
                        {frame.visible && !tube && !rounded && (
                            <div aria-hidden className='skin-top relative z-10 h-(--frame-w) shadow-[inset_0_1px_0_rgb(255_255_255/0.28),0_0.6rem_0.9rem_-0.3rem_rgb(0_0_0/0.35)]' />
                        )}
                        {frame.visible && tube && !rounded && (
                            <div aria-hidden className='flex justify-between'>
                                <span className='skin-side h-1.5 w-(--frame-w) rounded-b-full' />
                                <span className='skin-side h-1.5 w-(--frame-w) rounded-b-full' />
                            </div>
                        )}
                    </div>
                </div>

                {hasFloor && (
                    <div aria-hidden className='skin-floor relative z-0 h-(--floor-h)'>
                        <div className='absolute inset-x-0 top-0 h-3 bg-linear-to-b from-black/30 to-transparent' />
                    </div>
                )}
            </div>
        </SkinContext.Provider>
    );
};
