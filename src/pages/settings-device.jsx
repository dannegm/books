import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowsClockwiseIcon, BroomIcon, CloudSlashIcon, ColumnsIcon, PaletteIcon, RobotIcon, ArrowCounterClockwiseIcon, BarcodeIcon } from '@phosphor-icons/react';
import { Switch } from '@/ui/switch';
import { Tabs, TabsList, TabsTrigger } from '@/ui/tabs';
import { Spinner } from '@/ui/spinner';
import { AiIntegrationSection } from '@/components/settings/ai-integration-section';
import { SettingsLayout } from '@/components/settings/settings-layout';
import { SettingsBody, SettingsGroup, SettingsRow } from '@/components/settings/settings-ui';
import { ThemeSegmented } from '@/components/settings/theme-segmented';
import { useConfirm } from '@/hooks/use-confirm';
import { useSettings } from '@/hooks/use-settings';
import { usePageTitle } from '@/hooks/use-page-title';
import { cache } from '@/services/cache';
import { settings } from '@/services/settings';
import { defaultSettings } from '@/constants/default-settings';

const TRAIL = [{ label: 'Ajustes', to: '/settings' }, { label: 'Este dispositivo' }];

// Everything here lives in THIS browser (localStorage / Cache Storage), never in the database.
export const SettingsDevicePage = () => {
    usePageTitle(['Este dispositivo', 'Ajustes']);
    const queryClient = useQueryClient();
    const confirm = useConfirm();
    const [sidebarOpen, setSidebarOpen] = useSettings('sidebarOpen', true);
    const [scanSaveMode, setScanSaveMode] = useSettings('scanSaveMode', 'scan');
    const [busy, setBusy] = useState(null);

    const run = async (key, task) => {
        setBusy(key);
        try {
            await task();
        } finally {
            setBusy(null);
        }
    };

    const handleRefresh = () =>
        run('refresh', async () => {
            await queryClient.invalidateQueries();
            toast.success('Datos actualizados');
        });

    const handleClearLocal = () => {
        cache.clear();
        toast.success('Caché local vaciada');
    };

    const handleClearOffline = async () => {
        const ok = await confirm({ title: '¿Borrar archivos sin conexión?', description: 'Se vacía el almacenamiento de la app en este dispositivo y se recarga. Tus datos siguen en la nube.', confirmLabel: 'Borrar y recargar', variant: 'destructive' });
        if (!ok) return;
        await run('offline', async () => {
            if ('caches' in window) await Promise.all((await caches.keys()).map(key => caches.delete(key)));
            window.location.reload();
        });
    };

    const handleReset = async () => {
        const ok = await confirm({ title: '¿Restablecer ajustes del dispositivo?', description: 'Tema, vistas y barra lateral vuelven a su valor inicial. Tu biblioteca activa y la configuración de IA se conservan.', confirmLabel: 'Restablecer', variant: 'destructive' });
        if (!ok) return;
        const current = settings.getAll();
        settings.setAll({ ...defaultSettings, workspaceId: current.workspaceId, ai: current.ai });
        toast.success('Ajustes restablecidos');
    };

    const spinner = key => (busy === key ? <Spinner /> : undefined);

    return (
        <SettingsLayout title='Este dispositivo' subtitle='Solo en este navegador' trail={TRAIL}>

            <SettingsGroup title='Apariencia'>
                <SettingsRow icon={PaletteIcon} label='Tema' trailing={<ThemeSegmented />} />
                <SettingsRow icon={ColumnsIcon} label='Barra lateral expandida' trailing={<Switch checked={sidebarOpen} onCheckedChange={setSidebarOpen} aria-label='Barra lateral expandida' />} className='max-md:hidden' />
            </SettingsGroup>

            <SettingsGroup title='Escáner'>
                <SettingsRow
                    icon={BarcodeIcon}
                    label='Al guardar un libro escaneado'
                    hint='Qué hace el botón de guardar del formulario'
                    trailing={
                        <Tabs value={scanSaveMode} onValueChange={setScanSaveMode}>
                            <TabsList className='h-9'>
                                <TabsTrigger value='scan'>Escanear otro</TabsTrigger>
                                <TabsTrigger value='finish'>Terminar</TabsTrigger>
                            </TabsList>
                        </Tabs>
                    }
                />
            </SettingsGroup>

            <SettingsGroup title='Inteligencia artificial'>
                <SettingsRow icon={RobotIcon} label='Tu propia clave' hint='Se guarda solo en este navegador' />
                <SettingsBody>
                    <AiIntegrationSection />
                </SettingsBody>
            </SettingsGroup>

            <SettingsGroup title='Caché y datos'>
                <SettingsRow icon={ArrowsClockwiseIcon} label='Actualizar datos' hint='Vuelve a pedir todo a la nube' onClick={handleRefresh} disabled={busy === 'refresh'} trailing={spinner('refresh')} />
                <SettingsRow icon={BroomIcon} label='Vaciar caché local' hint='Fotos de autores y búsquedas guardadas' onClick={handleClearLocal} />
                <SettingsRow icon={CloudSlashIcon} label='Borrar archivos sin conexión' hint='Vacía el almacenamiento de la app y recarga' onClick={handleClearOffline} disabled={busy === 'offline'} trailing={spinner('offline')} />
                <SettingsRow icon={ArrowCounterClockwiseIcon} label='Restablecer ajustes' tone='destructive' onClick={handleReset} />
            </SettingsGroup>
        </SettingsLayout>
    );
};
