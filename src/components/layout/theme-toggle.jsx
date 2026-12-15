import { LaptopIcon, MoonIcon, SunIcon } from '@phosphor-icons/react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/tooltip';
import { SidebarMenuButton, useSidebar } from '@/ui/sidebar';
import { useSettings } from '@/hooks/use-settings';
import { cn } from '@/helpers/utils';

const THEME_OPTIONS = [
    { value: 'light', label: 'Claro', icon: SunIcon },
    { value: 'dark', label: 'Oscuro', icon: MoonIcon },
    { value: 'system', label: 'Sistema', icon: LaptopIcon },
];

export const ThemeToggle = () => {
    const [theme, setTheme] = useSettings('theme', 'system');
    const { state, isMobile } = useSidebar();

    // Three buttons don't fit icon-collapsed mode: collapse to one cycling button instead.
    if (state === 'collapsed' && !isMobile) {
        const index = THEME_OPTIONS.findIndex(option => option.value === theme);
        const current = THEME_OPTIONS[index] ?? THEME_OPTIONS[2];
        const next = THEME_OPTIONS[(index + 1) % THEME_OPTIONS.length];
        return (
            <SidebarMenuButton tooltip={`${current.label}: clic para ${next.label}`} onClick={() => setTheme(next.value)} data-block='ThemeToggle'>
                <current.icon />
                <span className='sr-only'>Tema: {current.label}</span>
            </SidebarMenuButton>
        );
    }

    return (
        <div data-block='ThemeToggle' role='radiogroup' aria-label='Tema' className='flex rounded-lg bg-sidebar-accent/70 p-0.75'>
            {THEME_OPTIONS.map(option => (
                <Tooltip key={option.value}>
                    <TooltipTrigger
                        render={
                            <button
                                type='button'
                                role='radio'
                                aria-checked={theme === option.value}
                                onClick={() => setTheme(option.value)}
                                className={cn('flex h-7 flex-1 items-center justify-center rounded-md text-sidebar-foreground/60 transition-colors hover:text-sidebar-foreground [&>svg]:size-4', {
                                    'bg-sidebar text-sidebar-foreground shadow-sm shadow-black/10': theme === option.value,
                                })}
                            />
                        }
                    >
                        <option.icon />
                        <span className='sr-only'>{option.label}</span>
                    </TooltipTrigger>
                    <TooltipContent side='top'>{option.label}</TooltipContent>
                </Tooltip>
            ))}
        </div>
    );
};
