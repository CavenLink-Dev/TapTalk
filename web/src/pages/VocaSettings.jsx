import { useState } from 'react';
import { useVocaAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { ACCENT_THEMES } from '@/context/ThemeContext';
import Layout from '../components/vocalink/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Settings, User, Bell, Shield, Moon, Sun, Save,
  LogOut, Lock, ShieldCheck, UserCheck, Activity, ChevronRight, Award, FileText, AlertTriangle
} from 'lucide-react';
import { Link } from 'react-router-dom';
import CertificatesSection from '@/components/settings/CertificatesSection';
import NDISComplianceSection from '@/components/settings/NDISComplianceSection';

const SECTIONS = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'appearance', label: 'Appearance', icon: Sun },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'certificates', label: 'Certificates', icon: Award },
  { id: 'compliance', label: 'Compliance', icon: ShieldCheck },
  { id: 'privacy', label: 'Privacy & Data', icon: Shield },
  { id: 'account', label: 'Account', icon: Lock },
  { id: 'signout', label: 'Sign Out', icon: LogOut, danger: true },
];

export default function VocaSettings() {
  const { profile, updateProfile, signOut, user } = useVocaAuth();
  const { theme, toggleTheme, accentTheme, setAccentTheme } = useTheme();
  const [form, setForm] = useState({
    full_name: profile?.full_name || '',
    role: profile?.role || 'support_worker',
    organisation: profile?.organisation || '',
    phone: profile?.phone || '',
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [activeSection, setActiveSection] = useState('profile');

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    await updateProfile(form);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <Layout>
      <div className="page-pad max-w-5xl mx-auto animate-fade-in">
        <div className="flex flex-col gap-5">
          {/* Full-width nav grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
            {SECTIONS.map(s => {
              const Icon = s.icon;
              const active = activeSection === s.id;
              return (
                <button
                  key={s.id}
                  onClick={() => setActiveSection(s.id)}
                  className={`ios-press w-full flex flex-col items-center gap-2.5 px-4 py-5 rounded-2xl text-center transition-all
                    ${s.danger
                      ? (active
                          ? 'bg-destructive text-destructive-foreground shadow-lg shadow-destructive/20 scale-[1.02]'
                          : 'bg-destructive/10 text-destructive hover:bg-destructive/20 hover:scale-[1.01]')
                      : (active
                          ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20 scale-[1.02]'
                          : 'bg-card-elevated text-foreground hover:bg-accent hover:scale-[1.01]')}`}
                >
                  <Icon className="w-7 h-7" strokeWidth={active ? 2.25 : 1.75} />
                  <span className="text-[12px] font-bold leading-tight">{s.label}</span>
                </button>
              );
            })}
          </div>

          {/* Content */}
          <div className="space-y-5">
            {activeSection === 'profile' && (
              <div className="card-cl p-6">
                <h2 className="text-[13px] font-bold text-foreground mb-5">Profile Settings</h2>
                <form onSubmit={handleSave} className="space-y-4">
                  <div>
                    <label className="text-[11px] font-bold text-foreground mb-2 block">Full Name</label>
                    <Input value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} placeholder="Your full name" className="h-11" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-foreground mb-2 block">Email Address</label>
                    <Input value={user?.email || ''} disabled className="opacity-60 cursor-not-allowed h-11 font-mono" />
                    <p className="text-[11px] text-muted-foreground mt-1.5">Email cannot be changed here. Contact your administrator.</p>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-foreground mb-2 block">Role</label>
                    <select
                      value={form.role}
                      onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
                      className="w-full h-11 px-4 rounded-xl border border-input bg-background text-foreground text-[14px] focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <option value="support_worker">Support Worker</option>
                      <option value="speech_therapist">Speech Therapist</option>
                      <option value="occupational_therapist">Occupational Therapist</option>
                      <option value="coordinator">NDIS Coordinator</option>
                      <option value="parent_guardian">Parent / Guardian</option>
                      <option value="admin">Organisation Admin</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-foreground mb-2 block">Organisation</label>
                    <Input value={form.organisation} onChange={e => setForm(f => ({ ...f, organisation: e.target.value }))} placeholder="Your NDIS organisation" className="h-11" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-foreground mb-2 block">Phone</label>
                    <Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="+61 4xx xxx xxx" type="tel" className="h-11 font-mono" />
                  </div>
                  <Button type="submit" disabled={saving} className="gap-2 h-11" size="lg">
                    <Save className="w-4 h-4" />
                    {saved ? 'Saved' : saving ? 'Saving…' : 'Save Changes'}
                  </Button>
                </form>
              </div>
            )}

            {activeSection === 'appearance' && (
              <div className="card-cl p-6 space-y-5">
                <h2 className="text-[13px] font-bold text-foreground">Appearance</h2>

                {/* Light / Dark toggle */}
                <div className="flex items-center justify-between p-5 bg-card-elevated border border-border rounded-2xl">
                  <div>
                    <p className="font-semibold text-foreground text-[15px]">Mode</p>
                    <p className="text-[12px] text-muted-foreground mt-1">Switch between light and dark mode</p>
                  </div>
                  <Button variant="outline" size="lg" onClick={toggleTheme} className="gap-2 h-11">
                    {theme === 'dark'
                      ? <><Sun className="w-4 h-4" /> Light Mode</>
                      : <><Moon className="w-4 h-4" /> Dark Mode</>}
                  </Button>
                </div>

                {/* Colour theme — auth-style swatch picker */}
                <div className="p-5 bg-card-elevated border border-border rounded-2xl space-y-4">
                  <div>
                    <p className="font-semibold text-foreground text-[15px]">Colour Theme</p>
                    <p className="text-[12px] text-muted-foreground mt-1">Choose the button &amp; selection accent colour</p>
                  </div>
                  <div className="grid grid-cols-4 gap-3">
                    {ACCENT_THEMES.map(({ id, label, bg, fg, border }) => {
                      const active = accentTheme === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setAccentTheme(id)}
                          className="ios-press flex flex-col items-center gap-2"
                          aria-label={label}
                          aria-pressed={active}
                        >
                          <span
                            style={{
                              width: 52, height: 52,
                              borderRadius: 16,
                              background: bg,
                              border: active
                                ? '2px solid #00D9B9'
                                : `1px solid ${border}`,
                              boxShadow: active
                                ? '0 0 0 3px rgba(0,217,185,0.25)'
                                : '0 2px 8px rgba(0,0,0,0.18)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              transition: 'box-shadow 200ms cubic-bezier(0.32,0.72,0,1), border-color 200ms cubic-bezier(0.32,0.72,0,1)',
                            }}
                          >
                            {active && (
                              <span style={{
                                width: 18, height: 18, borderRadius: 999,
                                background: fg,
                                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                              }}>
                                <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                                  <path d="M2 5.5L4 7.5L8 3" stroke={bg} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                              </span>
                            )}
                          </span>
                          <span className="text-[11px] font-semibold text-muted-foreground">{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {activeSection === 'notifications' && (
              <div className="card-cl p-6">
                <h2 className="text-[13px] font-bold text-foreground mb-5">Notification Preferences</h2>
                <div className="space-y-3">
                  {[
                    { label: 'Emergency Alerts', description: 'Immediate alerts when a participant triggers an emergency phrase', default: true },
                    { label: 'New Incident Reports', description: 'Notified when a new incident is logged for your participants', default: true },
                    { label: 'Goal Progress Updates', description: 'Weekly summary of goal progress for your participants', default: false },
                    { label: 'System Updates', description: 'Important platform updates and maintenance', default: true },
                  ].map(({ label, description, default: def }) => (
                    <div key={label} className="flex items-start justify-between gap-4 p-5 bg-card-elevated border border-border rounded-2xl">
                      <div>
                        <p className="text-[14px] font-semibold text-foreground">{label}</p>
                        <p className="text-[12px] text-muted-foreground mt-1">{description}</p>
                      </div>
                      <input type="checkbox" defaultChecked={def} className="w-5 h-5 mt-0.5 accent-primary rounded cursor-pointer" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeSection === 'certificates' && <CertificatesSection />}

            {activeSection === 'compliance' && <NDISComplianceSection />}

            {activeSection === 'privacy' && (
              <div className="card-cl p-6 space-y-4">
                <h2 className="text-[13px] font-bold text-foreground">Privacy & Data</h2>
                <div className="callout p-5 rounded-2xl">
                  <p className="text-[12px] text-muted-foreground leading-relaxed">
                    VocaLink Care handles sensitive personal information in compliance with the <strong className="text-foreground">Australian Privacy Act 1988</strong> and the <strong className="text-foreground">NDIS Privacy Guidance</strong>. Request a copy of all data held about you, request corrections, or request deletion via{' '}
                    <a href="mailto:privacy@cavenlink.com.au" className="text-primary underline">privacy@cavenlink.com.au</a>.
                  </p>
                </div>
                <div className="space-y-2.5">
                  {[
                    'Download your personal data',
                    'View all audit log entries for your account',
                    'Request data deletion',
                    'View Privacy Policy',
                  ].map(action => (
                    <div key={action} className="flex items-center justify-between p-4 bg-card-elevated border border-border rounded-xl">
                      <p className="text-[13px] text-foreground">{action}</p>
                      <Button variant="ghost" size="md" className="text-primary text-[12px] h-9">Request</Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeSection === 'account' && (
              <div className="card-cl p-6 space-y-4">
                <h2 className="text-[13px] font-bold text-foreground">Account</h2>
                <div className="p-5 bg-card-elevated border border-border rounded-2xl">
                  <p className="text-[14px] font-semibold text-foreground font-mono">{user?.email}</p>
                  <p className="text-[12px] text-muted-foreground mt-1.5 capitalize">
                    {profile?.role?.replace('_', ' ')} · {profile?.organisation || 'No organisation'}
                  </p>
                  <Badge variant="outline" className="mt-3 text-[10px] font-semibold bg-success/10 text-success border-success/30 uppercase tracking-wider">
                    Active
                  </Badge>
                </div>
                <Button variant="outline" onClick={signOut} className="gap-2 w-full border-destructive/30 text-destructive hover:bg-destructive/10" size="lg">
                  <LogOut className="w-4 h-4" /> Sign Out
                </Button>
                <p className="text-[12px] text-muted-foreground">
                  Signing out ends your current session. All participant data and audit logs remain securely stored.
                </p>
              </div>
            )}

            {activeSection === 'signout' && (
              <div className="card-cl p-6 space-y-4">
                <h2 className="text-[13px] font-bold text-foreground">Sign Out</h2>
                <p className="text-[13px] text-muted-foreground leading-relaxed">
                  Signing out will end your current session and return you to the welcome screen. All participant data and audit logs remain securely stored.
                </p>
                <Button variant="destructive" onClick={signOut} className="gap-2 w-full" size="lg">
                  <LogOut className="w-4 h-4" /> Sign Out Now
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}