import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Deploy this function with SUPABASE_SERVICE_ROLE_KEY set server-side only.
// Schedule it daily from Supabase Scheduled Functions / pg_cron with either:
//   * Authorization: Bearer ${CRON_SECRET}, if CRON_SECRET is configured, or
//   * Authorization: Bearer ${SUPABASE_SERVICE_ROLE_KEY} from trusted backend only.
// Do not call this function from the mobile app.

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    if (req.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), {
        status: 405,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const url = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const cronSecret = Deno.env.get('CRON_SECRET');
    if (!url || !serviceRoleKey) throw new Error('Supabase service environment is not configured');

    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
    if (!token || (cronSecret ? token !== cronSecret : token !== serviceRoleKey)) {
      return new Response(JSON.stringify({ error: 'Forbidden' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const serviceClient = createClient(url, serviceRoleKey);
    const { data: requests, error } = await serviceClient
      .from('account_deletion_requests')
      .select('id,user_id')
      .eq('status', 'pending')
      .lte('scheduled_for', new Date().toISOString())
      .limit(100);

    if (error) throw error;

    const results: Array<{ request_id: string; user_id: string; deleted: boolean; error?: string }> = [];
    for (const request of requests ?? []) {
      // Best-effort audit marker before auth deletion. The current schema links
      // account_deletion_requests to profiles with ON DELETE CASCADE, so durable
      // deletion audit history requires a future non-cascading audit table.
      await serviceClient
        .from('account_deletion_requests')
        .update({ status: 'processing', completed_at: new Date().toISOString() })
        .eq('id', request.id);

      const { error: deleteError } = await serviceClient.auth.admin.deleteUser(request.user_id);
      if (deleteError) {
        await serviceClient
          .from('account_deletion_requests')
          .update({ status: 'pending', completed_at: null })
          .eq('id', request.id);
        results.push({ request_id: request.id, user_id: request.user_id, deleted: false, error: deleteError.message });
        continue;
      }
      await serviceClient
        .from('account_deletion_requests')
        .update({ status: 'completed', completed_at: new Date().toISOString() })
        .eq('id', request.id);
      results.push({ request_id: request.id, user_id: request.user_id, deleted: true });
    }

    return new Response(JSON.stringify({ processed: results.length, results }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
