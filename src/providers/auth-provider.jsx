import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/services/supabase';
import { ensureAccountProvisioned } from '@/services/provision-account';

const AuthContext = createContext({
    user: null,
    session: null,
    isLoading: true,
    signOut: async () => {},
});

export const useAuth = () => useContext(AuthContext);

// onAuthStateChange fires INITIAL_SESSION first (restored from localStorage or
// null), then SIGNED_IN/SIGNED_OUT/TOKEN_REFRESHED as they happen — one
// listener covers both the initial load and every later transition.
// Provisioning runs here (not only after verifyOtp) because a session only
// exists once the user is actually authenticated.
export const AuthProvider = ({ children }) => {
    const [session, setSession] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const client = supabase();

        const {
            data: { subscription },
        } = client.auth.onAuthStateChange((event, nextSession) => {
            setSession(nextSession);
            setIsLoading(false);
            if (nextSession?.user) {
                // Deferred: supabase-js docs warn against awaiting other
                // supabase calls inside this callback (it can deadlock).
                setTimeout(() => ensureAccountProvisioned(client, nextSession.user), 0);
            }
        });

        return () => subscription.unsubscribe();
    }, []);

    const signOut = () => supabase().auth.signOut();

    return (
        <AuthContext.Provider value={{ user: session?.user ?? null, session, isLoading, signOut }}>
            {children}
        </AuthContext.Provider>
    );
};
