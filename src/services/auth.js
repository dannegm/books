import { supabase } from '@/services/supabase';

// shouldCreateUser: true means the same call handles both signup and login —
// Supabase creates the user on first use, no separate "does this email
// exist" branch needed client-side. Same email-code (OTP) flow as stuffbox,
// and the same auth.users, so an existing stuffbox account signs in here
// with the same email.
export const sendLoginCode = email =>
    supabase().auth.signInWithOtp({
        email,
        options: { shouldCreateUser: true },
    });

export const verifyLoginCode = (email, token) =>
    supabase().auth.verifyOtp({ email, token, type: 'email' });

// Read-only — lets the login screen recognize an existing books account and
// show its saved name/avatar before the code is even sent. Never writes.
// See books.get_profile_identity_by_email in db.sql.
export const getProfileIdentityByEmail = async email => {
    const { data, error } = await supabase().rpc('get_profile_identity_by_email', {
        p_email: email,
    });
    if (error) throw error;

    const row = data?.[0];
    if (!row) return null;

    return { name: row.name, gender: row.gender, avatarSeed: row.avatar_seed, color: row.color };
};
