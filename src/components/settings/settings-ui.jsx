import { Link } from '@tanstack/react-router';
import { CaretRightIcon } from '@phosphor-icons/react';
import { useFloatingBar } from '@/hooks/use-floating-bar';
import { cn } from '@/helpers/utils';

// Grouped settings surface: a small serif caption above one paper card whose rows are split by hairlines.
export const SettingsGroup = ({ title, children, className }) => (
    <section data-block='SettingsGroup' className={cn('flex flex-col gap-2', className)}>
        {title && <h2 className='px-1 font-merriweather text-xs tracking-wide text-muted-foreground uppercase'>{title}</h2>}
        <div className='surface-paper flex flex-col divide-y divide-border/60 overflow-hidden rounded-2xl'>{children}</div>
    </section>
);

// Free-form padded block inside a group (forms, long controls).
export const SettingsBody = ({ children, className }) => <div className={cn('flex flex-col gap-3 p-4', className)}>{children}</div>;

const ROW_CLASS = 'flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left text-sm';

// One row: icon chip, label + optional hint, optional trailing control. With `to` it is a link, with
// `onClick` a button (both get a chevron unless `trailing` is given), otherwise a static row.
export const SettingsRow = ({ icon: Icon, label, hint, to, params, search, onClick, trailing, tone = 'default', disabled, className }) => {
    const content = (
        <>
            {Icon && (
                <span
                    className={cn('flex size-9 shrink-0 items-center justify-center rounded-lg [&>svg]:size-4.5', {
                        'bg-brand/10 text-brand': tone === 'default',
                        'bg-destructive/10 text-destructive': tone === 'destructive',
                    })}
                >
                    <Icon />
                </span>
            )}
            <span className='min-w-0 flex-1'>
                <span className={cn('block truncate', { 'text-destructive': tone === 'destructive' })}>{label}</span>
                {hint && <span className='block truncate text-xs text-muted-foreground'>{hint}</span>}
            </span>
            {trailing}
            {!trailing && (to || onClick) && <CaretRightIcon className='size-4 shrink-0 text-muted-foreground' />}
        </>
    );

    if (to) {
        return (
            <Link to={to} params={params} search={search} className={cn(ROW_CLASS, 'transition-colors hover:bg-brand/5', className)}>
                {content}
            </Link>
        );
    }
    if (onClick) {
        return (
            <button type='button' disabled={disabled} onClick={onClick} className={cn(ROW_CLASS, 'transition-colors hover:bg-brand/5 disabled:pointer-events-none disabled:opacity-50', className)}>
                {content}
            </button>
        );
    }
    return <div className={cn(ROW_CLASS, className)}>{content}</div>;
};

// Number + label tile used by the overview screens.
export const StatTile = ({ icon: Icon, value, label, className }) => (
    <div data-block='StatTile' className={cn('surface-paper flex items-center gap-3 rounded-2xl p-3', className)}>
        {Icon && (
            <span className='flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand [&>svg]:size-4.5'>
                <Icon />
            </span>
        )}
        <div className='min-w-0'>
            <p className='font-merriweather text-lg leading-none tabular-nums'>{value}</p>
            <p className='mt-1 truncate text-xs text-muted-foreground'>{label}</p>
        </div>
    </div>
);

// Sticky action bar for forms: sits above the mobile bottom nav, floats at the bottom on desktop.
export const StickyActions = ({ children, className }) => {
    useFloatingBar();
    return (
    <div data-block='StickyActions' className={cn('surface-float sticky bottom-[calc(var(--bottom-nav-h,5rem)-1px)] z-20 flex items-center justify-end gap-2 rounded-t-2xl p-2 md:bottom-4 md:rounded-2xl', className)}>
        {children}
    </div>
    );
};
