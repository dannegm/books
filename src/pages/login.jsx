import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { ArrowLeftIcon, BooksIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/ui/input-otp';
import { Spinner } from '@/ui/spinner';
import { UserAvatar } from '@/ui/user-avatar';
import { useAuth } from '@/providers/auth-provider';
import { usePageTitle } from '@/hooks/use-page-title';
import { sendLoginCode, verifyLoginCode, getProfileIdentityByEmail } from '@/services/auth';
import { setPendingIdentity } from '@/services/provision-account';
import { generateColor, generateGender, generateName } from '@/helpers/identity';

const CODE_LENGTH = 6;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// One page for sign-in and sign-up: email -> 6-digit code. A brand-new email
// gets an auto-generated identity (name/color/avatar) that is stashed before
// the code is sent, so it becomes their profile; an existing account shows
// its saved identity instead. Both are editable later in settings.
export const LoginPage = () => {
    usePageTitle('Entrar');
    const navigate = useNavigate();
    const { user, isLoading } = useAuth();

    const [step, setStep] = useState('email');
    const [email, setEmail] = useState('');
    const [code, setCode] = useState('');
    const [isBusy, setIsBusy] = useState(false);
    const [existing, setExisting] = useState(null);

    const generated = useMemo(
        () => ({ name: generateName(), color: generateColor(), gender: generateGender(), avatarSeed: crypto.randomUUID() }),
        [],
    );
    const identity = existing ?? generated;

    useEffect(() => {
        if (isLoading || !user) return;
        const next = sessionStorage.getItem('books:after-login');
        sessionStorage.removeItem('books:after-login');
        navigate({ to: next ?? '/', replace: true });
    }, [user, isLoading, navigate]);

    const handleEmail = async event => {
        event.preventDefault();
        const clean = email.trim().toLowerCase();
        if (!EMAIL_PATTERN.test(clean)) return toast.error('Escribe un correo válido');

        setIsBusy(true);
        try {
            const found = await getProfileIdentityByEmail(clean).catch(() => null);
            setExisting(found);
            if (!found) setPendingIdentity(generated);
            const { error } = await sendLoginCode(clean);
            if (error) throw error;
            setEmail(clean);
            setStep('code');
        } catch (error) {
            toast.error(error.message ?? 'No se pudo enviar el código');
        } finally {
            setIsBusy(false);
        }
    };

    const handleCode = async value => {
        setCode(value);
        if (value.length < CODE_LENGTH) return;

        setIsBusy(true);
        const { error } = await verifyLoginCode(email, value);
        setIsBusy(false);
        if (error) {
            setCode('');
            toast.error('Código incorrecto o vencido');
        }
    };

    return (
        <main
            data-block='LoginPage'
            className='pt-safe pb-safe flex min-h-dvh flex-col items-center justify-center px-6'
        >
            <div className='flex w-full max-w-sm flex-col items-center gap-8'>
                <div className='flex flex-col items-center gap-3 text-center'>
                    <span className='flex-center size-14 rounded-2xl bg-brand/15 text-brand [&>svg]:size-8'>
                        <BooksIcon weight='duotone' />
                    </span>
                    <h1 className='font-merriweather text-3xl'>Books</h1>
                    <p className='text-sm text-muted-foreground'>Tu biblioteca, en un solo lugar.</p>
                </div>

                {step === 'email' && (
                    <form onSubmit={handleEmail} className='flex w-full flex-col gap-3'>
                        <Input
                            type='email'
                            inputMode='email'
                            autoComplete='email'
                            autoFocus
                            placeholder='tu@correo.com'
                            value={email}
                            onChange={event => setEmail(event.target.value)}
                            className='h-11'
                        />
                        <Button type='submit' size='lg' disabled={isBusy || !email} className='h-11'>
                            {isBusy ? <Spinner /> : 'Enviarme un código'}
                        </Button>
                        <p className='text-center text-xs text-muted-foreground'>
                            Si no tienes cuenta, se crea al verificar el código.
                        </p>
                    </form>
                )}

                {step === 'code' && (
                    <div className='flex w-full flex-col items-center gap-6'>
                        <div className='flex flex-col items-center gap-2 text-center'>
                            <UserAvatar
                                size='lg'
                                user={{
                                    name: identity.name,
                                    color: identity.color,
                                    gender: identity.gender,
                                    avatar_seed: identity.avatarSeed ?? identity.avatar_seed,
                                }}
                            />
                            <p className='font-merriweather text-lg'>{identity.name}</p>
                            <p className='text-sm text-muted-foreground'>
                                Te enviamos un código de {CODE_LENGTH} dígitos a{' '}
                                <span className='text-foreground'>{email}</span>
                            </p>
                        </div>
                        <InputOTP
                            maxLength={CODE_LENGTH}
                            value={code}
                            onChange={handleCode}
                            disabled={isBusy}
                            autoFocus
                            inputMode='numeric'
                        >
                            <InputOTPGroup>
                                {Array.from({ length: CODE_LENGTH }, (_, index) => (
                                    <InputOTPSlot key={index} index={index} />
                                ))}
                            </InputOTPGroup>
                        </InputOTP>
                        <Button
                            variant='ghost'
                            onClick={() => {
                                setStep('email');
                                setCode('');
                            }}
                            className='[&>svg]:size-4'
                        >
                            <ArrowLeftIcon /> Usar otro correo
                        </Button>
                    </div>
                )}
            </div>
        </main>
    );
};
