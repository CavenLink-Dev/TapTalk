/**
 * TapTalk Web — App Entry
 *
 * VocaLink care dashboard running as the web target of the TapTalk
 * unified platform. Native mobile uses Expo Router (app/ directory).
 * Web uses this React Router + Vite app bundled separately via web/package.json.
 *
 * Auth: same Supabase project as native — sessions are shared via JWT.
 * Brand: TapTalk (renamed from VocaLink).
 */
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "sonner";
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClientInstance } from '@/lib/query-client';
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { VocaAuthProvider, useVocaAuth } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import useInactivityTimeout from '@/hooks/useInactivityTimeout';

// Pages
import Landing from "@/pages/Landing";
import VocaLogin from "@/pages/VocaLogin";
import VocaDashboard from "@/pages/VocaDashboard";
import VocaParticipants from "@/pages/VocaParticipants";
import VocaShifts from "@/pages/VocaShifts";
import VocaRoutineBuilder from "@/pages/VocaRoutineBuilder";
import VocaCommunications from "@/pages/VocaCommunications";
import VocaReports from "@/pages/VocaReports";
import VocaEmergency from "@/pages/VocaEmergency";
import VocaGoals from "@/pages/VocaGoals";
import VocaIncidents from "@/pages/VocaIncidents";
import VocaConsent from "@/pages/VocaConsent";
import VocaAuditLog from "@/pages/VocaAuditLog";
import VocaSupportPlans from "@/pages/VocaSupportPlans";
import VocaSettings from "@/pages/VocaSettings";
import VocaParticipantDetail from "@/pages/VocaParticipantDetail";
import VocaShiftNotes from "@/pages/VocaShiftNotes";
import VocaShiftDetail from "@/pages/VocaShiftDetail";
import VocaDocumentations from "@/pages/VocaDocumentations";
import VocaParticipantDocs from "@/pages/VocaParticipantDocs";
import VocaBusinessDashboard from "@/pages/VocaBusinessDashboard.jsx";
import VocaBusinessClients from "@/pages/VocaBusinessClients.jsx";
import VocaBusinessWorkers from "@/pages/VocaBusinessWorkers.jsx";
import VocaBusinessCompliance from "@/pages/VocaBusinessCompliance.jsx";
import VocaBusinessRoster from "@/pages/VocaBusinessRoster.jsx";
import VocaBusinessSettings from "@/pages/VocaBusinessSettings.jsx";
import VocaBusinessDocumentations from "@/pages/VocaBusinessDocumentations.jsx";
import VocaBusinessClientDetail from "@/pages/VocaBusinessClientDetail.jsx";
import VocaBusinessWorkerDetail from "@/pages/VocaBusinessWorkerDetail.jsx";
import VocaBusinessProfiles from "@/pages/VocaBusinessProfiles.jsx";
import VocaLinkAAP from "@/pages/VocaLinkAAP.jsx";
import PractitionerDashboard from "@/pages/PractitionerDashboard.jsx";
import TherapistSubmissions from "@/pages/TherapistSubmissions.jsx";

function ProtectedRoute({ children }) {
  const { user, loading } = useVocaAuth();

  if (loading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground font-medium">Loading TapTalk…</p>
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/auth" replace />;
  return children;
}

function AppRoutes() {
  const { user, profile } = useVocaAuth();
  useInactivityTimeout(30 * 60 * 1000); // 30 min inactivity timeout

  // Role-based home routing — aligned with native app roles
  const role = profile?.role || profile?.user_role || profile?.user_type;
  const homeForUser =
    role === 'owner'                              ? '/business' :
    role === 'practitioner'                       ? '/practitioner/dashboard' :
    role === 'participant' || role === 'guardian' ? '/aap' :
                                                    '/dashboard'; // support_worker default

  return (
    <Routes>
      {/* Root */}
      <Route path="/" element={user ? <Navigate to={homeForUser} replace /> : <Navigate to="/landing" replace />} />
      <Route path="/landing" element={<Landing />} />
      <Route path="/login"   element={user ? <Navigate to={homeForUser} replace /> : <VocaLogin />} />
      <Route path="/auth"    element={user ? <Navigate to={homeForUser} replace /> : <VocaLogin />} />

      {/* Worker / support-worker dashboard */}
      <Route path="/dashboard" element={<ProtectedRoute><VocaDashboard /></ProtectedRoute>} />
      <Route path="/shifts"    element={<ProtectedRoute><VocaShifts /></ProtectedRoute>} />
      <Route path="/shifts/:id"           element={<ProtectedRoute><VocaShiftDetail /></ProtectedRoute>} />
      <Route path="/shift-notes/:id"      element={<ProtectedRoute><VocaShiftNotes /></ProtectedRoute>} />
      <Route path="/participants"         element={<ProtectedRoute><VocaParticipants /></ProtectedRoute>} />
      <Route path="/participants/:id"     element={<ProtectedRoute><VocaParticipantDetail /></ProtectedRoute>} />
      <Route path="/routines"             element={<ProtectedRoute><VocaRoutineBuilder /></ProtectedRoute>} />
      <Route path="/communications"       element={<ProtectedRoute><VocaCommunications /></ProtectedRoute>} />
      <Route path="/reports"              element={<ProtectedRoute><VocaReports /></ProtectedRoute>} />
      <Route path="/emergency"            element={<ProtectedRoute><VocaEmergency /></ProtectedRoute>} />
      <Route path="/goals"                element={<ProtectedRoute><VocaGoals /></ProtectedRoute>} />
      <Route path="/incidents"            element={<ProtectedRoute><VocaIncidents /></ProtectedRoute>} />
      <Route path="/consent"              element={<ProtectedRoute><VocaConsent /></ProtectedRoute>} />
      <Route path="/audit"                element={<ProtectedRoute><VocaAuditLog /></ProtectedRoute>} />
      <Route path="/support-plans"        element={<ProtectedRoute><VocaSupportPlans /></ProtectedRoute>} />
      <Route path="/settings"             element={<ProtectedRoute><VocaSettings /></ProtectedRoute>} />
      <Route path="/documentations"       element={<ProtectedRoute><VocaDocumentations /></ProtectedRoute>} />
      <Route path="/documentations/:id"   element={<ProtectedRoute><VocaParticipantDocs /></ProtectedRoute>} />
      {/* Legacy alias */}
      <Route path="/boards"  element={<ProtectedRoute><VocaShifts /></ProtectedRoute>} />

      {/* Participant / Guardian AAP mirror */}
      <Route path="/aap" element={<ProtectedRoute><VocaLinkAAP /></ProtectedRoute>} />

      {/* Business owner */}
      <Route path="/business"                       element={<ProtectedRoute><VocaBusinessDashboard /></ProtectedRoute>} />
      <Route path="/business/clients"               element={<ProtectedRoute><VocaBusinessClients /></ProtectedRoute>} />
      <Route path="/business/clients/:id"           element={<ProtectedRoute><VocaBusinessClientDetail /></ProtectedRoute>} />
      <Route path="/business/workers"               element={<ProtectedRoute><VocaBusinessWorkers /></ProtectedRoute>} />
      <Route path="/business/workers/:id"           element={<ProtectedRoute><VocaBusinessWorkerDetail /></ProtectedRoute>} />
      <Route path="/business/compliance"            element={<ProtectedRoute><VocaBusinessCompliance /></ProtectedRoute>} />
      <Route path="/business/roster"                element={<ProtectedRoute><VocaBusinessRoster /></ProtectedRoute>} />
      <Route path="/business/settings"              element={<ProtectedRoute><VocaBusinessSettings /></ProtectedRoute>} />
      <Route path="/business/documentations"        element={<ProtectedRoute><VocaBusinessDocumentations /></ProtectedRoute>} />
      <Route path="/business/profiles"              element={<ProtectedRoute><VocaBusinessProfiles /></ProtectedRoute>} />
      <Route path="/business/therapist-submissions" element={<ProtectedRoute><TherapistSubmissions /></ProtectedRoute>} />

      {/* Practitioner */}
      <Route path="/practitioner/dashboard"  element={<ProtectedRoute><PractitionerDashboard /></ProtectedRoute>} />
      <Route path="/therapist-submissions"   element={<ProtectedRoute><TherapistSubmissions /></ProtectedRoute>} />

      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <VocaAuthProvider>
        <QueryClientProvider client={queryClientInstance}>
          <Router>
            <AppRoutes />
          </Router>
          <Toaster />
          <Sonner position="top-right" richColors />
        </QueryClientProvider>
      </VocaAuthProvider>
    </ThemeProvider>
  );
}
