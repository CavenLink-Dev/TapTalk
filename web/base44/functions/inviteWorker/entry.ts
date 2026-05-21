import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { business_id, business_name, worker_email, worker_name, role_title } = body || {};
    if (!business_id || !worker_email || !worker_name) {
      return Response.json({ error: 'Missing fields' }, { status: 400 });
    }

    // 1) create a Worker record in invited state
    const token = `inv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    const worker = await base44.entities.Worker.create({
      business_id,
      full_name: worker_name,
      email: worker_email,
      role_title: role_title || 'Support Worker',
      status: 'invited',
      invite_token: token,
      invite_sent_at: new Date().toISOString(),
    });

    // 2) send the invite email
    const origin = req.headers.get('origin') || '';
    const joinUrl = `${origin}/auth?mode=signup&role=support_worker&business_id=${encodeURIComponent(business_id)}&token=${encodeURIComponent(token)}`;
    const businessLabel = business_name || 'your business';

    await base44.integrations.Core.SendEmail({
      to: worker_email,
      subject: `You're invited to join ${businessLabel} on VocaLink Care`,
      from_name: businessLabel,
      body: `Hi ${worker_name},

${user.full_name || 'Your employer'} has invited you to join ${businessLabel} on VocaLink Care as a ${role_title || 'Support Worker'}.

To accept, sign up here:
${joinUrl}

Your Business ID (you'll need it during signup):
${business_id}

If the link doesn't work, open VocaLink Care, choose Sign Up → Support Worker, and enter the Business ID above.

Welcome aboard!`,
    });

    return Response.json({ success: true, worker });
  } catch (error) {
    return Response.json({ success: false, error: error.message }, { status: 500 });
  }
});