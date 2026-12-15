import { NuqsAdapter } from 'nuqs/adapters/tanstack-router';
import { createProviders } from '@/helpers/providers';
import { TooltipProvider } from '@/ui/tooltip';
import { Toaster } from '@/ui/sonner';
import { QueryProvider } from './query-provider';
import { BusProvider } from './bus-provider';
import { DeviceProvider } from './device-provider';
import { DebugProvider } from './debug-provider';
import { ThemeProvider } from './theme-provider';
import { HeadlessGuard } from './headless-guard';
import { AuthProvider } from './auth-provider';
import { ConfirmProvider } from './confirm-provider';

// No ClientComponent/mounted gate here (that was a Next-only concern): this is
// a pure SPA, so everything below already renders only in the browser.
const AppProviders = createProviders([
    [QueryProvider],
    [NuqsAdapter],
    [BusProvider],
    [DeviceProvider],
    [DebugProvider],
    [ThemeProvider],
    [HeadlessGuard],
    [AuthProvider],
    [TooltipProvider],
    [ConfirmProvider],
]);

// Toaster isn't a context provider (it renders its own fixed-position
// portal), so it sits as a sibling instead of joining the AppProviders array.
export const Providers = ({ children }) => (
    <>
        <AppProviders>{children}</AppProviders>
        <Toaster />
    </>
);
