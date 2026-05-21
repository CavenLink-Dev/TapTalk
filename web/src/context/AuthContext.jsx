import { createContext, useContext, useEffect, useState } from 'react';
import supabase from '@/lib/supabaseClient';

const AuthContext = createContext(null);

const GUEST_USER = {
  id: 'guest-demo',
  email: 'guest@vocalink.demo',
  isGuest: true,
};

const GUEST_PROFILES = {
  support_worker: {
    id: 'guest-demo',
    full_name: 'Demo Worker',
    role: 'support_worker',
    user_role: 'support_worker',
    organisation: 'VocaLink Demo',
    user_type: 'worker',
    isGuest: true,
  },
  participant: {
    id: 'guest-demo',
    full_name: 'Demo Participant',
    role: 'participant',
    user_role: 'participant',
    user_type: 'participant',
    ndis_number: '430123456',
    isGuest: true,
  },
  guardian: {
    id: 'guest-demo',
    full_name: 'Demo Guardian',
    role: 'guardian',
    user_role: 'guardian',
    user_type: 'caregiver',
    dependent_name: 'Alex Doe',
    isGuest: true,
  },
  owner: {
    id: 'guest-demo',
    full_name: 'Demo Owner',
    role: 'owner',
    user_role: 'owner',
    user_type: 'worker',
    business_name: 'CavenLink Care Demo',
    legal_entity_name: 'CavenLink Care Pty Ltd',
    abn: '51824753556',
    ndis_registered: true,
    business_id: 'VLC-DEMO-9X4K',
    isGuest: true,
  },
  practitioner: {
    id: 'guest-demo',
    full_name: 'Demo Practitioner',
    role: 'practitioner',
    user_role: 'practitioner',
    user_type: 'worker',
    practitioner_type: 'behaviour_practitioner',
    ndis_number: '430999123',
    isGuest: true,
  },
};

export function VocaAuthProvider({ children }) {
  const [user, setUser]       = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Auto-guest in Base44 preview sandbox
    const isPreview = window.location.hostname.includes('base44.app')
      || new URLSearchParams(window.location.search).has('access_token');
    const explicitlySignedOut = sessionStorage.getItem('vocalink_signed_out') === '1';

    if (!explicitlySignedOut && (isPreview || sessionStorage.getItem('vocalink_guest'))) {
      sessionStorage.setItem('vocalink_guest', '1');
      const storedRole = sessionStorage.getItem('vocalink_guest_role') || 'support_worker';
      setUser(GUEST_USER);
      setProfile(GUEST_PROFILES[storedRole] || GUEST_PROFILES.support_worker);
      setLoading(false);
      return;
    }

    if (explicitlySignedOut) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) fetchProfile(session.user.id);
      else setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) fetchProfile(session.user.id);
      else {
        if (!sessionStorage.getItem('vocalink_guest')) {
          setProfile(null);
          setLoading(false);
        }
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  async function fetchProfile(userId) {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (data) {
      // Normalise role: prefer profiles.role, fall back to user_role, then user_type mapping
      const normalisedProfile = {
        ...data,
        role: data.role || data.user_role || mapUserTypeToRole(data.user_type),
      };
      setProfile(normalisedProfile);
    }
    setLoading(false);
  }

  /** Map legacy user_type values to canonical role strings. */
  function mapUserTypeToRole(userType) {
    const map = {
      participant: 'participant',
      caregiver:   'guardian',
      worker:      'support_worker',
    };
    return map[userType] || 'support_worker';
  }

  async function signIn(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    return { data, error };
  }

  /**
   * Sign up a new user.
   * Writes role fields to auth metadata so handle_new_user trigger (migration 011)
   * can persist them directly to the profiles table.
   */
  async function signUp(email, password, fullName, role = 'support_worker', extra = {}) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          role,
          user_role: role,
          user_type: roleToUserType(role),
          ...extra,
        },
      },
    });
    return { data, error };
  }

  function roleToUserType(role) {
    const map = {
      participant:    'participant',
      guardian:       'caregiver',
      support_worker: 'worker',
      owner:          'worker',
      practitioner:   'worker',
    };
    return map[role] || 'worker';
  }

  function signInAsGuest(role = 'support_worker') {
    sessionStorage.removeItem('vocalink_signed_out');
    sessionStorage.setItem('vocalink_guest', '1');
    sessionStorage.setItem('vocalink_guest_role', role);
    setUser(GUEST_USER);
    setProfile(GUEST_PROFILES[role] || GUEST_PROFILES.support_worker);
    setLoading(false);
  }

  async function signOut() {
    sessionStorage.removeItem('vocalink_guest');
    sessionStorage.setItem('vocalink_signed_out', '1');
    setUser(null);
    setProfile(null);
    await supabase.auth.signOut();
  }

  async function updateProfile(updates) {
    if (!user || user.isGuest) return;
    const { data, error } = await supabase
      .from('profiles')
      .upsert({ id: user.id, ...updates, updated_at: new Date().toISOString() })
      .select()
      .single();
    if (!error && data) {
      setProfile(prev => ({
        ...prev,
        ...data,
        role: data.role || data.user_role || prev?.role,
      }));
    }
    return { data, error };
  }

  return (
    <AuthContext.Provider value={{
      user, profile, loading,
      signIn, signUp, signInAsGuest, signOut, updateProfile,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useVocaAuth() {
  return useContext(AuthContext);
}
