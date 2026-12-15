import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

let _client = null;

// Lazy singleton. Same Supabase project as stuffbox, own schema (`books`) —
// the schema must be listed under "Exposed schemas" in the dashboard. Plain
// supabase-js: the session lives in localStorage, no SSR helpers/cookies.
export const supabase = () => {
    if (_client) return _client;
    _client = createClient(SUPABASE_URL, SUPABASE_KEY, {
        db: { schema: 'books' },
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    });
    return _client;
};
