/**
 * VocaBusinessSettings — owner-only settings page.
 * Sections: Identity (ABN/NDIS), Profile, Sign out.
 */
import { useState } from 'react';
import BusinessLayout from '@/components/business/BusinessLayout';
import PageTransition from '@/components/vocalink/PageTransition';
import BusinessIdentityPanel from '@/components/business/BusinessIdentityPanel';
import { useVocaAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { ShieldCheck, User, LogOut } from 'lucide-react';

const SECTIONS = [
  { id: 'identity', label: 'Business Identity', icon: ShieldCheck },
  { id: 'profile', label: 'Owner Profile', icon: User },
  { id: 'signout', label: 'Sign Out', icon: LogOut, danger: true },
];

export default function VocaBusinessSettings() {
  const { profile, user, signOut } = useVocaAuth();
  const [active, setActive] = useState('identity');

  return (
    <BusinessLayout>
      <PageTransition className="px-4 sm:px-6 pt-5 pb-28 max-w-3xl mx-auto">
        <h1 className="ios-large-title text-foreground mb-1">Settings</h1>
        <p className="ios-footnote mb-5">Manage your business identity, compliance status and account.</p>

        {/* Section tabs */}
        <div className="grid grid-cols-3 gap-2 mb-5">
          {SECTIONS.map(s => {
            const Icon = s.icon;
            const isActive = active === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setActive(s.id)}
                className={`ios-press flex flex-col items-center gap-2 px-3 py-4 rounded-2xl
                  ${s.danger
                    ? (isActive ? 'bg-destructive text-destructive-foreground' : 'bg-destructive/10 text-destructive')
                    : (isActive ? 'bg-primary text-primary-foreground' : 'bg-card-elevated text-foreground')}
                `}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[12px] font-bold">{s.label}</span>
              </button>
            );
          })}
        </div>

        {active === 'identity' && (
          <div className="ios-card p-4 sm:p-5">
            <BusinessIdentityPanel />
          </div>
        )}

        {active === 'profile' && (
          <div className="ios-card p-5 space-y-3">
            <p className="text-[14px] font-bold text-foreground">{profile?.full_name || '—'}</p>
            <p className="text-[12px] text-muted-foreground font-mono">{user?.email}</p>
            <p className="text-[12px] text-muted-foreground">
              Role: {profile?.role || 'owner'} · Business ID:{' '}
              <span className="font-mono">{profile?.business_id || '—'}</span>
            </p>
          </div>
        )}

        {active === 'signout' && (
          <div className="ios-card p-5 space-y-3">
            <p className="text-[13px] text-muted-foreground">
              Signing out ends your current session. All business data remains securely stored.
            </p>
            <Button variant="destructive" onClick={signOut} className="gap-2 w-full" size="lg">
              <LogOut className="w-4 h-4" /> Sign Out
            </Button>
          </div>
        )}
      </PageTransition>
    </BusinessLayout>
  );
}