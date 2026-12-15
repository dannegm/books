import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { nanoid } from 'nanoid';
import { toast } from 'sonner';
import { EnvelopeSimpleIcon, SignOutIcon, WarningCircleIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Skeleton } from '@/ui/skeleton';
import { Spinner } from '@/ui/spinner';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/ui/empty';
import { Field, FieldLabel } from '@/ui/field';
import { PageHeader } from '@/components/layout/page-header';
import { IdentityCard } from '@/components/profile/identity-card';
import { SettingsGroup, SettingsRow, StickyActions } from '@/components/settings/settings-ui';
import { useAuth } from '@/providers/auth-provider';
import { usePageTitle } from '@/hooks/use-page-title';
import { myProfileQuery } from '@/queries/workspaces';
import { updateProfileMutation } from '@/queries/profiles';
import { generateName } from '@/helpers/identity';

const TRAIL = [{ label: 'Ajustes', to: '/settings' }, { label: 'Perfil' }];

const ProfileLoading = () => (
    <div data-block='ProfileLoading' className='mx-auto flex w-full max-w-lg flex-col gap-4 px-4 py-4'>
        <Skeleton className='h-10 w-40 rounded-lg' />
        <Skeleton className='h-44 w-full rounded-2xl' />
        <Skeleton className='h-16 w-full rounded-2xl' />
    </div>
);

const ProfileError = ({ onRetry }) => (
    <Empty data-block='ProfileError' className='mx-auto max-w-lg p-8'>
        <EmptyHeader>
            <EmptyMedia variant='icon' className='bg-destructive/10 text-destructive'>
                <WarningCircleIcon />
            </EmptyMedia>
            <EmptyTitle>No se pudo cargar</EmptyTitle>
            <EmptyDescription>Ocurrió un error al cargar tu perfil.</EmptyDescription>
        </EmptyHeader>
        <Button variant='outline' size='sm' onClick={onRetry}>
            Reintentar
        </Button>
    </Empty>
);

export const ProfilePage = () => {
    usePageTitle('Perfil');
    const queryClient = useQueryClient();
    const { user, signOut } = useAuth();
    const { data: profile, isPending, isError, refetch } = useQuery(myProfileQuery(user?.id, { enabled: !!user }));
    const [draft, setDraft] = useState(null);

    useEffect(() => {
        if (profile) setDraft({ name: profile.name, gender: profile.gender, avatarSeed: profile.avatar_seed, color: profile.color });
    }, [profile]);

    const save = useMutation(
        updateProfileMutation({
            onSuccess: updated => {
                queryClient.setQueryData(['profile', user?.id], updated);
                toast.success('Perfil actualizado');
            },
            onError: error => toast.error(error.message ?? 'No se pudo guardar'),
        }),
    );

    const dirty = useMemo(() => {
        if (!profile || !draft) return false;
        return draft.name.trim() !== profile.name || draft.gender !== profile.gender || draft.avatarSeed !== profile.avatar_seed || draft.color !== profile.color;
    }, [profile, draft]);

    if (isError) return <ProfileError onRetry={refetch} />;
    if (isPending || !profile || !draft) return <ProfileLoading />;

    const patch = values => setDraft(current => ({ ...current, ...values }));
    const handleSubmit = event => {
        event.preventDefault();
        if (!draft.name.trim() || !dirty) return;
        save.mutate({ id: user.id, name: draft.name.trim(), gender: draft.gender, avatarSeed: draft.avatarSeed, color: draft.color });
    };

    return (
        <section data-block='ProfilePage' className='mx-auto flex w-full max-w-lg flex-col gap-5 px-4 pb-6'>
            <PageHeader title='Perfil' trail={TRAIL} />

            <form onSubmit={handleSubmit} className='flex flex-col gap-5'>
                <IdentityCard
                    identity={draft}
                    onNameChange={name => patch({ name })}
                    onColorChange={color => patch({ color })}
                    onGenderChange={gender => patch({ gender })}
                    onRegenerateName={() => patch({ name: generateName() })}
                    onRegenerateAvatar={() => patch({ avatarSeed: nanoid(10) })}
                />

                <Field>
                    <FieldLabel htmlFor='profile-email'>Correo</FieldLabel>
                    <div className='relative'>
                        <EnvelopeSimpleIcon className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground' />
                        <Input id='profile-email' value={profile.email} disabled className='pl-9' />
                    </div>
                </Field>

                {dirty && (
                    <StickyActions>
                        <Button type='button' variant='ghost' onClick={() => setDraft({ name: profile.name, gender: profile.gender, avatarSeed: profile.avatar_seed, color: profile.color })}>
                            Descartar
                        </Button>
                        <Button type='submit' disabled={save.isPending || !draft.name.trim()}>
                            {save.isPending && <Spinner data-icon='inline-start' />}
                            Guardar
                        </Button>
                    </StickyActions>
                )}
            </form>

            <SettingsGroup>
                <SettingsRow icon={SignOutIcon} label='Cerrar sesión' tone='destructive' onClick={() => signOut()} />
            </SettingsGroup>
        </section>
    );
};
