import { Tabs, TabsList, TabsTrigger } from '@/ui/tabs';

// Segmented control that scrolls sideways on narrow screens. `options`: [{ value, label }].
export const ScrollTabs = ({ options, value, onValueChange }) => (
    <Tabs value={value} onValueChange={onValueChange}>
        <div className='-mx-1 max-w-[calc(100vw-4rem)] overflow-x-auto px-1 py-1 [scrollbar-width:none] sm:max-w-none'>
            <TabsList className='w-max'>
                {options.map(option => (
                    <TabsTrigger key={option.value} value={option.value} className='min-h-7 px-2.5 text-xs'>
                        {option.label}
                    </TabsTrigger>
                ))}
            </TabsList>
        </div>
    </Tabs>
);
