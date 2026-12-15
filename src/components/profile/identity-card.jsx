import { ArrowClockwiseIcon, DiceFiveIcon, GenderFemaleIcon, GenderMaleIcon, PaletteIcon } from '@phosphor-icons/react';
import { ColorPicker } from '@/ui/color-picker';
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/ui/input-group';
import { Tabs, TabsList, TabsTrigger } from '@/ui/tabs';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/tooltip';
import { UserAvatar } from '@/ui/user-avatar';

const GENDERS = [
    { value: 'male', label: 'Masculino', icon: GenderMaleIcon },
    { value: 'female', label: 'Femenino', icon: GenderFemaleIcon },
];

// Name + avatar editor shown as a paper card: avatar on its own colored disc (tap the swatch to change
// it, the dice rolls another face), the name as an inline field. Controlled: `identity` is
// { name, color, gender, avatarSeed } and the parent owns saving.
export const IdentityCard = ({ identity, onNameChange, onColorChange, onGenderChange, onRegenerateName, onRegenerateAvatar }) => (
    <div data-block='IdentityCard' className='surface-paper flex flex-col gap-5 rounded-2xl p-4 sm:flex-row sm:items-center'>
        <div className='relative mx-auto shrink-0 sm:mx-0'>
            <UserAvatar
                key={`${identity.avatarSeed}:${identity.gender}`}
                user={{ avatar_seed: identity.avatarSeed, gender: identity.gender, color: identity.color, name: identity.name }}
                className='size-24 shadow-md shadow-black/15 ring-4 ring-background'
                imageClassName='animate-in fade-in zoom-in-50 duration-300'
            />
            <Tooltip>
                <TooltipTrigger render={<button type='button' onClick={onRegenerateAvatar} aria-label='Otro avatar' className='absolute -right-1 -bottom-1 flex size-9 items-center justify-center rounded-full bg-brand text-white shadow-md shadow-black/20 ring-2 ring-background transition-transform active:scale-95 [&>svg]:size-5' />}>
                    <DiceFiveIcon weight='bold' />
                </TooltipTrigger>
                <TooltipContent>Otro avatar</TooltipContent>
            </Tooltip>
            <ColorPicker value={identity.color} onChange={onColorChange}>
                <button type='button' aria-label='Color del avatar' style={{ '--swatch-color': identity.color }} className='absolute -top-1 -left-1 flex size-9 items-center justify-center rounded-full bg-(--swatch-color) text-white shadow-md shadow-black/20 ring-2 ring-background transition-transform active:scale-95 [&>svg]:size-4'>
                    <PaletteIcon weight='bold' />
                </button>
            </ColorPicker>
        </div>

        <div className='flex min-w-0 flex-1 flex-col gap-3'>
            <InputGroup>
                <InputGroupInput value={identity.name} onChange={event => onNameChange(event.target.value)} aria-label='Nombre' placeholder='Tu nombre' className='font-merriweather' />
                <InputGroupAddon align='inline-end'>
                    <InputGroupButton size='icon-xs' aria-label='Otro nombre' onClick={onRegenerateName}>
                        <ArrowClockwiseIcon />
                    </InputGroupButton>
                </InputGroupAddon>
            </InputGroup>
            <Tabs value={identity.gender} onValueChange={onGenderChange}>
                <TabsList className='h-9 w-full'>
                    {GENDERS.map(option => (
                        <TabsTrigger key={option.value} value={option.value}>
                            <option.icon />
                            {option.label}
                        </TabsTrigger>
                    ))}
                </TabsList>
            </Tabs>
        </div>
    </div>
);
