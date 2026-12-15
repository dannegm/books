import { useState } from 'react';
import { CaretDownIcon, CheckIcon, XIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Slider } from '@/ui/slider';
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@/ui/input-group';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/ui/collapsible';
import { ColorPicker } from '@/ui/color-picker';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/tooltip';
import { ResponsiveDropdownMenu, ResponsiveDropdownMenuContent, ResponsiveDropdownMenuItem, ResponsiveDropdownMenuTrigger } from '@/ui/responsive-dropdown-menu';
import { cn } from '@/helpers/utils';

// Shared building blocks of the book form and its mini editors, so every control looks the same:
// paper cards, label-over-control rows, icon segments, slider + number, drawer pickers, swatches.

export const PAPER = 'rounded-2xl border border-border/60 bg-card/60 shadow-sm shadow-black/5';

export const FieldRow = ({ label, as: Tag = 'label', className, children }) => (
    <Tag className={cn('flex min-w-0 flex-col gap-1.5', className)}>
        {label && <span className='text-xs font-medium text-muted-foreground'>{label}</span>}
        {children}
    </Tag>
);

// A titled paper card; `collapsible` turns the header into the toggle (state lives here, content stays mounted in the parent state).
export const FormCard = ({ icon: Icon, title, aside, collapsible = false, defaultOpen = true, className, bodyClassName, children, ...props }) => {
    const [open, setOpen] = useState(defaultOpen);
    const header = (
        <div className='flex w-full items-center gap-2'>
            {Icon && (
                <span className='flex-center size-7 shrink-0 rounded-lg bg-brand/10 text-brand [&>svg]:size-4'>
                    <Icon />
                </span>
            )}
            <h3 className='font-merriweather text-sm'>{title}</h3>
            {aside && <span className='ml-auto flex items-center gap-1.5 text-xs text-muted-foreground'>{aside}</span>}
            {collapsible && <CaretDownIcon className={cn('size-4 shrink-0 text-muted-foreground transition-transform', { '-rotate-90': !open, 'ml-auto': !aside })} />}
        </div>
    );

    if (!collapsible) {
        return (
            <section className={cn(PAPER, 'flex flex-col gap-4 p-4', className)} {...props}>
                {header}
                <div className={cn('flex flex-col gap-4', bodyClassName)}>{children}</div>
            </section>
        );
    }

    return (
        <Collapsible open={open} onOpenChange={setOpen} render={<section className={cn(PAPER, 'flex flex-col', className)} {...props} />}>
            <CollapsibleTrigger render={<button type='button' className='w-full rounded-2xl p-4 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50' />}>{header}</CollapsibleTrigger>
            <CollapsibleContent>
                <div className={cn('flex flex-col gap-4 px-4 pb-4', bodyClassName)}>{children}</div>
            </CollapsibleContent>
        </Collapsible>
    );
};

// Two-up / three-up grids that collapse to one column on tiny screens.
export const FieldGrid = ({ cols = 2, className, children }) => (
    <div className={cn('grid gap-3', { 'grid-cols-2': cols === 2, 'grid-cols-2 sm:grid-cols-3': cols === 3 }, className)}>{children}</div>
);

// Drawer on mobile, dropdown on desktop. `options`: [{ value, label, icon? }]. `clearLabel` adds an "unset" row.
export const OptionSelect = ({ value, options, onChange, placeholder = 'Elegir', clearLabel, icon: Icon, className }) => {
    const current = options.find(option => option.value === value);
    return (
        <ResponsiveDropdownMenu>
            <ResponsiveDropdownMenuTrigger render={<Button type='button' variant='outline' className={cn('w-full justify-between font-normal', { 'text-muted-foreground': !current }, className)} />}>
                <span className='flex min-w-0 items-center gap-2'>
                    {Icon && <Icon className='text-muted-foreground' />}
                    <span className='truncate'>{current?.label ?? (value ? value : placeholder)}</span>
                </span>
                <CaretDownIcon className='text-muted-foreground' />
            </ResponsiveDropdownMenuTrigger>
            <ResponsiveDropdownMenuContent align='start' className='min-w-48'>
                <div className='flex max-h-[60dvh] flex-col overflow-y-auto sm:max-h-72'>
                    {clearLabel && (
                        <ResponsiveDropdownMenuItem onClick={() => onChange('')} className='text-muted-foreground'>
                            <XIcon /> {clearLabel}
                        </ResponsiveDropdownMenuItem>
                    )}
                    {options.map(option => (
                        <ResponsiveDropdownMenuItem key={option.value} onClick={() => onChange(option.value)}>
                            {option.icon && <option.icon />}
                            <span className='flex-1 truncate'>{option.label}</span>
                            {option.value === value && <CheckIcon className='text-brand' />}
                        </ResponsiveDropdownMenuItem>
                    ))}
                </div>
            </ResponsiveDropdownMenuContent>
        </ResponsiveDropdownMenu>
    );
};

// A bevelled tray of icon (and optional text) toggles. `options`: [{ id, label, icon, text? }].
export const IconSegments = ({ value, options, onChange, className }) => (
    <div role='radiogroup' className={cn('inline-flex w-fit gap-0.5 rounded-xl bg-muted/70 p-0.5 shadow-inner shadow-black/10', className)}>
        {options.map(option => {
            const active = value === option.id;
            return (
                <Tooltip key={option.id}>
                    <TooltipTrigger
                        render={
                            <button
                                type='button'
                                role='radio'
                                aria-checked={active}
                                aria-label={option.label}
                                onClick={() => onChange(option.id)}
                                className={cn('flex h-8 min-w-8 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&>svg]:size-4', {
                                    'bg-background text-brand shadow-sm shadow-black/15': active,
                                    'text-muted-foreground hover:text-foreground': !active,
                                })}
                            />
                        }
                    >
                        {option.icon && <option.icon weight={active ? 'fill' : 'regular'} />}
                        {option.text && <span>{option.text}</span>}
                    </TooltipTrigger>
                    <TooltipContent>{option.label}</TooltipContent>
                </Tooltip>
            );
        })}
    </div>
);

export const PillToggle = ({ active, icon: Icon, className, children, ...props }) => (
    <button
        type='button'
        aria-pressed={active}
        className={cn('inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&>svg]:size-3.5', {
            'border-brand bg-brand/10 font-medium text-brand': active,
            'border-border bg-background/60 text-muted-foreground hover:bg-brand/5': !active,
        }, className)}
        {...props}
    >
        {Icon && <Icon weight={active ? 'fill' : 'regular'} />}
        {children}
    </button>
);

// Slider + number box in one control. `value` may be '' / null (unset): the thumb rests at `min`, dimmed.
export const SliderField = ({ value, onChange, min = 0, max = 100, step = 1, unit, icon: Icon, className }) => {
    const numeric = value === '' || value == null || Number.isNaN(Number(value)) ? null : Number(value);
    const handleInput = event => {
        const raw = event.target.value;
        onChange(raw === '' ? '' : raw);
    };
    return (
        <div className={cn('flex items-center gap-3', className)}>
            {Icon && <Icon className='size-4 shrink-0 text-muted-foreground' />}
            <Slider className={cn({ 'opacity-50': numeric === null })} min={min} max={max} step={step} value={numeric ?? min} onValueChange={next => onChange(Array.isArray(next) ? next[0] : next)} />
            <InputGroup className='w-28 shrink-0'>
                <InputGroupInput type='number' inputMode='decimal' min={min} step={step} value={value ?? ''} onChange={handleInput} className='text-right tabular-nums' />
                {unit && (
                    <InputGroupAddon align='inline-end'>
                        <InputGroupText>{unit}</InputGroupText>
                    </InputGroupAddon>
                )}
            </InputGroup>
        </div>
    );
};

// Round swatch that opens the colour picker (popover on desktop, drawer on mobile).
export const ColorSwatch = ({ value, onChange, label, className }) => (
    <ColorPicker value={value} onChange={onChange}>
        <button
            type='button'
            aria-label={label}
            style={{ '--swatch': value }}
            className={cn('size-9 shrink-0 rounded-full bg-(--swatch) shadow-sm ring-2 shadow-black/20 ring-background outline-1 outline-border transition-transform hover:scale-105 active:scale-95', className)}
        />
    </ColorPicker>
);

// Plain text input with an inline clear button when it has content.
export const ClearableInput = ({ value, onChange, className, ...props }) => (
    <InputGroup className={className}>
        <InputGroupInput value={value} onChange={event => onChange(event.target.value)} {...props} />
        {value && (
            <InputGroupAddon align='inline-end'>
                <button type='button' aria-label='Borrar' onClick={() => onChange('')} className='text-muted-foreground hover:text-foreground [&>svg]:size-3.5'>
                    <XIcon />
                </button>
            </InputGroupAddon>
        )}
    </InputGroup>
);

// Icon-only outline button with a tooltip; the label doubles as aria-label.
export const IconAction = ({ label, icon: Icon, className, size = 'icon', ...props }) => (
    <Tooltip>
        <TooltipTrigger render={<Button type='button' variant='outline' size={size} aria-label={label} className={className} {...props} />}>
            <Icon />
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
    </Tooltip>
);
