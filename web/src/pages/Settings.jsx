import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import supabase from '@/lib/supabaseClient';
import TopBar from '@/components/layout/TopBar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Settings, User, Bell, Shield, Moon, Sun, Save, LogOut } from 'lucide-react';

export default function SettingsPage() {
  const { user, profile, signOut, refreshProfile } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [form, setForm] = useState({ full_name: profile?.full_name || '', role: profile?.role || 'support_worker', organisation: profile?.organisation || '', phone: profile?.phone || '' });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const saveProfile = async () => {
    setSaving(true);
    await supabase.from('profiles').update(form).eq('id', user.id);
    await refreshProfile?.();
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const ROLES = [
    { value: 'support_worker', label: 'Support Worker' },
    { value: 'speech_therapist', label: 'Speech Therapist' },
    { value: 'occupational_therapist', label: 'Occupational Therapist' },
    { value: 'ndis_coordinator', label: 'NDIS Support Coordinator' },
    { value: 'parent_guardian', label: 'Parent / Guardian' },
    { value: 'admin', label: 'Organisation Admin' },
  ];

  return (
    <div className="flex-1 overflow-auto">
      <TopBar title="Settings" subtitle="Account, organisation, and portal preferences" />
      <div className="p-6 max-w-3xl mx-auto space-y-5 animate-fade-in">

        {/* Profile */}
        <Card className="border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <User className="w-4 h-4 text-primary" /> Your Profile
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-14 h-14 rounded-full ndis-gradient flex items-center justify-center text-white text-xl font-bold">
                {form.full_name?.charAt(0) || user?.email?.charAt(0) || 'C'}
              </div>
              <div>
                <p className="font-semibold text-foreground">{form.full_name || 'Set your name'}</p>
                <p className="text-xs text-muted-foreground">{user?.email}</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium block mb-1">Full Name</label>
                <Input value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} className="h-9 text-sm" />
              </div>
              <div>
                <label className="text-xs font-medium block mb-1">Role</label>
                <select value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))} className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm">
                  {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium block mb-1">Organisation</label>
                <Input value={form.organisation} onChange={e => setForm(f => ({ ...f, organisation: e.target.value }))} placeholder="Your organisation name" className="h-9 text-sm" />
              </div>
              <div>
                <label className="text-xs font-medium block mb-1">Phone</label>
                <Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="04XX XXX XXX" className="h-9 text-sm" />
              </div>
            </div>
            <Button className="h-9 gap-1.5" onClick={saveProfile} disabled={saving}>
              <Save className="w-4 h-4" /> {saving ? 'Saving...' : saved ? 'Saved!' : 'Save Profile'}
            </Button>
          </CardContent>
        </Card>

        {/* Appearance */}
        <Card className="border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              {theme === 'dark' ? <Moon className="w-4 h-4 text-primary" /> : <Sun className="w-4 h-4 text-primary" />}
              Appearance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between py-2">
              <div>
                <p className="text-sm font-medium text-foreground">Dark Mode</p>
                <p className="text-xs text-muted-foreground">Easier on the eyes in low-light environments</p>
              </div>
              <button
                onClick={toggleTheme}
                className={`w-11 h-6 rounded-full transition-colors ${theme === 'dark' ? 'bg-primary' : 'bg-muted-foreground/30'} relative`}
              >
                <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${theme === 'dark' ? 'translate-x-5' : ''}`} />
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card className="border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Bell className="w-4 h-4 text-primary" /> Notifications
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { label: 'Emergency alerts', desc: 'Browser push notification when a participant taps emergency phrase', default: true },
              { label: 'New incident reports', desc: 'Notify when a new incident is filed', default: true },
              { label: 'Routine reminders', desc: 'Notify when participant routines are scheduled', default: false },
              { label: 'NDIS plan review due', desc: 'Remind 30 days before participant plan review', default: true },
            ].map(({ label, desc, default: def }) => (
              <div key={label} className="flex items-center justify-between py-2 border-b border-border/20 last:border-0">
                <div>
                  <p className="text-sm font-medium text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground">{desc}</p>
                </div>
                <label className="cursor-pointer">
                  <input type="checkbox" defaultChecked={def} className="accent-primary" />
                </label>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Privacy */}
        <Card className="border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Shield className="w-4 h-4 text-primary" /> Privacy & Data
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-foreground/80 leading-relaxed">
            <p>Your data is stored in Supabase (Sydney, Australia — ap-southeast-2). All data is encrypted at rest and in transit.</p>
            <p>We never share your data with third parties without explicit consent. You can request full data export or deletion by contacting your administrator.</p>
            <p className="text-xs text-muted-foreground">Compliant with Australian Privacy Act 1988 and NDIS Privacy Guidance.</p>
          </CardContent>
        </Card>

        {/* Sign Out */}
        <Button variant="outline" className="w-full h-9 text-destructive border-destructive/30 hover:bg-destructive/5 gap-1.5" onClick={signOut}>
          <LogOut className="w-4 h-4" /> Sign Out
        </Button>
      </div>
    </div>
  );
}