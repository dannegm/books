import { useState } from 'react';
import { CaretDownIcon, CheckIcon, EyeIcon, EyeSlashIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/ui/dropdown-menu';
import { useSettings } from '@/hooks/use-settings';
import { defaultSettings } from '@/constants/default-settings';
import { AI_PROVIDERS } from '@/constants/ai-providers';

// Bring-your-own-key AI setup (same as stuffbox): provider + token + model live only in this
// browser's localStorage, never in the DB. src/services/ai.js reads the same `ai` setting.
export const AiIntegrationSection = () => {
    const [ai, setAi] = useSettings('ai', defaultSettings.ai);
    const [showKey, setShowKey] = useState(false);

    const provider = AI_PROVIDERS.find(candidate => candidate.id === ai.provider) ?? AI_PROVIDERS[0];
    const apiKey = ai.keys?.[provider.id] ?? '';

    return (
        <div data-block='AiIntegrationSection' className='flex flex-col gap-3'>
            <label className='flex flex-col gap-1 text-xs text-muted-foreground'>
                Proveedor
                <DropdownMenu>
                    <DropdownMenuTrigger render={<Button type='button' variant='outline' className='justify-between' />}>
                        {provider.label}
                        <CaretDownIcon />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align='start' className='w-56'>
                        {AI_PROVIDERS.map(candidate => (
                            <DropdownMenuItem key={candidate.id} onClick={() => setAi(prev => ({ ...prev, provider: candidate.id }))}>
                                <span className='flex-1'>{candidate.label}</span>
                                {candidate.id === provider.id && <CheckIcon />}
                            </DropdownMenuItem>
                        ))}
                    </DropdownMenuContent>
                </DropdownMenu>
            </label>

            <label className='flex flex-col gap-1 text-xs text-muted-foreground'>
                API key
                <div className='flex items-center gap-1.5'>
                    <Input
                        type={showKey ? 'text' : 'password'}
                        value={apiKey}
                        onChange={event => setAi(prev => ({ ...prev, keys: { ...prev.keys, [provider.id]: event.target.value } }))}
                        placeholder={provider.keyPlaceholder}
                        autoComplete='off'
                    />
                    <Button type='button' variant='outline' size='icon' aria-label={showKey ? 'Ocultar API key' : 'Mostrar API key'} onClick={() => setShowKey(current => !current)}>
                        {showKey ? <EyeSlashIcon /> : <EyeIcon />}
                    </Button>
                </div>
                <span>
                    Consíguela en{' '}
                    <a href={provider.keysUrl} target='_blank' rel='noreferrer' className='underline'>
                        {provider.keysUrl}
                    </a>
                    .
                </span>
            </label>

            <label className='flex flex-col gap-1 text-xs text-muted-foreground'>
                Modelo
                <Input value={ai.model ?? ''} onChange={event => setAi(prev => ({ ...prev, model: event.target.value }))} placeholder={provider.modelPlaceholder} />
                <span>Déjalo vacío para usar «{provider.modelPlaceholder}». Con OpenRouter también puedes activar la búsqueda web al generar reseñas.</span>
            </label>

            <p className='text-xs text-muted-foreground'>Tu API key se guarda solo en este navegador (localStorage): nunca se sube a la base de datos ni a nuestros servidores. Solo se usa para llamar directamente al proveedor que elijas.</p>
        </div>
    );
};
