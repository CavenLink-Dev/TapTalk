/**
 * ReferenceIssuer — small card on the AAP page that lets a Participant or
 * Parental Supervision generate a single-use reference code that a Practitioner
 * can use to sign in. Codes can be revoked at any time.
 */
import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { generateReferenceCode } from '@/lib/practitionerRefs';
import { useVocaAuth } from '@/context/AuthContext';
import { KeyRound, Copy, Check, Trash2 } from 'lucide-react';
import { haptics } from '@/lib/haptics';

export default function ReferenceIssuer() {
  const { profile, user } = useVocaAuth();
  const ndis = profile?.ndis_number || profile?.dependent_ndis_number;
  const participantName = profile?.role === 'guardian'
    ? (profile?.dependent_name || 'Dependent')
    : (profile?.full_name || 'Participant');

  const [items, setItems] = useState([]);
  const [creating, setCreating] = useState(false);
  const [copiedCode, setCopiedCode] = useState('');

  async function load() {
    if (!ndis) return;
    const rows = await base44.entities.ParticipantReference
      .filter({ participant_ndis: ndis }, '-created_date', 20)
      .catch(() => []);
    setItems(rows || []);
  }
  useEffect(() => { load(); }, [ndis]); // eslint-disable-line

  const issue = async () => {
    if (!ndis) return;
    setCreating(true); haptics.medium();
    const code = generateReferenceCode();
    const row = await base44.entities.ParticipantReference.create({
      code,
      participant_ndis: ndis,
      participant_name: participantName,
      issued_by_role: profile?.role === 'guardian' ? 'guardian' : 'participant',
      issued_by_email: user?.email,
      business_id: profile?.business_id,
    });
    setItems(i => [row, ...i]);
    setCreating(false); haptics.success();
  };

  const copy = (code) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    haptics.success();
    setTimeout(() => setCopiedCode(''), 1500);
  };

  const revoke = async (id) => {
    if (!confirm('Revoke this reference? The practitioner will lose access.')) return;
    await base44.entities.ParticipantReference.update(id, { revoked: true });
    load();
  };

  if (!ndis) return null;

  return (
    <section
      style={{
        borderRadius: 18,
        background: 'rgba(28,28,30,0.55)',
        backdropFilter: 'saturate(180%) blur(28px)',
        WebkitBackdropFilter: 'saturate(180%) blur(28px)',
        border: '0.5px solid rgba(255,255,255,0.10)',
        overflow: 'hidden',
      }}
    >
      <header style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 16px', borderBottom: '0.5px solid rgba(255,255,255,0.08)' }}>
        <div style={{ width: 32, height: 32, borderRadius: 10, background: 'rgba(10,132,255,0.18)', color: '#0A84FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <KeyRound style={{ width: 16, height: 16 }} strokeWidth={2} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#fff' }}>Practitioner Access Codes</h3>
          <p style={{ margin: 0, fontSize: 11, color: 'rgba(235,235,245,0.55)' }}>Issue a code to link a therapist to {participantName}.</p>
        </div>
        <button
          onClick={issue}
          disabled={creating}
          className="ios-press"
          style={{
            height: 32, padding: '0 12px', borderRadius: 999,
            background: 'rgba(118,118,128,0.30)', color: '#fff',
            border: '0.5px solid rgba(255,255,255,0.12)',
            fontSize: 12, fontWeight: 600,
          }}
        >
          {creating ? 'Creating…' : 'Issue Code'}
        </button>
      </header>

      {items.length === 0 ? (
        <p style={{ padding: '16px', textAlign: 'center', fontSize: 12, color: 'rgba(235,235,245,0.45)' }}>
          No codes issued. Tap “Issue Code” to grant a practitioner access.
        </p>
      ) : (
        <div>
          {items.map(r => (
            <div key={r.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', borderTop: '0.5px solid rgba(255,255,255,0.06)' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ margin: 0, fontFamily: 'ui-monospace, "SF Mono", monospace', fontSize: 15, fontWeight: 700, color: r.revoked ? 'rgba(235,235,245,0.35)' : '#fff', textDecoration: r.revoked ? 'line-through' : 'none' }}>
                  {r.code}
                </p>
                <p style={{ margin: '2px 0 0', fontSize: 11, color: 'rgba(235,235,245,0.5)' }}>
                  {r.revoked ? 'Revoked' : r.claimed_by_practitioner_id ? 'Claimed' : 'Unclaimed'}
                </p>
              </div>
              {!r.revoked && (
                <button onClick={() => copy(r.code)} aria-label="Copy code" className="ios-press w-9 h-9 rounded-md flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.06)', color: '#fff' }}>
                  {copiedCode === r.code ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </button>
              )}
              {!r.revoked && (
                <button onClick={() => revoke(r.id)} aria-label="Revoke" className="ios-press w-9 h-9 rounded-md flex items-center justify-center" style={{ background: 'rgba(255,69,58,0.12)', color: '#FF453A' }}>
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}