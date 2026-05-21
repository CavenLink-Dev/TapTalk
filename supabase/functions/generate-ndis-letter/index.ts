import Anthropic from 'npm:@anthropic-ai/sdk@0.52.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface LetterRequest {
  participantName: string;
  ndisNumber?: string;
  dateOfBirth?: string;
  goals: Array<{ title: string; category: string; description?: string; progress?: number }>;
  recentNotes: Array<{ note: string; created_at: string }>;
  speechPathologistName?: string;
  providerName?: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const body: LetterRequest = await req.json();

    const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
    if (!apiKey) throw new Error('ANTHROPIC_API_KEY not set');

    const client = new Anthropic({ apiKey });

    const today = new Date().toLocaleDateString('en-AU', {
      day: 'numeric', month: 'long', year: 'numeric',
    });

    const goalsText = body.goals.map((g) =>
      `- ${g.title} (${g.category})${g.description ? ': ' + g.description : ''}${g.progress != null ? ` — ${g.progress}% achieved` : ''}`
    ).join('\n');

    const notesText = body.recentNotes.slice(0, 5).map((n) =>
      `- ${new Date(n.created_at).toLocaleDateString('en-AU')}: ${n.note}`
    ).join('\n');

    const prompt = `You are an NDIS support coordinator writing a formal Assistive Technology (AT) provider letter on behalf of an AAC (Augmentative and Alternative Communication) app user. Write a professional letter that justifies VocaLink AAC app as a reasonable and necessary support under NDIS AT Support Category 05 (Communication).

Participant details:
- Name: ${body.participantName}
${body.ndisNumber ? `- NDIS Number: ${body.ndisNumber}` : ''}
${body.dateOfBirth ? `- Date of Birth: ${body.dateOfBirth}` : ''}
- Date: ${today}

NDIS Goals:
${goalsText || '- Communication support goals (details not specified)'}

${notesText ? `Recent Progress Notes:\n${notesText}` : ''}

${body.speechPathologistName ? `Speech Pathologist: ${body.speechPathologistName}` : ''}
${body.providerName ? `NDIS Provider: ${body.providerName}` : ''}

Write a formal letter (3–4 paragraphs) that:
1. Introduces the participant and their communication support needs
2. Explains VocaLink as an evidence-based AAC tool aligned with their NDIS goals
3. Justifies it as a reasonable and necessary support under AT Code 05 (Communication)
4. References the participant's progress and goals as evidence of need

Use formal Australian English. Do not include placeholders — if information is missing, write around it naturally. Output only the letter text, starting with "Dear NDIS Plan Manager," and ending with a closing.`;

    const message = await client.messages.create({
      model: 'claude-opus-4-7',
      max_tokens: 1024,
      thinking: { type: 'disabled' },
      messages: [{ role: 'user', content: prompt }],
    });

    const letterText = message.content
      .filter((b) => b.type === 'text')
      .map((b) => (b as { type: 'text'; text: string }).text)
      .join('');

    return new Response(
      JSON.stringify({ letter: letterText }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
