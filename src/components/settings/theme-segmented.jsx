import { LaptopIcon, MoonIcon, SunIcon } from '@phosphor-icons/react';
import { Tabs, TabsList, TabsTrigger } from '@/ui/tabs';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/tooltip';
import { useSettings } from '@/hooks/use-settings';

const OPTIONS = [
    { value: 'light', label: 'Claro', icon: SunIcon },
    { value: 'dark', label: 'Oscuro', icon: MoonIcon },
    { value: 'system', label: 'Sistema', icon: LaptopIcon },
];

// Icon-only segmented control for the theme (local to this device).
export const ThemeSegmented = () => {
    const [theme, setTheme] = useSettings('theme', 'system');
    return (
        <Tabs data-block='ThemeSegmented' value={theme} onValueChange={setTheme}>
            <TabsList className='h-9'>
                {OPTIONS.map(option => (
                    <Tooltip key={option.value}>
                        <TooltipTrigger render={<TabsTrigger value={option.value} aria-label={option.label} className='w-10 px-0' />}>
                            <option.icon />
                        </TooltipTrigger>
                        <TooltipContent>{option.label}</TooltipContent>
                    </Tooltip>
                ))}
            </TabsList>
        </Tabs>
    );
};
