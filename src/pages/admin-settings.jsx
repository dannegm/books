import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { BroomIcon, BugIcon, CaretDownIcon, DatabaseIcon, FrameCornersIcon, MonitorIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Spinner } from '@/ui/spinner';
import { Switch } from '@/ui/switch';
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel } from '@/ui/field';
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/ui/dropdown-menu';
import { BREAKPOINT_INDICATOR_POSITIONS, BREAKPOINT_INDICATOR_POSITION_LABELS } from '@/components/debug/breakpoint-indicator';
import { useSettings } from '@/hooks/use-settings';
import { usePageTitle } from '@/hooks/use-page-title';
import { useConfirm } from '@/hooks/use-confirm';
import { optimizeStorage } from '@/services/uploads';
import { parseUA } from '@/helpers/ua-parser';

const Card = ({ icon: Icon, block, children }) => (
    <div data-block={block} className='flex items-start gap-3 rounded-2xl bg-muted/25 p-4'>
        <span className='flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand [&>svg]:size-4.5'>
            <Icon />
        </span>
        <div className='min-w-0 flex-1'>{children}</div>
    </div>
);

// Plain label/value row: read-only environment readout, not a form control.
const InfoRow = ({ label, value }) => (
    <div className='flex min-w-0 items-start gap-2'>
        <span className='w-32 shrink-0 text-xs text-muted-foreground'>{label}</span>
        <span className='min-w-0 flex-1 font-mono text-xs wrap-break-word'>{value ?? '—'}</span>
    </div>
);

// Admin-only settings: debug tools stored on THIS device (localStorage) + global storage maintenance.
export const AdminSettingsPage = () => {
    usePageTitle(['Ajustes', 'Admin']);
    const confirm = useConfirm();
    const [debug, setDebug] = useSettings('debug', false);
    const [indicator, setIndicator] = useSettings('debugTools.breakpointIndicator.enabled', false);
    const [position, setPosition] = useSettings('debugTools.breakpointIndicator.position', 'bottom-right');
    const optimize = useMutation({
        mutationFn: optimizeStorage,
        onError: error => toast.error(error.message ?? 'No se pudo optimizar'),
    });
    const [environment, setEnvironment] = useState(null);

    useEffect(() => {
        const { browser, os, device } = parseUA(navigator.userAgent);
        setEnvironment({
            browser,
            os,
            device,
            screen: `${window.screen.width} × ${window.screen.height}`,
            viewport: `${window.innerWidth} × ${window.innerHeight}`,
            dpr: window.devicePixelRatio,
            colorScheme: window.matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro',
            lang: navigator.language,
            online: navigator.onLine ? 'sí' : 'no',
            ua: navigator.userAgent,
        });
    }, []);

    const handleOptimize = async () => {
        const ok = await confirm({ title: 'Optimizar almacenamiento', description: 'Se borran del bucket (solo bajo books/) las imágenes que ningún libro usa.', confirmLabel: 'Optimizar' });
        if (ok) optimize.mutate();
    };

    return (
        <div data-block='AdminSettingsPage' className='flex flex-col gap-4'>
            <Card icon={BugIcon} block='AdminDebugCard'>
                <FieldGroup>
                    <Field orientation='horizontal'>
                        <FieldContent>
                            <FieldLabel htmlFor='admin-debug-mode'>Modo debug</FieldLabel>
                            <FieldDescription>Resalta bloques y no guarda calificaciones en la baraja. Solo en este dispositivo (localStorage), no en la base de datos.</FieldDescription>
                        </FieldContent>
                        <Switch id='admin-debug-mode' checked={debug} onCheckedChange={setDebug} />
                    </Field>
                    <Field orientation='horizontal'>
                        <FieldContent>
                            <FieldLabel htmlFor='admin-breakpoint-indicator'>Indicador de breakpoint</FieldLabel>
                            <FieldDescription>Muestra el breakpoint activo y el tamaño de la ventana en una esquina. También local.</FieldDescription>
                        </FieldContent>
                        <Switch id='admin-breakpoint-indicator' checked={indicator} onCheckedChange={setIndicator} />
                    </Field>
                    {indicator && (
                        <Field orientation='horizontal'>
                            <FieldContent>
                                <FieldLabel>Posición</FieldLabel>
                            </FieldContent>
                            <DropdownMenu>
                                <DropdownMenuTrigger render={<Button type='button' variant='outline' size='sm' />}>
                                    <FrameCornersIcon />
                                    {BREAKPOINT_INDICATOR_POSITION_LABELS[position] ?? BREAKPOINT_INDICATOR_POSITION_LABELS['bottom-right']}
                                    <CaretDownIcon />
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align='end'>
                                    <DropdownMenuRadioGroup value={position} onValueChange={setPosition}>
                                        {BREAKPOINT_INDICATOR_POSITIONS.map(item => (
                                            <DropdownMenuRadioItem key={item} value={item}>
                                                {BREAKPOINT_INDICATOR_POSITION_LABELS[item]}
                                            </DropdownMenuRadioItem>
                                        ))}
                                    </DropdownMenuRadioGroup>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </Field>
                    )}
                </FieldGroup>
            </Card>

            <Card icon={DatabaseIcon} block='AdminStorageCard'>
                <Field>
                    <FieldLabel>Optimizar almacenamiento</FieldLabel>
                    <FieldDescription>Busca imágenes en R2 (solo bajo books/) que ningún libro referencia, como subidas interrumpidas o libros borrados, y las elimina.</FieldDescription>
                    <Button type='button' variant='outline' className='mt-1 self-start' disabled={optimize.isPending} onClick={handleOptimize}>
                        {optimize.isPending ? <Spinner /> : <BroomIcon />} Optimizar almacenamiento
                    </Button>
                    {optimize.data && (
                        <FieldDescription>
                            Se eliminaron {optimize.data.deletedCount} de {optimize.data.totalObjects} objetos.
                        </FieldDescription>
                    )}
                </Field>
            </Card>

            {environment && (
                <Card icon={MonitorIcon} block='AdminEnvironmentCard'>
                    <FieldLabel>Entorno detectado</FieldLabel>
                    <FieldDescription>Este dispositivo y navegador; útil para reproducir problemas de pantalla.</FieldDescription>
                    <div className='mt-3 flex flex-col gap-2'>
                        <InfoRow label='Navegador' value={environment.browser} />
                        <InfoRow label='Sistema' value={environment.os} />
                        <InfoRow label='Dispositivo' value={environment.device} />
                        <InfoRow label='Esquema de color' value={environment.colorScheme} />
                        <InfoRow label='Idioma' value={environment.lang} />
                        <InfoRow label='En línea' value={environment.online} />
                        <InfoRow label='Screen' value={environment.screen} />
                        <InfoRow label='Viewport' value={environment.viewport} />
                        <InfoRow label='Pixel ratio' value={environment.dpr} />
                        <InfoRow label='User agent' value={environment.ua} />
                    </div>
                </Card>
            )}
        </div>
    );
};
