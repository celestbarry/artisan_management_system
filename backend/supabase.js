 import { createClient } from '@supabase/supabase-js';
 import dotenv from 'dotenv';

 dotenv.config();



 const supabaseUrl = process.env.SUPABASE_URL;
 const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY;

 if (!supabaseUrl || !supabaseKey) {
     throw new Error('Supabase URL or publishable key is missing from .env');
 }


 // General Supabase connection

 export const supabase = createClient(
     supabaseUrl,
     supabaseKey
 );


 // Authenticated user's Supabase connection

 export const createUserClient = (accessToken) => {

     return createClient(
         supabaseUrl,
         supabaseKey, {
             global: {
                 headers: {
                     Authorization: `Bearer ${accessToken}`
                 }
             }
         }
     );
 };