/**
 * supabase.js — canonical re-export of the shared Supabase client.
 *
 * Both this file and supabaseClient.js used to be separate instances,
 * which caused auth state mismatches. All code now reads from the
 * single client defined in supabaseClient.js.
 */
export { supabase, default } from './supabaseClient';
