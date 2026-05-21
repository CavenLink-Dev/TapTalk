// Supabase schema types for the CavenLink unified platform.
// Keep this file aligned with supabase/schema.sql + migrations/011_unified_platform.sql.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type Table<Row, Insert = Partial<Row>, Update = Partial<Row>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<
        {
          id: string;
          full_name: string | null;
          display_name: string | null;
          ndis_number: string | null;
          date_of_birth: string | null;
          // Canonical role (migration 011)
          role: "participant" | "guardian" | "support_worker" | "owner" | "practitioner" | null;
          user_role: string | null;
          // Legacy user_type (mobile original)
          user_type: "participant" | "caregiver" | "worker" | string;
          preferred_input: "symbols" | "keyboard" | "switch" | string;
          font_size: string;
          theme: string;
          preferred_voice: string | null;
          speech_rate: number;
          speech_pitch: number;
          onboarding_complete: boolean;
          consent_given: boolean;
          preferred_symbols: string | null;
          // Business owner fields
          business_id: string | null;
          business_name: string | null;
          legal_entity_name: string | null;
          abn: string | null;
          acn: string | null;
          business_entity_type: string | null;
          ndis_provider_number: string | null;
          ndis_registered: boolean;
          business_address: string | null;
          business_phone: string | null;
          // Worker fields
          organisation: string | null;
          support_worker_business_id: string | null;
          worker_screening_number: string | null;
          // Guardian fields
          guardian_relationship: string | null;
          dependent_name: string | null;
          dependent_ndis_number: string | null;
          linked_participant_id: string | null;
          guardian_authority_confirmed: boolean;
          guardian_dob: string | null;
          // Practitioner fields
          practitioner_type: string | null;
          // Participant extras
          disability_type: string | null;
          primary_contact_name: string | null;
          primary_contact_phone: string | null;
          primary_contact_relationship: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          id: string;
          full_name?: string | null;
          display_name?: string | null;
          ndis_number?: string | null;
          date_of_birth?: string | null;
          user_type?: string;
          preferred_input?: string;
          font_size?: string | number;
          theme?: string;
          preferred_voice?: string | null;
          speech_rate?: number;
          speech_pitch?: number;
          onboarding_complete?: boolean;
          consent_given?: boolean;
          preferred_symbols?: string | null;
        }
      >;
      boards: Table<
        {
          id: string;
          user_id: string;
          name: string;
          description: string | null;
          is_default: boolean;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          user_id: string;
          name: string;
          description?: string | null;
          is_default?: boolean;
        }
      >;
      cells: Table<{
        id: string;
        board_id: string;
        user_id: string;
        label: string;
        symbol_url: string | null;
        emoji: string | null;
        color: string | null;
        category: string | null;
        position: number;
        is_hidden: boolean;
        sub_board_id: string | null;
        created_at: string;
        updated_at: string;
      }>;
      phrases: Table<
        {
          id: string;
          user_id: string;
          text: string;
          category: string | null;
          is_favourite: boolean;
          use_count: number;
          created_at: string;
        },
        {
          id?: string;
          user_id: string;
          text: string;
          category?: string | null;
          is_favourite?: boolean;
          use_count?: number;
        }
      >;
      routines: Table<{
        id: string;
        user_id: string;
        name: string;
        description: string | null;
        icon: string | null;
        color: string | null;
        time_of_day: string | null;
        reminder_enabled: boolean;
        reminder_hour: number | null;
        reminder_minute: number | null;
        reminder_weekdays: number[] | null;
        reminder_notification_id: string | null;
        plan_kind: string | null;
        deadline_date: string | null;
        created_at: string;
        updated_at: string;
      }>;
      routine_steps: Table<{
        id: string;
        routine_id: string;
        user_id: string;
        instruction: string;
        title: string | null;
        symbol_url: string | null;
        image_url: string | null;
        emoji: string | null;
        position: number;
        is_done: boolean;
        duration_minutes: number | null;
        created_at: string;
      }>;
      emotion_logs: Table<{
        id: string;
        user_id: string;
        emotion: string;
        intensity: number;
        note: string | null;
        logged_at: string;
      }>;
      venues: Table<{
        id: string;
        user_id: string | null;
        name: string;
        address: string | null;
        suburb: string | null;
        phone: string | null;
        latitude: number | null;
        longitude: number | null;
        wheelchair_accessible: boolean;
        hearing_loop: boolean;
        sensory_friendly: boolean;
        accessible_parking: boolean;
        is_seed: boolean;
        created_at: string;
      }>;
      symbol_library: Table<
        {
          id: string;
          user_id: string | null;
          label: string;
          symbol_url: string | null;
          emoji: string | null;
          category: string | null;
          is_public: boolean;
          created_at: string;
        },
        never,
        never
      >;
      symbols: Table<
        {
          id: string;
          slug: string;
          name: string;
          category: string;
          search_terms: string[];
          svg_path: string | null;
          webp_path: string;
          png_path: string | null;
          source: string;
          source_url: string;
          license: string;
          attribution: string;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        },
        {
          id: string;
          slug: string;
          name: string;
          category: string;
          search_terms?: string[];
          svg_path?: string | null;
          webp_path: string;
          png_path?: string | null;
          source?: string;
          source_url?: string;
          license?: string;
          attribution?: string;
          is_active?: boolean;
        }
      >;
      communication_logs: Table<
        {
          id: string;
          user_id: string;
          utterance: string;
          input_type: "symbol" | "symbols" | "keyboard" | "phrase" | string;
          timestamp: string;
        },
        {
          id?: string;
          user_id: string;
          utterance: string;
          input_type: string;
        },
        never
      >;
      ndis_goals: Table<{
        id: string;
        user_id: string;
        title: string;
        description: string | null;
        category: string | null;
        target_date: string | null;
        progress: number;
        status: string;
        created_at: string;
        updated_at: string;
      }>;
      progress_notes: Table<{
        id: string;
        goal_id: string;
        user_id: string;
        note: string;
        created_at: string;
      }>;
      incidents: Table<{
        id: string;
        user_id: string;
        incident_type: string | null;
        description: string;
        severity: "low" | "medium" | "high" | "critical" | string;
        reported_to: string | null;
        location: string | null;
        witnesses: string | null;
        status: string;
        reported_to_ndis: boolean;
        incident_at: string;
        occurred_at: string;
        created_at: string;
        resolved_at: string | null;
      }>;
      medications: Table<{
        id: string;
        user_id: string;
        name: string;
        dosage: string | null;
        frequency: string | null;
        time_of_day: string | null;
        is_prn: boolean;
        notes: string | null;
        is_active: boolean;
        created_at: string;
      }>;
      medication_logs: Table<{
        id: string;
        medication_id: string;
        user_id: string;
        taken_at: string;
        taken: boolean;
        skipped: boolean;
        notes: string | null;
      }>;
      emergency_contacts: Table<{
        id: string;
        user_id: string;
        name: string;
        relationship: string | null;
        phone: string;
        is_primary: boolean;
        created_at: string;
      }>;
      support_workers: Table<{
        id: string;
        user_id: string;
        name: string;
        agency: string | null;
        role: string | null;
        phone: string | null;
        email: string | null;
        access_level: "view" | "edit" | string;
        created_at: string;
      }>;
      consent_records: Table<{
        id: string;
        user_id: string;
        consent_type: string;
        granted: boolean;
        version: string | null;
        ip_hash: string | null;
        created_at: string;
        updated_at: string;
      }>;
      clinician_shares: Table<
        {
          id: string;
          owner_id: string;
          clinician_id: string | null;
          invitee_email: string | null;
          invite_token: string | null;
          permissions: string[];
          status: "pending" | "active" | "revoked" | "expired" | string;
          expires_at: string | null;
          created_at: string;
          accepted_at: string | null;
          revoked_at: string | null;
        },
        {
          id?: string;
          owner_id: string;
          clinician_id?: string | null;
          invitee_email?: string | null;
          invite_token?: string | null;
          permissions?: string[];
          status?: string;
          expires_at?: string | null;
        }
      >;
      account_deletion_requests: Table<
        {
          id: string;
          user_id: string;
          reason: string | null;
          status: "pending" | "cancelled" | "completed" | string;
          scheduled_for: string;
          created_at: string;
          cancelled_at: string | null;
          completed_at: string | null;
        },
        {
          id?: string;
          user_id: string;
          reason?: string | null;
          status?: string;
          scheduled_for: string;
        }
      >;
      push_tokens: Table<
        {
          id: string;
          user_id: string;
          token: string;
          platform: string;
          created_at: string;
          last_seen_at: string;
        },
        {
          id?: string;
          user_id: string;
          token: string;
          platform: string;
        }
      >;
      biometric_settings: Table<
        {
          user_id: string;
          caregiver_unlock_enabled: boolean;
          last_unlock_at: string | null;
          last_unlock_platform: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          user_id: string;
          caregiver_unlock_enabled?: boolean;
          last_unlock_at?: string | null;
          last_unlock_platform?: string | null;
          updated_at?: string;
        }
      >;
      ndis_plans: Table<{
        id: string;
        user_id: string;
        plan_number: string | null;
        start_date: string;
        end_date: string;
        total_funding: number | null;
        management_type:
          | "self"
          | "plan_managed"
          | "agency_managed"
          | "mixed"
          | string
          | null;
        status: "active" | "expired" | "review_pending" | string;
        notes: string | null;
        created_at: string;
        updated_at: string;
      }>;
      ndis_budgets: Table<{
        id: string;
        plan_id: string;
        user_id: string;
        category: "core" | "capacity_building" | "capital" | string;
        subcategory: string | null;
        allocated: number;
        spent: number;
        notes: string | null;
        created_at: string;
        updated_at: string;
      }>;
      service_agreements: Table<{
        id: string;
        user_id: string;
        plan_id: string | null;
        provider_name: string;
        provider_abn: string | null;
        service_type: string | null;
        start_date: string;
        end_date: string | null;
        agreed_rate: number | null;
        rate_unit: "hour" | "session" | "item" | "day" | string | null;
        total_committed: number | null;
        cancellation_terms: string | null;
        document_url: string | null;
        status: "active" | "expired" | "terminated" | string;
        notes: string | null;
        created_at: string;
        updated_at: string;
      }>;
      behaviour_support_plans: Table<{
        id: string;
        user_id: string;
        practitioner_name: string | null;
        practitioner_registration: string | null;
        start_date: string | null;
        review_date: string | null;
        triggers: string | null;
        strategies: string | null;
        restrictive_practices: string | null;
        status: "active" | "under_review" | "archived" | string;
        document_url: string | null;
        created_at: string;
        updated_at: string;
      }>;
      appointments: Table<{
        id: string;
        user_id: string;
        provider_name: string | null;
        service_type: string | null;
        scheduled_at: string;
        duration_minutes: number;
        location: string | null;
        notes: string | null;
        reminder_minutes: number;
        status: "scheduled" | "completed" | "cancelled" | "no_show" | string;
        created_at: string;
        updated_at: string;
      }>;
      complaints: Table<{
        id: string;
        user_id: string;
        about_provider: string | null;
        category:
          | "service_quality"
          | "staff_conduct"
          | "safety"
          | "billing"
          | "other"
          | string
          | null;
        description: string;
        submitted_to:
          | "ndis_commission"
          | "provider"
          | "advocate"
          | "sacat"
          | string
          | null;
        reference_number: string | null;
        status: "open" | "in_progress" | "resolved" | "withdrawn" | string;
        outcome: string | null;
        occurred_at: string | null;
        submitted_at: string;
        resolved_at: string | null;
        created_at: string;
      }>;
      support_notes: Table<
        {
          id: string;
          user_id: string;
          note_date: string;
          shift_start: string | null;
          shift_end: string | null;
          activities: string;
          mood: string | null;
          incidents: string | null;
          medications_administered: string | null;
          notes: string | null;
          created_at: string;
        },
        {
          id?: string;
          user_id: string;
          note_date?: string;
          shift_start?: string | null;
          shift_end?: string | null;
          activities: string;
          mood?: string | null;
          incidents?: string | null;
          medications_administered?: string | null;
          notes?: string | null;
        }
      >;
      // ── Migration 011: Unified Platform ──────────────────────────────────
      audit_logs: Table<
        {
          id: string;
          action: string;
          entity: string | null;
          entity_id: string | null;
          participant_id: string | null;
          carer_id: string | null;
          carer_email: string | null;
          details: Json | null;
          business_id: string | null;
          created_at: string;
        },
        {
          id?: string;
          action: string;
          entity?: string | null;
          entity_id?: string | null;
          participant_id?: string | null;
          carer_id?: string | null;
          carer_email?: string | null;
          details?: Json | null;
          business_id?: string | null;
        }
      >;
      shifts: Table<
        {
          id: string;
          business_id: string | null;
          participant_id: string | null;
          participant_name: string | null;
          carer_id: string | null;
          carer_name: string | null;
          start_time: string;
          end_time: string;
          clock_in_time: string | null;
          clock_out_time: string | null;
          location: string | null;
          service_type: "personal_care" | "community_access" | "domestic" | "transport" | "respite" | "therapy" | "other" | string;
          status: "scheduled" | "in_progress" | "completed" | "cancelled" | string;
          notes: string | null;
          color: string | null;
          care_plan: string | null;
          behaviour_support: string | null;
          ndis_safety: string | null;
          description: string | null;
          allergies: string | null;
          signature_data: string | null;
          shift_notes: string | null;
          km_start: number | null;
          km_end: number | null;
          km_total: number | null;
          km_route: string | null;
          recurrence_id: string | null;
          recurrence_rule: Json | null;
          is_recurring_master: boolean;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          business_id?: string | null;
          participant_id?: string | null;
          participant_name?: string | null;
          carer_id?: string | null;
          carer_name?: string | null;
          start_time: string;
          end_time: string;
          service_type?: string;
          status?: string;
          notes?: string | null;
        }
      >;
      workers: Table<
        {
          id: string;
          business_id: string;
          profile_id: string | null;
          full_name: string;
          email: string | null;
          phone: string | null;
          role_title: string | null;
          employment_type: "full_time" | "part_time" | "casual" | "contractor" | string;
          hourly_rate: number | null;
          start_date: string | null;
          ndis_worker_screening_number: string | null;
          ndis_worker_screening_expiry: string | null;
          first_aid_expiry: string | null;
          cpr_expiry: string | null;
          police_check_expiry: string | null;
          wwcc_number: string | null;
          wwcc_expiry: string | null;
          drivers_licence: string | null;
          vehicle_registration: string | null;
          qualifications: string[] | null;
          specialisations: string[] | null;
          availability: string | null;
          availability_weekly: Json | null;
          leave_periods: Json | null;
          assigned_clients: string[] | null;
          status: "invited" | "active" | "on_leave" | "terminated" | "pending_onboarding" | string;
          invite_token: string | null;
          invite_sent_at: string | null;
          emergency_contact_name: string | null;
          emergency_contact_phone: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          business_id: string;
          full_name: string;
          email?: string | null;
          phone?: string | null;
          status?: string;
        }
      >;
      business_clients: Table<
        {
          id: string;
          business_id: string;
          participant_profile_id: string | null;
          full_name: string;
          preferred_name: string | null;
          ndis_number: string;
          date_of_birth: string | null;
          gender: string | null;
          address: string | null;
          phone: string | null;
          email: string | null;
          primary_contact_name: string | null;
          primary_contact_relationship: string | null;
          primary_contact_phone: string | null;
          plan_start_date: string | null;
          plan_end_date: string | null;
          plan_management_type: "self_managed" | "plan_managed" | "agency_managed" | string;
          plan_manager_name: string | null;
          plan_manager_email: string | null;
          total_funding: number | null;
          funding_used: number;
          support_categories: string[] | null;
          primary_disability: string | null;
          communication_needs: string | null;
          allergies: string | null;
          medications: string | null;
          behaviour_support_plan: boolean;
          restrictive_practices: boolean;
          notes: string | null;
          status: "active" | "on_hold" | "discharged" | string;
          assigned_workers: string[] | null;
          documents: Json | null;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          business_id: string;
          full_name: string;
          ndis_number: string;
          status?: string;
        }
      >;
      participant_references: Table<
        {
          id: string;
          code: string;
          participant_id: string | null;
          participant_ndis: string | null;
          participant_name: string | null;
          issued_by_role: "participant" | "guardian" | string;
          issued_by_email: string | null;
          business_id: string | null;
          support_worker_id: string | null;
          expires_at: string | null;
          revoked: boolean;
          claimed_by_practitioner_id: string | null;
          claimed_at: string | null;
          notes: string | null;
          created_at: string;
        },
        {
          id?: string;
          code: string;
          participant_id?: string | null;
          participant_ndis?: string | null;
          issued_by_role: string;
        }
      >;
      practitioner_submissions: Table<
        {
          id: string;
          business_id: string | null;
          participant_id: string | null;
          participant_ndis: string | null;
          participant_name: string | null;
          practitioner_id: string | null;
          practitioner_name: string | null;
          practitioner_type: string | null;
          reference_number: string;
          submission_type: "progress_note" | "goal" | "plan" | "task" | "document" | "incident" | string;
          title: string | null;
          content: string | null;
          file_url: string | null;
          file_name: string | null;
          status: "new" | "acknowledged" | "in_progress" | "complete" | "archived" | string;
          due_date: string | null;
          visible_to_roles: string[] | null;
          data: Json | null;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          reference_number: string;
          submission_type: string;
          participant_ndis?: string | null;
          practitioner_id?: string | null;
        }
      >;
      participant_worker_links: Table<
        {
          id: string;
          participant_id: string;
          worker_id: string;
          business_id: string | null;
          access_level: "view" | "edit" | string;
          granted_by: string | null;
          granted_at: string;
          revoked_at: string | null;
        },
        {
          id?: string;
          participant_id: string;
          worker_id: string;
          business_id?: string | null;
          access_level?: string;
        }
      >;
      support_plans: Table<
        {
          id: string;
          participant_id: string | null;
          business_id: string | null;
          title: string;
          review_date: string | null;
          ndis_plan_start: string | null;
          ndis_plan_end: string | null;
          plan_manager: string | null;
          key_goals: string | null;
          status: "active" | "under_review" | "archived" | string;
          notes: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          participant_id?: string | null;
          title: string;
          business_id?: string | null;
        }
      >;
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Board = Database["public"]["Tables"]["boards"]["Row"];
export type Cell = Database["public"]["Tables"]["cells"]["Row"];
export type Phrase = Database["public"]["Tables"]["phrases"]["Row"];
export type Routine = Database["public"]["Tables"]["routines"]["Row"];
export type RoutineStep = Database["public"]["Tables"]["routine_steps"]["Row"];
export type EmotionLog = Database["public"]["Tables"]["emotion_logs"]["Row"];
export type Venue = Database["public"]["Tables"]["venues"]["Row"];
export type SymbolAssetRow = Database["public"]["Tables"]["symbols"]["Row"];
export type CommunicationLog =
  Database["public"]["Tables"]["communication_logs"]["Row"];
export type NDISGoal = Database["public"]["Tables"]["ndis_goals"]["Row"];
export type ProgressNote =
  Database["public"]["Tables"]["progress_notes"]["Row"];
export type Incident = Database["public"]["Tables"]["incidents"]["Row"];
export type Medication = Database["public"]["Tables"]["medications"]["Row"];
export type MedicationLog =
  Database["public"]["Tables"]["medication_logs"]["Row"];
export type EmergencyContact =
  Database["public"]["Tables"]["emergency_contacts"]["Row"];
export type SupportWorker =
  Database["public"]["Tables"]["support_workers"]["Row"];
export type ConsentRecord =
  Database["public"]["Tables"]["consent_records"]["Row"];
export type ClinicianShare =
  Database["public"]["Tables"]["clinician_shares"]["Row"];
export type AccountDeletionRequestRow =
  Database["public"]["Tables"]["account_deletion_requests"]["Row"];
export type PushToken = Database["public"]["Tables"]["push_tokens"]["Row"];
export type BiometricSettings =
  Database["public"]["Tables"]["biometric_settings"]["Row"];
export type NDISPlan = Database["public"]["Tables"]["ndis_plans"]["Row"];
export type NDISBudget = Database["public"]["Tables"]["ndis_budgets"]["Row"];
export type ServiceAgreement =
  Database["public"]["Tables"]["service_agreements"]["Row"];
export type BehaviourSupportPlan =
  Database["public"]["Tables"]["behaviour_support_plans"]["Row"];
export type Appointment = Database["public"]["Tables"]["appointments"]["Row"];
export type Complaint = Database["public"]["Tables"]["complaints"]["Row"];
export type SupportNote = Database["public"]["Tables"]["support_notes"]["Row"];

// Migration 011 — Unified Platform types
export type AuditLog = Database["public"]["Tables"]["audit_logs"]["Row"];
export type Shift = Database["public"]["Tables"]["shifts"]["Row"];
export type Worker = Database["public"]["Tables"]["workers"]["Row"];
export type BusinessClient = Database["public"]["Tables"]["business_clients"]["Row"];
export type ParticipantReference = Database["public"]["Tables"]["participant_references"]["Row"];
export type PractitionerSubmission = Database["public"]["Tables"]["practitioner_submissions"]["Row"];
export type ParticipantWorkerLink = Database["public"]["Tables"]["participant_worker_links"]["Row"];
export type SupportPlan = Database["public"]["Tables"]["support_plans"]["Row"];
