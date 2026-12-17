import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { DatabaseIcon, PencilSimpleIcon, PlusIcon, TrashIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Skeleton } from '@/ui/skeleton';
import { Spinner } from '@/ui/spinner';
import { Textarea } from '@/ui/textarea';
import { Field, FieldGroup, FieldLabel } from '@/ui/field';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/tooltip';
import { ResponsiveDialog, ResponsiveDialogContent, ResponsiveDialogFooter, ResponsiveDialogHeader, ResponsiveDialogTitle } from '@/ui/responsive-dialog';
import { SettingsRow } from '@/components/settings/settings-ui';
import { useConfirm } from '@/hooks/use-confirm';
import { appSettingsListQuery, deleteAppSettingMutation, setAppSettingMutation } from '@/queries/app-settings';

const FORM_ID = 'app-setting-form';
const preview = value => {
    const text = JSON.stringify(value);
    return text.length > 60 ? `${text.slice(0, 60)}…` : text;
};

// Create / edit one `app_settings` row. The value is raw JSON; key is fixed once it exists.
const AppSettingDialog = ({ entry, open, onOpenChange }) => {
    const queryClient = useQueryClient();
    const isNew = !entry?.key;
    const [key, setKey] = useState(entry?.key ?? '');
    const [raw, setRaw] = useState(entry?.key ? JSON.stringify(entry.value, null, 2) : '{}');
    const [error, setError] = useState(null);

    const save = useMutation(
        setAppSettingMutation({
            onSuccess: () => {
                queryClient.invalidateQueries({ queryKey: ['app-settings'] });
                queryClient.invalidateQueries({ queryKey: ['app-setting'] });
                onOpenChange(false);
                toast.success('Ajuste guardado');
            },
            onError: err => toast.error(err.message ?? 'No se pudo guardar'),
        }),
    );

    const handleSubmit = event => {
        event.preventDefault();
        let value;
        try {
            value = JSON.parse(raw);
        } catch {
            return setError('JSON no válido');
        }
        setError(null);
        save.mutate({ key: key.trim(), value });
    };

    return (
        <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
            <ResponsiveDialogContent data-block='AppSettingDialog'>
                <ResponsiveDialogHeader>
                    <ResponsiveDialogTitle className='font-merriweather'>{isNew ? 'Nuevo ajuste global' : entry.key}</ResponsiveDialogTitle>
                </ResponsiveDialogHeader>
                <form id={FORM_ID} onSubmit={handleSubmit} className='px-4 sm:px-0'>
                    <FieldGroup>
                        {isNew && (
                            <Field>
                                <FieldLabel htmlFor='app-setting-key'>Clave</FieldLabel>
                                <Input id='app-setting-key' value={key} onChange={event => setKey(event.target.value)} className='font-mono' />
                            </Field>
                        )}
                        <Field>
                            <FieldLabel htmlFor='app-setting-value'>Valor (JSON)</FieldLabel>
                            <Textarea id='app-setting-value' value={raw} onChange={event => setRaw(event.target.value)} aria-invalid={!!error} className='max-h-64 font-mono text-xs' spellCheck={false} />
                            {error && <p className='text-xs text-destructive'>{error}</p>}
                        </Field>
                    </FieldGroup>
                </form>
                <ResponsiveDialogFooter>
                    <Button type='submit' form={FORM_ID} disabled={save.isPending || !key.trim()}>
                        {save.isPending && <Spinner data-icon='inline-start' />}
                        Guardar
                    </Button>
                </ResponsiveDialogFooter>
            </ResponsiveDialogContent>
        </ResponsiveDialog>
    );
};

// Global key/value store (`app_settings`): anyone signed in reads it, only admins write.
export const AppSettingsEditor = () => {
    const queryClient = useQueryClient();
    const confirm = useConfirm();
    const { data, isPending, isError } = useQuery(appSettingsListQuery());
    const [editing, setEditing] = useState(null);

    const destroy = useMutation(
        deleteAppSettingMutation({
            onSuccess: () => queryClient.invalidateQueries({ queryKey: ['app-settings'] }),
            onError: error => toast.error(error.message ?? 'No se pudo eliminar'),
        }),
    );

    const handleDelete = async entry => {
        const ok = await confirm({ title: `¿Eliminar «${entry.key}»?`, confirmLabel: 'Eliminar', variant: 'destructive', confirmText: entry.key });
        if (ok) destroy.mutate(entry.key);
    };

    return (
        <section data-block='AppSettingsEditor' className='flex flex-col gap-2'>
            <div className='flex items-center justify-between gap-2 px-1'>
                <h2 className='font-merriweather text-xs tracking-wide text-muted-foreground uppercase'>Ajustes globales</h2>
                <Button size='xs' variant='outline' onClick={() => setEditing({})}>
                    <PlusIcon /> Nuevo
                </Button>
            </div>
            <div className='surface-paper flex flex-col divide-y divide-border/60 overflow-hidden rounded-2xl'>
                {isPending && <Skeleton className='m-3 h-10 rounded-lg' />}
                {isError && <p className='p-4 text-sm text-destructive'>No se pudieron cargar.</p>}
                {data?.length === 0 && <SettingsRow icon={DatabaseIcon} label='Sin ajustes globales' />}
                {data?.map(entry => (
                    <SettingsRow
                        key={entry.key}
                        icon={DatabaseIcon}
                        label={<span className='font-mono text-xs'>{entry.key}</span>}
                        hint={<span className='font-mono'>{preview(entry.value)}</span>}
                        trailing={
                            <span className='flex shrink-0 items-center gap-1'>
                                <Tooltip>
                                    <TooltipTrigger render={<Button size='icon-sm' variant='ghost' aria-label='Editar' onClick={() => setEditing(entry)} />}>
                                        <PencilSimpleIcon />
                                    </TooltipTrigger>
                                    <TooltipContent>Editar</TooltipContent>
                                </Tooltip>
                                <Tooltip>
                                    <TooltipTrigger render={<Button size='icon-sm' variant='ghost' aria-label='Eliminar' onClick={() => handleDelete(entry)} />}>
                                        <TrashIcon />
                                    </TooltipTrigger>
                                    <TooltipContent>Eliminar</TooltipContent>
                                </Tooltip>
                            </span>
                        }
                    />
                ))}
            </div>
            {editing && <AppSettingDialog key={editing.key ?? 'new'} entry={editing} open onOpenChange={open => !open && setEditing(null)} />}
        </section>
    );
};
