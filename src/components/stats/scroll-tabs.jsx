import { Tabs, TabsList, TabsTrigger } from '@/ui/tabs';

// Segmented control that scrolls sideways when it does not fit its header. `options`: [{ value, label }].
export const ScrollTabs = ({ options, value, onValueChange }) => (
    <Tabs value={value} onValueChange={onValueChange}>
        <div className='no-scrollbar overflow-x-auto sm:flex sm:justify-end'>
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
