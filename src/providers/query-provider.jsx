import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Freshness, not realtime: refetch on window focus and after mutations (no
// Supabase Realtime subscriptions).
const queryClient = new QueryClient({
    defaultOptions: { queries: { refetchOnWindowFocus: true, staleTime: 30_000 } },
});

export const QueryProvider = ({ children }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);
