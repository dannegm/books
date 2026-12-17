
import { createContext, useCallback, useRef, useState } from 'react';
import { useCopyToClipboard } from '@uidotdev/usehooks';
import { CheckIcon, CopyIcon } from '@phosphor-icons/react';
import {
    ResponsiveAlertDialog,
    ResponsiveAlertDialogAction,
    ResponsiveAlertDialogCancel,
    ResponsiveAlertDialogBody,
    ResponsiveAlertDialogContent,
    ResponsiveAlertDialogDescription,
    ResponsiveAlertDialogFooter,
    ResponsiveAlertDialogHeader,
    ResponsiveAlertDialogTitle,
} from '@/ui/responsive-alert-dialog';
import { Field, FieldLabel } from '@/ui/field';
import { Input } from '@/ui/input';
import { useIsMobile } from '@/hooks/use-mobile';

export const ConfirmContext = createContext(null);

// Imperative confirm(options): Promise<boolean> backed by a single
// AlertDialog instance mounted once at the root — call sites just
// `await confirm({...})` instead of each screen owning its own dialog
// open-state boilerplate for what's always the same "sure?" shape
// (destructive delete confirmations, drag/transfer guardrails). Passing
// `cancelLabel: null` drops the Cancel button, so the same plumbing also
// covers plain acknowledge-only messages (the former `window.alert` spots).
//
// `confirmText` (optional) turns this into a type-to-confirm dialog — the
// Confirm button stays disabled until the typed value matches (trimmed,
// case-insensitive), the standard guard for destructive deletes across the
// app: the entity's own name where one exists, or the word "eliminar" where
// it doesn't (e.g. leaving a workspace).
export const ConfirmProvider = ({ children }) => {
    const [state, setState] = useState(null);
    const [typedValue, setTypedValue] = useState('');
    const [copied, setCopied] = useState(false);
    const [, copyToClipboard] = useCopyToClipboard();
    const $resolve = useRef(null);
    const isMobile = useIsMobile();

    const confirm = useCallback(
        ({
            title = '¿Estás seguro?',
            description,
            confirmLabel = 'Confirmar',
            cancelLabel = 'Cancelar',
            variant,
            confirmText: confirmTextOption,
        } = {}) =>
            new Promise(resolve => {
                // Every destructive confirmation is type-to-confirm on desktop (mobile skips it, see requiresTyping).
                const confirmText = confirmTextOption ?? (variant === 'destructive' ? 'eliminar' : undefined);
                $resolve.current = resolve;
                setTypedValue('');
                setCopied(false);
                setState({ title, description, confirmLabel, cancelLabel, variant, confirmText });
            }),
        [],
    );

    // Type-to-confirm is a desktop guard: on mobile (drawer) a tap on the confirm button is enough. Checked on every
    // path that confirms (button, Enter), not only through the disabled state.
    const requiresTyping = !!state?.confirmText && !isMobile;
    const isConfirmDisabled = requiresTyping && typedValue.trim().toLowerCase() !== state?.confirmText.trim().toLowerCase();
    const isConfirmDisabledNow = () => isConfirmDisabled;

    const settle = result => {
        if (result && isConfirmDisabledNow()) return;
        setState(null);
        setTypedValue('');
        setCopied(false);
        $resolve.current?.(result);
        $resolve.current = null;
    };

    const handleCopyConfirmText = () => {
        if (!state?.confirmText) return;
        copyToClipboard(state.confirmText);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };


    return (
        <ConfirmContext.Provider value={confirm}>
            {children}
            <ResponsiveAlertDialog open={!!state} onOpenChange={open => !open && settle(false)}>
                <ResponsiveAlertDialogContent data-block='ConfirmDialog'>
                    <ResponsiveAlertDialogHeader>
                        <ResponsiveAlertDialogTitle>{state?.title}</ResponsiveAlertDialogTitle>
                        {state?.description && (
                            <ResponsiveAlertDialogDescription>
                                {state.description}
                            </ResponsiveAlertDialogDescription>
                        )}
                    </ResponsiveAlertDialogHeader>
                    {requiresTyping && (
                        <ResponsiveAlertDialogBody>
                            <Field>
                                {/* `block` overrides FieldLabel's own `flex w-fit`, which
                                    otherwise splits this sentence into separate flex
                                    items (with gaps between them) instead of letting it
                                    wrap as normal inline text when the name is long. */}
                                <FieldLabel htmlFor='confirm-type-to-confirm' className='block w-full'>
                                    Escribe{' '}
                                    {/* A `span`, not a `button` — a button is an atomic
                                        inline-block box that can't break internally, so
                                        a long name would overflow instead of wrapping
                                        like the rest of this sentence does. */}
                                    <span
                                        role='button'
                                        tabIndex={0}
                                        onClick={handleCopyConfirmText}
                                        onKeyDown={event => {
                                            if (event.key === 'Enter' || event.key === ' ') {
                                                event.preventDefault();
                                                handleCopyConfirmText();
                                            }
                                        }}
                                        className='cursor-pointer font-semibold underline decoration-dotted underline-offset-2 hover:text-primary'
                                    >
                                        {state.confirmText}
                                        {copied ? (
                                            <CheckIcon className='ml-1 inline size-3.5 align-middle text-primary' />
                                        ) : (
                                            <CopyIcon className='ml-1 inline size-3.5 align-middle' />
                                        )}
                                    </span>{' '}
                                    para confirmar
                                </FieldLabel>
                                <Input
                                    id='confirm-type-to-confirm'
                                    autoFocus
                                    autoComplete='off'
                                    value={typedValue}
                                    onChange={event => setTypedValue(event.target.value)}
                                    onKeyDown={event => {
                                        if (event.key === 'Enter' && !isConfirmDisabled) settle(true);
                                    }}
                                />
                            </Field>
                        </ResponsiveAlertDialogBody>
                    )}
                    <ResponsiveAlertDialogFooter>
                        {state?.cancelLabel && (
                            <ResponsiveAlertDialogCancel onClick={() => settle(false)}>
                                {state.cancelLabel}
                            </ResponsiveAlertDialogCancel>
                        )}
                        <ResponsiveAlertDialogAction
                            variant={state?.variant}
                            disabled={isConfirmDisabled}
                            onClick={() => settle(true)}
                        >
                            {state?.confirmLabel}
                        </ResponsiveAlertDialogAction>
                    </ResponsiveAlertDialogFooter>
                </ResponsiveAlertDialogContent>
            </ResponsiveAlertDialog>
        </ConfirmContext.Provider>
    );
};
