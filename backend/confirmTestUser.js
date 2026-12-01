import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseAdmin = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SECRET_KEY, {
        auth: {
            autoRefreshToken: false,
            persistSession: false
        }
    }
);

const email = 'bgsworktest@gmail.com';

async function confirmTestUser() {
    try {
        // Find Mary's account
        const { data, error } =
        await supabaseAdmin.auth.admin.listUsers();

        if (error) {
            throw error;
        }

        const mary = data.users.find(
            user => user.email === email
        );

        if (!mary) {
            console.log('Mary account not found.');
            return;
        }

        // Confirm Mary's email
        const { data: result, error: updateError } =
        await supabaseAdmin.auth.admin.updateUserById(
            mary.id, { email_confirm: true }
        );

        if (updateError) {
            throw updateError;
        }

        console.log('Mary email confirmed successfully.');
        console.log('Email:', result.user.email);
        console.log('User ID:', result.user.id);
        console.log('Confirmed:', result.user.email_confirmed_at);

    } catch (error) {
        console.error('Confirmation failed:', error.message);
    }
}

confirmTestUser();