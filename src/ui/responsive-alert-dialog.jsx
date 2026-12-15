
import { createContext, useContext } from 'react';
import { useIsMobile } from '@/hooks/use-mobile';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/ui/alert-dialog';
import {
    Drawer,
    DrawerClose,
    DrawerContent,
    DrawerDescription,
    DrawerFooter,
    DrawerHeader,
    DrawerTitle,
} from '@/ui/drawer';
import { Button } from '@/ui/button';
import { cn } from '@/helpers/utils';

// Same shape as ResponsiveDialog (src/ui/responsive-dialog.jsx) — a centered
// AlertDialog on desktop, a bottom Drawer on mobile — for confirm()'s single
// shared instance (src/providers/confirm-provider.jsx), which otherwise
// showed as a centered dialog on every breakpoint. Read once per instance and
// shared via context for the same reason ResponsiveDialog does: Root and
// Content picking mismatched mobile values a render apart would otherwise
// briefly pair AlertDialog with DrawerContent or vice versa.
const ResponsiveAlertDialogMobileContext = createContext(false);
const useResponsiveAlertDialogMobile = () => useContext(ResponsiveAlertDialogMobileContext);

export const ResponsiveAlertDialog = ({ children, ...props }) => {
    const isMobile = useIsMobile();
    const Root = isMobile ? Drawer : AlertDialog;
    return (
        <ResponsiveAlertDialogMobileContext.Provider value={isMobile}>
            <Root data-slot='responsive-alert-dialog' {...props}>
                {children}
            </Root>
        </ResponsiveAlertDialogMobileContext.Provider>
    );
};

export const ResponsiveAlertDialogContent = ({ ...props }) => {
    const isMobile = useResponsiveAlertDialogMobile();
    if (isMobile) return <DrawerContent data-slot='responsive-alert-dialog-content' {...props} />;
    return <AlertDialogContent data-slot='responsive-alert-dialog-content' {...props} />;
};

export const ResponsiveAlertDialogHeader = ({ ...props }) => {
    const isMobile = useResponsiveAlertDialogMobile();
    const Header = isMobile ? DrawerHeader : AlertDialogHeader;
    return <Header data-slot='responsive-alert-dialog-header' {...props} />;
};

export const ResponsiveAlertDialogFooter = ({ ...props }) => {
    const isMobile = useResponsiveAlertDialogMobile();
    const Footer = isMobile ? DrawerFooter : AlertDialogFooter;
    return <Footer data-slot='responsive-alert-dialog-footer' {...props} />;
};

export const ResponsiveAlertDialogTitle = ({ ...props }) => {
    const isMobile = useResponsiveAlertDialogMobile();
    const Title = isMobile ? DrawerTitle : AlertDialogTitle;
    return <Title data-slot='responsive-alert-dialog-title' {...props} />;
};

export const ResponsiveAlertDialogDescription = ({ ...props }) => {
    const isMobile = useResponsiveAlertDialogMobile();
    const Description = isMobile ? DrawerDescription : AlertDialogDescription;
    return <Description data-slot='responsive-alert-dialog-description' {...props} />;
};

// Wraps any content between Header and Footer (confirm-provider.jsx's
// type-to-confirm Field, currently the only user) — AlertDialogContent
// already pads its whole popup (p-6, so every direct child inherits side
// padding for free), but DrawerContent only pads Header/Footer individually
// (each p-4 on their own box), leaving a plain child sat between them with no
// side padding at all on mobile.
export const ResponsiveAlertDialogBody = ({ className, ...props }) => {
    const isMobile = useResponsiveAlertDialogMobile();
    return (
        <div data-slot='responsive-alert-dialog-body' className={cn(isMobile && 'px-4', className)} {...props} />
    );
};

// Always a plain Button, both breakpoints — confirm-provider.jsx calls
// settle(true) itself on click (and keeps it disabled during the
// type-to-confirm guard), so there's no primitive auto-close to swap; Drawer
// has no dedicated "action" close variant to reach for here anyway.
export const ResponsiveAlertDialogAction = ({ ...props }) => (
    <Button data-slot='responsive-alert-dialog-action' {...props} />
);

export const ResponsiveAlertDialogCancel = ({ variant = 'outline', size = 'default', ...props }) => {
    const isMobile = useResponsiveAlertDialogMobile();
    if (isMobile) {
        return (
            <DrawerClose
                data-slot='responsive-alert-dialog-cancel'
                render={<Button variant={variant} size={size} />}
                {...props}
            />
        );
    }
    return (
        <AlertDialogCancel
            data-slot='responsive-alert-dialog-cancel'
            variant={variant}
            size={size}
            {...props}
        />
    );
};
