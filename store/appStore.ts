/**
 * TapTalk — Unified App Store
 *
 * Merges CavenLink (AAC/NDIS) and TapTalk (dashboard/care) state into
 * one Zustand store. Role-based slice determines which UI surface is active.
 *
 * Roles → UI surface:
 *   participant, guardian  → AAC tabs (Talk, Type, My Words, My Plan, More)
 *   support_worker         → Worker dashboard (Shifts, Participants, Docs, …)
 *   owner                  → Business dashboard (Roster, Workers, Clients, …)
 *   practitioner           → AAC tabs + Care tab (Submissions, AAP, …)
 */

import type { ThemeKey } from "@/constants/theme";
import {
  clearDayStatuses,
  loadDayTaskStatuses,
  saveDayTaskStatus,
} from "@/lib/routine-day-state";
import {
  deleteRoutineForTemplate,
  mapRemoteToLocalTemplates,
  resetRoutineSteps,
  seedDefaultRoutinesIfEmpty,
  syncStepCompletion,
  upsertRoutineFromTemplate,
  fetchUserRoutinesWithSteps,
  type RoutineSyncTemplate,
} from "@/lib/services/routine-sync";
import {
  cancelRoutineReminder,
  scheduleRoutineReminder,
} from "@/lib/notifications";
import {
  elevenLabsSpeak,
  isElevenLabsVoice,
  toRawVoiceId,
} from "@/lib/elevenlabs";
import { ensureProfileExists } from "@/lib/profiles";
import { checkIsPremium } from "@/lib/revenuecat";
import { type CellSortMode } from "@/lib/services/cell-sorting";
import { normalizeSpeakText } from "@/lib/speakNormalize";
import { supabase } from "@/lib/supabase";
import { Board, Cell, Profile } from "@/types/database";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createAudioPlayer, type AudioPlayer } from "expo-audio";
import { File, Paths } from "expo-file-system";
import * as Speech from "expo-speech";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type Session = {
  user: { id: string; email?: string };
  access_token?: string;
} | null;

// ─── Role helpers ─────────────────────────────────────────────────────────────

export type AppRole =
  | "participant"
  | "guardian"
  | "support_worker"
  | "owner"
  | "practitioner";

export type UISurface = "aac" | "worker" | "business" | "practitioner";

export function roleToSurface(
  role: AppRole | string | null | undefined,
): UISurface {
  switch (role) {
    case "participant":
    case "guardian":
      return "aac";
    case "support_worker":
      return "worker";
    case "owner":
      return "business";
    case "practitioner":
      return "practitioner";
    default:
      return "aac";
  }
}

/** Derive canonical role from profile, checking all fields in priority order. */
export function resolveRole(profile: Profile | null): AppRole {
  if (!profile) return "participant";
  const r = (profile as any).role || (profile as any).user_role;
  if (r) return r as AppRole;
  // Legacy user_type fallback
  const map: Record<string, AppRole> = {
    participant: "participant",
    caregiver: "guardian",
    worker: "support_worker",
  };
  return map[profile.user_type] ?? "participant";
}

// ─── TTS helpers ──────────────────────────────────────────────────────────────

const AAC_SPEECH_RATE_BASELINE = 0.85;
function toHumanAacRate(rate: number): number {
  return Math.min(1.6, Math.max(0.35, rate * AAC_SPEECH_RATE_BASELINE));
}

let previewSpeechToken = 0;
function cancelQueuedPreviewSpeech(): void {
  previewSpeechToken += 1;
}

// ─── Slice interfaces ─────────────────────────────────────────────────────────

interface UserState {
  session: Session | null;
  profile: Profile | null;
  role: AppRole;
  surface: UISurface;
  isDemo: boolean;
  setSession: (s: Session | null) => void;
  setProfile: (p: Profile | null) => void;
  setDemo: (role: AppRole) => void;
  loadProfile: (userId: string) => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<void>;
}

interface BoardState {
  currentBoardId: string | null;
  defaultBoardId: string | null;
  cells: Cell[];
  boards: Board[];
  activeCategory: string;
  editMode: boolean;
  boardHistory: string[];
  cellSortMode: CellSortMode;
  setCells: (cells: Cell[]) => void;
  setBoards: (boards: Board[]) => void;
  setCurrentBoardId: (id: string) => void;
  setDefaultBoardId: (id: string | null) => void;
  setActiveCategory: (cat: string) => void;
  setEditMode: (on: boolean) => void;
  setCellSortMode: (mode: CellSortMode) => void;
  pushBoardHistory: (id: string) => void;
  popBoardHistory: () => string | undefined;
  hideCell: (cellId: string) => Promise<Cell | null>;
  reorderCell: (fromIndex: number, toIndex: number) => Promise<void>;
}

interface SpeechBarState {
  words: string[];
  lastClearedWords: string[]; // Helper 1: sentence undo
  sessionSentences: string[]; // Helper 4: session sentence tray (capped at 5)
  currentEmotion: string | null; // Helper 3: emotion-aware suggestions
  totalWordsSpoken: number; // Helper 10: milestone tracking
  sessionWordCount: number; // Helper 10: words spoken this session
  loadTotalWordsSpoken: () => Promise<void>;
  append: (word: string) => void;
  removeLastWord: () => void;
  removeWordAt: (index: number) => void;
  clear: () => void;
  undoClear: () => void;
  pushSessionSentence: (sentence: string) => void;
  setCurrentEmotion: (emotion: string | null) => void;
}

interface TTSState {
  isSpeaking: boolean;
  _elevenLabsPlayer: AudioPlayer | null;
  speechRateMultiplier: 0.5 | 1.0 | 1.5;
  speak: (text: string) => Promise<void>;
  previewSpeak: (text: string) => Promise<void>;
  stop: () => void;
  cycleSpeechRate: () => 0.5 | 1.0 | 1.5;
}

interface SettingsState {
  isPremium: boolean;
  refreshPremium: () => Promise<boolean>;
  symbolPickerResult: string | null;
  setSymbolPickerResult: (id: string | null) => void;
  symbolPickerMultiResult: string[] | null;
  setSymbolPickerMultiResult: (ids: string[] | null) => void;
  favouriteSymbolIds: string[];
  setFavouriteSymbolIds: (ids: string[]) => void;
  caregiverLocked: boolean;
  selectOnReleaseEnabled: boolean;
  setSelectOnReleaseEnabled: (enabled: boolean) => void;
  gridColumns: 3 | 4 | 5;
  setGridColumns: (cols: 3 | 4 | 5) => void;
  dwellTimeEnabled: boolean;
  dwellTimeMs: number;
  setDwellTimeEnabled: (enabled: boolean) => void;
  setDwellTimeMs: (ms: number) => void;
  scanModeEnabled: boolean;
  scanIntervalMs: number;
  setScanModeEnabled: (v: boolean) => void;
  setScanIntervalMs: (ms: number) => void;
  communicationLoggingEnabled: boolean;
  learnFromSpeechEnabled: boolean;
  hapticsEnabled: boolean;
  reduceMotionEnabled: boolean;
  highContrastEnabled: boolean;
  notificationsEnabled: boolean;
  medicationRemindersEnabled: boolean;
  checkinRemindersEnabled: boolean;
  soundEffectsEnabled: boolean;
  biometricUnlockEnabled: boolean;
  themeMode: ThemeKey;
  customAccent: string | null;
  authBackgroundVariant: "mesh" | "symbols" | "timeOfDay";
  pendingTour: boolean;
  setPendingTour: (v: boolean) => void;
  setCaregiverLocked: (locked: boolean) => void;
  setCommunicationLogging: (enabled: boolean) => void;
  setLearnFromSpeechEnabled: (enabled: boolean) => void;
  setHapticsEnabled: (enabled: boolean) => void;
  setReduceMotionEnabled: (enabled: boolean) => void;
  setHighContrastEnabled: (enabled: boolean) => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  setMedicationRemindersEnabled: (enabled: boolean) => void;
  setCheckinRemindersEnabled: (enabled: boolean) => void;
  setSoundEffectsEnabled: (enabled: boolean) => void;
  setBiometricUnlockEnabled: (enabled: boolean) => void;
  setThemeMode: (mode: ThemeKey) => void;
  setCustomAccent: (hex: string | null) => void;
  setAuthBackgroundVariant: (variant: "mesh" | "symbols" | "timeOfDay") => void;
  clearStore: () => void;
}

export type RoutineTaskStatus = "todo" | "done" | "skipped";

export interface RoutineTemplateTask {
  id: string;
  title: string;
  detail?: string;
  stepRemoteId?: string;
}

export interface RoutineTemplate {
  id: string;
  name: string;
  accent: string;
  remoteId?: string;
  timeOfDay?: string;
  reminderEnabled?: boolean;
  reminderHour?: number;
  reminderMinute?: number;
  reminderNotificationId?: string | null;
  tasks: RoutineTemplateTask[];
}

export interface RoutineDayTask extends RoutineTemplateTask {
  status: RoutineTaskStatus;
}

export interface RoutineDayPlan {
  dateKey: string;
  templateId: string;
  generatedAt: string;
  tasks: RoutineDayTask[];
}

interface RoutineState {
  routineTemplates: RoutineTemplate[];
  routineToday: RoutineDayPlan | null;
  routineLastTemplateId: string | null;
  routineSyncing: boolean;
  routineSyncError: string | null;
  generateRoutineFromTemplate: (templateId: string, dateKey?: string) => void;
  toggleRoutineTask: (taskId: string) => void;
  skipRoutineTask: (taskId: string) => void;
  resetRoutineDay: (dateKey?: string) => void;
  setRoutineTemplates: (templates: RoutineTemplate[]) => void;
  createRoutineTemplate: (
    template: Omit<RoutineTemplate, "id">,
    userId?: string,
  ) => Promise<string>;
  updateRoutineTemplate: (
    id: string,
    patch: Partial<Omit<RoutineTemplate, "id">>,
    userId?: string,
  ) => Promise<void>;
  deleteRoutineTemplate: (id: string, userId?: string) => Promise<void>;
  hydrateRoutinesFromRemote: (userId: string) => Promise<void>;
  syncRoutineTemplate: (templateId: string, userId?: string) => Promise<void>;
  setRoutineReminderEnabled: (
    templateId: string,
    enabled: boolean,
    userId?: string,
  ) => Promise<void>;
}

type AppStore = UserState &
  BoardState &
  SpeechBarState &
  TTSState &
  SettingsState &
  RoutineState;

const PERSIST_EXCLUDE = new Set<keyof AppStore>([
  "session",
  "profile",
  "cells",
  "boards",
  "words",
  "lastClearedWords",
  "sessionSentences",
  "sessionWordCount",
  "currentEmotion",
  "boardHistory",
  "isSpeaking",
  "_elevenLabsPlayer",
  "isDemo",
]);

function routineDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function defaultRoutineTemplates(): RoutineTemplate[] {
  return [
    {
      id: "morning-wellbeing",
      name: "Morning Wellbeing",
      accent: "#0A84FF",
      timeOfDay: "morning",
      reminderEnabled: false,
      reminderHour: 8,
      reminderMinute: 0,
      tasks: [
        {
          id: "wake-check",
          title: "Wake up and check in",
          detail: "Mood and body comfort",
        },
        { id: "toileting", title: "Toileting routine" },
        { id: "hygiene", title: "Brush teeth and wash face" },
        { id: "meds-am", title: "Morning medication", detail: "If prescribed" },
        { id: "breakfast", title: "Breakfast and hydration" },
      ],
    },
    {
      id: "community-day",
      name: "Community Day",
      accent: "#30D158",
      timeOfDay: "afternoon",
      reminderEnabled: false,
      reminderHour: 12,
      reminderMinute: 0,
      tasks: [
        {
          id: "bag-pack",
          title: "Pack essentials",
          detail: "Device, keys, water, supports",
        },
        { id: "transport-check", title: "Confirm transport plan" },
        { id: "outdoor-activity", title: "Attend planned outing" },
        { id: "lunch-break", title: "Lunch and rest break" },
        { id: "home-return", title: "Return home and debrief" },
      ],
    },
    {
      id: "calm-evening",
      name: "Calm Evening",
      accent: "#FF9F0A",
      timeOfDay: "evening",
      reminderEnabled: false,
      reminderHour: 18,
      reminderMinute: 0,
      tasks: [
        { id: "dinner", title: "Dinner and hydration" },
        { id: "reflection", title: "Reflect on day highlights" },
        { id: "meds-pm", title: "Evening medication", detail: "If prescribed" },
        { id: "wind-down", title: "Quiet wind-down activity" },
        {
          id: "sleep-setup",
          title: "Sleep setup",
          detail: "Lighting, comfort, alarm",
        },
      ],
    },
  ];
}

function toSyncTemplate(template: RoutineTemplate): RoutineSyncTemplate {
  return {
    id: template.id,
    name: template.name,
    accent: template.accent,
    remoteId: template.remoteId,
    timeOfDay: template.timeOfDay,
    reminderEnabled: template.reminderEnabled,
    reminderHour: template.reminderHour,
    reminderMinute: template.reminderMinute,
    tasks: template.tasks.map((task) => ({
      id: task.id,
      title: task.title,
      detail: task.detail,
      stepRemoteId: task.stepRemoteId,
    })),
  };
}

function toTemplateId(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const fallback = base || "routine";
  return `${fallback}-${Math.random().toString(36).slice(2, 7)}`;
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const useAppStore = create<AppStore>()(
  persist(
    (set, get) => ({
      // ── User ───────────────────────────────────────────────────────────────
      session: null,
      profile: null,
      role: "participant",
      surface: "aac",
      isDemo: false,

      setSession: (session) => set({ session }),
      setDemo: (role: AppRole) => {
        set({
          isDemo: true,
          role,
          surface: roleToSurface(role),
          profile: {
            id: "demo-user",
            full_name: "Demo User",
            display_name: "Demo",
            user_type: role,
            role,
          } as Profile,
        });
      },
      setProfile: (profile) => {
        const role = resolveRole(profile);
        set({ profile, role, surface: roleToSurface(role) });
      },

      loadProfile: async (userId: string) => {
        await ensureProfileExists(userId);
        const { data, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", userId)
          .single();
        if (error || !data) {
          set({ profile: null, role: "participant", surface: "aac" });
          return;
        }
        const role = resolveRole(data as Profile);
        // New users have no preferred_voice — default to Charlotte (ElevenLabs),
        // the warmest, most natural-sounding voice for AAC. Patched to DB so it persists.
        const profile = data as Profile;
        if (!profile.preferred_voice) {
          const defaultVoice = "elevenlabs:XB0fDUnXU5powFXDhCwa"; // Charlotte — warm, natural, best for AAC
          supabase
            .from("profiles")
            .update({ preferred_voice: defaultVoice })
            .eq("id", userId)
            .then(() => undefined);
          profile.preferred_voice = defaultVoice;
        }
        set({
          profile,
          role,
          surface: roleToSurface(role),
          communicationLoggingEnabled: (data as any).consent_given ?? false,
          highContrastEnabled:
            get().highContrastEnabled ||
            (data as any).theme === "high_contrast",
        });
      },

      updateProfile: async (updates: Partial<Profile>) => {
        const userId = get().session?.user.id;
        if (!userId) return;
        const { data, error } = await supabase
          .from("profiles")
          .update(updates)
          .eq("id", userId)
          .select()
          .single();
        if (error) throw error;
        if (data) {
          const role = resolveRole(data as Profile);
          set({ profile: data as Profile, role, surface: roleToSurface(role) });
        }
      },

      // ── Board ──────────────────────────────────────────────────────────────
      currentBoardId: null,
      defaultBoardId: null,
      cells: [],
      boards: [],
      activeCategory: "all",
      editMode: false,
      boardHistory: [],
      cellSortMode: "custom",

      setCellSortMode: (mode) => set({ cellSortMode: mode }),
      setCells: (cells) => set({ cells }),
      setBoards: (boards) => set({ boards }),
      setCurrentBoardId: (id) => set({ currentBoardId: id }),
      setDefaultBoardId: (id) => set({ defaultBoardId: id }),
      setActiveCategory: (cat) => set({ activeCategory: cat }),
      setEditMode: (on) => set({ editMode: on }),

      pushBoardHistory: (id) =>
        set((s) => ({ boardHistory: [...s.boardHistory, id] })),

      popBoardHistory: () => {
        const { boardHistory } = get();
        if (boardHistory.length === 0) return undefined;
        const prev = boardHistory[boardHistory.length - 1];
        set({ boardHistory: boardHistory.slice(0, -1) });
        return prev;
      },

      hideCell: async (cellId: string) => {
        const cell = get().cells.find((c) => c.id === cellId) ?? null;
        set((s) => ({
          cells: s.cells.map((c) =>
            c.id === cellId ? { ...c, is_hidden: true } : c,
          ),
        }));
        const { error } = await supabase
          .from("cells")
          .update({ is_hidden: true })
          .eq("id", cellId);
        if (error) {
          set((s) => ({
            cells: s.cells.map((c) =>
              c.id === cellId ? { ...c, is_hidden: false } : c,
            ),
          }));
          return null;
        }
        return cell;
      },

      reorderCell: async (fromIndex: number, toIndex: number) => {
        const cells = [...get().cells];
        const [moved] = cells.splice(fromIndex, 1);
        cells.splice(toIndex, 0, moved);
        const updated = cells.map((c, i) => ({ ...c, position: i }));
        set({ cells: updated });
        await Promise.all(
          updated.map((c) =>
            supabase
              .from("cells")
              .update({ position: c.position })
              .eq("id", c.id),
          ),
        );
      },

      // ── Speech Bar ─────────────────────────────────────────────────────────
      // ── Speech Bar ────────────────────────────────────────────────────────
      words: [],
      lastClearedWords: [],
      sessionSentences: [],
      currentEmotion: null,
      totalWordsSpoken: 0,
      sessionWordCount: 0,

      // Helper 10: Load total word count from communication_logs on startup
      loadTotalWordsSpoken: async () => {
        const userId = get().session?.user.id;
        if (!userId || !get().communicationLoggingEnabled) return;
        try {
          const { count } = await supabase
            .from("communication_logs")
            .select("id", { count: "exact", head: true })
            .eq("user_id", userId);
          if (typeof count === "number") set({ totalWordsSpoken: count });
        } catch {
          /* non-fatal */
        }
      },

      // Helper 2: Smart capitalisation — first word is capitalised, rest lowercase
      // Helper 10: Increment session counter, fire milestone toast if boundary crossed
      append: (word) =>
        set((s) => {
          const formatted =
            s.words.length === 0
              ? word.charAt(0).toUpperCase() + word.slice(1)
              : word;
          const newSession = s.sessionWordCount + 1;
          const newTotal = s.totalWordsSpoken + 1;
          const MILESTONES = [100, 500, 1000, 5000, 10000];
          const hitMilestone = MILESTONES.find(
            (m) => s.totalWordsSpoken < m && newTotal >= m,
          );
          if (hitMilestone) {
            // Fire toast on next tick so we're not setting state during a render
            setTimeout(() => {
              const { toast: toastLib } = require("@/lib/toast");
              toastLib.success(
                `${hitMilestone.toLocaleString()} words communicated!`,
                {
                  description: "Amazing work — keep going.",
                },
              );
            }, 0);
          }
          return {
            words: [...s.words, formatted],
            sessionWordCount: newSession,
            totalWordsSpoken: newTotal,
          };
        }),

      removeLastWord: () => set((s) => ({ words: s.words.slice(0, -1) })),
      removeWordAt: (index) =>
        set((s) => ({ words: s.words.filter((_, i) => i !== index) })),

      // Helper 1: Save snapshot before clearing so undoClear() can restore it
      clear: () => set((s) => ({ lastClearedWords: s.words, words: [] })),

      // Helper 1: Restore last cleared sentence
      undoClear: () =>
        set((s) => ({ words: s.lastClearedWords, lastClearedWords: [] })),

      // Helper 4: Push to session sentence tray, capped at 5
      pushSessionSentence: (sentence) =>
        set((s) => ({
          sessionSentences: [sentence, ...s.sessionSentences].slice(0, 5),
        })),

      // Helper 3: Store current emotion for phrase suggestions
      setCurrentEmotion: (emotion) => set({ currentEmotion: emotion }),

      // ── TTS ────────────────────────────────────────────────────────────────
      isSpeaking: false,
      _elevenLabsPlayer: null,
      speechRateMultiplier: 1.0,

      cycleSpeechRate: () => {
        const order: Array<0.5 | 1.0 | 1.5> = [1.0, 1.5, 0.5];
        const current = get().speechRateMultiplier;
        const idx = order.indexOf(current);
        const next = order[(idx + 1) % order.length] ?? 1.0;
        set({ speechRateMultiplier: next });
        const player = get()._elevenLabsPlayer;
        if (player) {
          try {
            const base = get().profile?.speech_rate ?? 1.0;
            player.setPlaybackRate(toHumanAacRate(base * next));
          } catch {
            /* non-fatal */
          }
        }
        return next;
      },

      speak: async (text: string) => {
        const normalized = normalizeSpeakText(text);
        const {
          profile,
          _elevenLabsPlayer: prevPlayer,
          speechRateMultiplier,
        } = get();
        const baseRate = profile?.speech_rate ?? 1.0;
        const effectiveRate = toHumanAacRate(baseRate * speechRateMultiplier);
        cancelQueuedPreviewSpeech();
        Speech.stop();
        if (prevPlayer) {
          try {
            prevPlayer.pause();
            prevPlayer.remove();
          } catch {
            /* non-fatal */
          }
          set({ _elevenLabsPlayer: null });
        }
        set({ isSpeaking: true });
        const preferredVoice = profile?.preferred_voice ?? null;
        if (isElevenLabsVoice(preferredVoice)) {
          const rawId = toRawVoiceId(preferredVoice!);
          const mp3Bytes = await elevenLabsSpeak(rawId, normalized, {
            speed: effectiveRate,
            pitch: profile?.speech_pitch ?? 1.0,
          });
          if (!mp3Bytes) {
            Speech.speak(normalized, {
              language: "en-AU",
              rate: effectiveRate,
              pitch: profile?.speech_pitch ?? 1.0,
              onDone: () => {
                set({ isSpeaking: false });
              },
              onError: () => {
                set({ isSpeaking: false });
              },
            });
            return;
          }
          try {
            const audioFile = new File(
              Paths.cache,
              `taptalk_tts_${Date.now()}.mp3`,
            );
            audioFile.create({ overwrite: true });
            audioFile.write(mp3Bytes);
            const player = createAudioPlayer(
              { uri: audioFile.uri },
              { updateInterval: 250 },
            );
            try {
              player.setPlaybackRate(effectiveRate);
            } catch {
              /* non-fatal */
            }
            let sub: { remove: () => void } | null = null;
            sub = player.addListener("playbackStatusUpdate", (status) => {
              if (status.didJustFinish) {
                sub?.remove();
                player.remove();
                set({ isSpeaking: false, _elevenLabsPlayer: null });
              }
            });
            set({ _elevenLabsPlayer: player });
            player.play();
          } catch {
            set({ isSpeaking: false, _elevenLabsPlayer: null });
          }
        } else {
          Speech.speak(normalized, {
            language: "en-AU",
            rate: effectiveRate,
            pitch: profile?.speech_pitch ?? 1.0,
            voice: preferredVoice ?? undefined,
            onDone: () => {
              set({ isSpeaking: false });
            },
            onError: () => {
              set({ isSpeaking: false });
            },
          });
        }
      },

      previewSpeak: async (text: string): Promise<void> => {
        if (!text.trim()) return;
        // Latest-wins: interrupt whatever is playing and speak this word now.
        // Use normalizeSpeakText (no terminal pause) for snappier single-word previews.
        const normalized = normalizeSpeakText(text);
        cancelQueuedPreviewSpeech();
        Speech.stop();
        const token = previewSpeechToken;
        const { profile, speechRateMultiplier } = get();
        const previewRate = toHumanAacRate(
          (profile?.speech_rate ?? 1.0) * speechRateMultiplier,
        );
        return new Promise<void>((resolve) => {
          if (token !== previewSpeechToken) {
            resolve();
            return;
          }
          let settled = false;
          const finish = () => {
            if (!settled) {
              settled = true;
              resolve();
            }
          };
          Speech.speak(normalized, {
            language: "en-AU",
            rate: previewRate,
            pitch: profile?.speech_pitch ?? 1.0,
            volume: 0.55,
            voice:
              profile?.preferred_voice &&
              !isElevenLabsVoice(profile.preferred_voice)
                ? profile.preferred_voice
                : undefined,
            onDone: finish,
            onStopped: finish,
            onError: finish,
          });
        });
      },

      stop: () => {
        cancelQueuedPreviewSpeech();
        Speech.stop();
        const { _elevenLabsPlayer } = get();
        if (_elevenLabsPlayer) {
          try {
            _elevenLabsPlayer.pause();
            _elevenLabsPlayer.remove();
          } catch {
            /* non-fatal */
          }
        }
        set({ isSpeaking: false, _elevenLabsPlayer: null });
      },

      // ── Settings ───────────────────────────────────────────────────────────
      isPremium: false,
      refreshPremium: async () => {
        try {
          const { isPremium } = await checkIsPremium();
          set({ isPremium });
          return isPremium;
        } catch {
          set({ isPremium: false });
          return false;
        }
      },
      caregiverLocked: false,
      selectOnReleaseEnabled: false,
      gridColumns: 5,
      dwellTimeEnabled: false,
      dwellTimeMs: 2000,
      scanModeEnabled: false,
      scanIntervalMs: 2000,
      symbolPickerResult: null,
      setSymbolPickerResult: (id) => set({ symbolPickerResult: id }),
      symbolPickerMultiResult: null,
      setSymbolPickerMultiResult: (ids) =>
        set({ symbolPickerMultiResult: ids }),
      favouriteSymbolIds: [],
      setFavouriteSymbolIds: (ids) => set({ favouriteSymbolIds: ids }),
      communicationLoggingEnabled: false,
      learnFromSpeechEnabled: false,
      hapticsEnabled: true,
      reduceMotionEnabled: false,
      highContrastEnabled: false,
      notificationsEnabled: true,
      medicationRemindersEnabled: true,
      checkinRemindersEnabled: false,
      soundEffectsEnabled: true,
      biometricUnlockEnabled: false,
      themeMode: "dark",
      customAccent: null,
      authBackgroundVariant: "mesh",
      pendingTour: false,

      setCaregiverLocked: (locked) => set({ caregiverLocked: locked }),
      setSelectOnReleaseEnabled: (enabled) =>
        set({ selectOnReleaseEnabled: enabled }),
      setGridColumns: (cols) => set({ gridColumns: cols }),
      setDwellTimeEnabled: (enabled) => set({ dwellTimeEnabled: enabled }),
      setDwellTimeMs: (ms) => set({ dwellTimeMs: ms }),
      setScanModeEnabled: (v) => set({ scanModeEnabled: v }),
      setScanIntervalMs: (ms) => set({ scanIntervalMs: ms }),
      setCommunicationLogging: (enabled) =>
        set({ communicationLoggingEnabled: enabled }),
      setLearnFromSpeechEnabled: (enabled) =>
        set({ learnFromSpeechEnabled: enabled }),
      setHapticsEnabled: (enabled) => set({ hapticsEnabled: enabled }),
      setReduceMotionEnabled: (enabled) =>
        set({ reduceMotionEnabled: enabled }),
      setHighContrastEnabled: (enabled) =>
        set({ highContrastEnabled: enabled }),
      setNotificationsEnabled: (enabled) =>
        set({ notificationsEnabled: enabled }),
      setMedicationRemindersEnabled: (enabled) =>
        set({ medicationRemindersEnabled: enabled }),
      setCheckinRemindersEnabled: (enabled) =>
        set({ checkinRemindersEnabled: enabled }),
      setSoundEffectsEnabled: (enabled) =>
        set({ soundEffectsEnabled: enabled }),
      setBiometricUnlockEnabled: (enabled) =>
        set({ biometricUnlockEnabled: enabled }),
      setThemeMode: (mode) => set({ themeMode: mode }),
      setCustomAccent: (hex) => set({ customAccent: hex }),
      setAuthBackgroundVariant: (variant) =>
        set({ authBackgroundVariant: variant }),
      setPendingTour: (v) => set({ pendingTour: v }),

      // ── Routine Builder ────────────────────────────────────────────────────
      routineTemplates: defaultRoutineTemplates(),
      routineToday: null,
      routineLastTemplateId: null,
      routineSyncing: false,
      routineSyncError: null,

      setRoutineTemplates: (templates) => set({ routineTemplates: templates }),

      createRoutineTemplate: async (template, userIdOverride) => {
        const id = toTemplateId(template.name);
        const nextTemplate: RoutineTemplate = { ...template, id };
        set((s) => ({
          routineTemplates: [nextTemplate, ...s.routineTemplates],
          routineLastTemplateId: id,
          routineSyncError: null,
        }));
        const userId = userIdOverride ?? get().session?.user?.id;
        if (userId) {
          try {
            await get().syncRoutineTemplate(id, userId);
          } catch (error: any) {
            set({
              routineSyncError: error?.message ?? "Could not save routine.",
            });
          }
        }
        return id;
      },

      updateRoutineTemplate: async (id, patch, userIdOverride) => {
        set((s) => ({
          routineTemplates: s.routineTemplates.map((item) =>
            item.id === id ? { ...item, ...patch } : item,
          ),
          routineSyncError: null,
        }));
        const userId = userIdOverride ?? get().session?.user?.id;
        if (!userId) return;
        try {
          await get().syncRoutineTemplate(id, userId);
        } catch (error: any) {
          set({
            routineSyncError: error?.message ?? "Could not update routine.",
          });
        }
      },

      deleteRoutineTemplate: async (id, userIdOverride) => {
        const existing = get().routineTemplates.find((item) => item.id === id);
        if (!existing) return;
        if (existing.remoteId) {
          await cancelRoutineReminder(existing.remoteId).catch(() => undefined);
        }

        set((s) => {
          const remaining = s.routineTemplates.filter((item) => item.id !== id);
          const nextTemplateId =
            s.routineLastTemplateId === id
              ? (remaining[0]?.id ?? null)
              : s.routineLastTemplateId;
          const nextToday =
            s.routineToday?.templateId === id ? null : s.routineToday;
          return {
            routineTemplates: remaining,
            routineLastTemplateId: nextTemplateId,
            routineToday: nextToday,
            routineSyncError: null,
          };
        });

        const userId = userIdOverride ?? get().session?.user?.id;
        if (!userId) return;
        try {
          await deleteRoutineForTemplate(userId, {
            name: existing.name,
            remoteId: existing.remoteId,
          });
        } catch (error: any) {
          set({
            routineSyncError: error?.message ?? "Could not delete routine.",
          });
        }
      },

      hydrateRoutinesFromRemote: async (userId) => {
        if (!userId) return;
        set({ routineSyncing: true, routineSyncError: null });
        try {
          const current = get().routineTemplates;
          const fallbacks = current.map(toSyncTemplate);
          let remote = await fetchUserRoutinesWithSteps(userId);
          if (remote.routines.length === 0) {
            await seedDefaultRoutinesIfEmpty(userId, fallbacks);
            remote = await fetchUserRoutinesWithSteps(userId);
          }
          const mapped = mapRemoteToLocalTemplates(
            remote.routines,
            remote.steps,
            fallbacks,
          );
          const lastTemplateId =
            get().routineLastTemplateId ?? mapped[0]?.id ?? null;
          set({
            routineTemplates: mapped,
            routineLastTemplateId: lastTemplateId,
          });
        } catch (error: any) {
          set({
            routineSyncError: error?.message ?? "Could not sync routines.",
          });
        } finally {
          set({ routineSyncing: false });
        }
      },

      syncRoutineTemplate: async (templateId, userIdOverride) => {
        const userId = userIdOverride ?? get().session?.user?.id;
        if (!userId) return;
        const template = get().routineTemplates.find(
          (item) => item.id === templateId,
        );
        if (!template) return;
        set({ routineSyncing: true, routineSyncError: null });
        try {
          const result = await upsertRoutineFromTemplate(
            userId,
            toSyncTemplate(template),
          );
          set((s) => {
            const nextTemplates = s.routineTemplates.map((item) => {
              if (item.id !== templateId) return item;
              return {
                ...item,
                remoteId: result.remoteId,
                tasks: item.tasks.map((task) => ({
                  ...task,
                  stepRemoteId: result.stepIdMap[task.id] ?? task.stepRemoteId,
                })),
              };
            });
            const nextToday =
              s.routineToday?.templateId === templateId
                ? {
                    ...s.routineToday,
                    tasks: s.routineToday.tasks.map((task) => ({
                      ...task,
                      stepRemoteId:
                        result.stepIdMap[task.id] ?? task.stepRemoteId,
                    })),
                  }
                : s.routineToday;
            return { routineTemplates: nextTemplates, routineToday: nextToday };
          });

          const syncedTemplate = get().routineTemplates.find(
            (item) => item.id === templateId,
          );
          if (syncedTemplate?.remoteId) {
            if (syncedTemplate.reminderEnabled) {
              const reminderNotificationId = await scheduleRoutineReminder({
                routineId: syncedTemplate.remoteId,
                title: syncedTemplate.name,
                hour: syncedTemplate.reminderHour ?? 8,
                minute: syncedTemplate.reminderMinute ?? 0,
              });
              set((s) => ({
                routineTemplates: s.routineTemplates.map((item) =>
                  item.id === templateId
                    ? { ...item, reminderNotificationId }
                    : item,
                ),
              }));
            } else {
              await cancelRoutineReminder(syncedTemplate.remoteId);
              set((s) => ({
                routineTemplates: s.routineTemplates.map((item) =>
                  item.id === templateId
                    ? { ...item, reminderNotificationId: null }
                    : item,
                ),
              }));
            }
          }

          const routine = get().routineTemplates.find(
            (item) => item.id === templateId,
          );
          const day = get().routineToday;
          if (!routine?.remoteId || !day || day.templateId !== templateId)
            return;
          const dayStatuses = await loadDayTaskStatuses(
            userId,
            routine.remoteId,
            day.dateKey,
          );
          set((s) => {
            if (!s.routineToday || s.routineToday.templateId !== templateId)
              return {};
            const tasks = s.routineToday.tasks.map((task) => {
              const remoteStepId = task.stepRemoteId;
              if (!remoteStepId) return task;
              const saved = dayStatuses[remoteStepId];
              return saved ? { ...task, status: saved } : task;
            });
            return { routineToday: { ...s.routineToday, tasks } };
          });
          // #region agent log
          fetch(
            "http://127.0.0.1:7927/ingest/5209b5f3-3aae-4733-a517-aeb1235a5d67",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "X-Debug-Session-Id": "2d91c2",
              },
              body: JSON.stringify({
                sessionId: "2d91c2",
                runId: "pre-fix",
                hypothesisId: "A",
                location: "store/appStore.ts:syncRoutineTemplate",
                message: "routine sync succeeded",
                data: {
                  templateId,
                  remoteId: get().routineTemplates.find(
                    (item) => item.id === templateId,
                  )?.remoteId,
                  reminderEnabled: get().routineTemplates.find(
                    (item) => item.id === templateId,
                  )?.reminderEnabled,
                  taskCount: template.tasks.length,
                },
                timestamp: Date.now(),
              }),
            },
          ).catch(() => {});
          // #endregion
        } catch (error: any) {
          // #region agent log
          fetch(
            "http://127.0.0.1:7927/ingest/5209b5f3-3aae-4733-a517-aeb1235a5d67",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "X-Debug-Session-Id": "2d91c2",
              },
              body: JSON.stringify({
                sessionId: "2d91c2",
                runId: "pre-fix",
                hypothesisId: "A",
                location: "store/appStore.ts:syncRoutineTemplate",
                message: "routine sync failed",
                data: {
                  templateId,
                  error: error?.message ?? "unknown",
                },
                timestamp: Date.now(),
              }),
            },
          ).catch(() => {});
          // #endregion
          set({
            routineSyncError: error?.message ?? "Could not sync routine.",
          });
          throw error;
        } finally {
          set({ routineSyncing: false });
        }
      },

      setRoutineReminderEnabled: async (
        templateId,
        enabled,
        userIdOverride,
      ) => {
        const userId = userIdOverride ?? get().session?.user?.id;
        const template = get().routineTemplates.find(
          (item) => item.id === templateId,
        );
        if (!template) return;
        const reminderHour = template.reminderHour ?? 8;
        const reminderMinute = template.reminderMinute ?? 0;
        let reminderNotificationId = template.reminderNotificationId ?? null;

        try {
          if (enabled && template.remoteId) {
            reminderNotificationId = await scheduleRoutineReminder({
              routineId: template.remoteId,
              title: template.name,
              hour: reminderHour,
              minute: reminderMinute,
            });
          } else if (!enabled && template.remoteId) {
            await cancelRoutineReminder(template.remoteId);
            reminderNotificationId = null;
          }
        } catch (error: any) {
          set({
            routineSyncError: error?.message ?? "Could not update reminder.",
          });
          throw error;
        }

        set((s) => ({
          routineTemplates: s.routineTemplates.map((item) =>
            item.id === templateId
              ? {
                  ...item,
                  reminderEnabled: enabled,
                  reminderNotificationId,
                }
              : item,
          ),
        }));

        if (userId) {
          await get().syncRoutineTemplate(templateId, userId);
        }
      },

      generateRoutineFromTemplate: (templateId, dateKey) => {
        set((s) => {
          const selectedTemplate =
            s.routineTemplates.find((template) => template.id === templateId) ??
            s.routineTemplates[0];
          if (!selectedTemplate) return {};
          const key = dateKey ?? routineDateKey();
          return {
            routineToday: {
              dateKey: key,
              templateId: selectedTemplate.id,
              generatedAt: new Date().toISOString(),
              tasks: selectedTemplate.tasks.map((task) => ({
                ...task,
                status: "todo" as RoutineTaskStatus,
              })),
            },
            routineLastTemplateId: selectedTemplate.id,
          };
        });
        const userId = get().session?.user?.id;
        if (userId) void get().syncRoutineTemplate(templateId, userId);
      },

      toggleRoutineTask: (taskId) => {
        set((s) => {
          if (!s.routineToday) return {};
          const nextTasks = s.routineToday.tasks.map((task) =>
            task.id !== taskId
              ? task
              : {
                  ...task,
                  status: (task.status === "done"
                    ? "todo"
                    : "done") as RoutineTaskStatus,
                },
          );
          return { routineToday: { ...s.routineToday, tasks: nextTasks } };
        });
        const state = get();
        const userId = state.session?.user?.id;
        const today = state.routineToday;
        if (!userId || !today) return;
        const template = state.routineTemplates.find(
          (item) => item.id === today.templateId,
        );
        const task = today.tasks.find((item) => item.id === taskId);
        if (!template?.remoteId || !task?.stepRemoteId) return;
        void saveDayTaskStatus(
          userId,
          template.remoteId,
          today.dateKey,
          task.stepRemoteId,
          task.status,
        ).catch(() => undefined);
        void syncStepCompletion(
          userId,
          task.stepRemoteId,
          task.status === "done",
        ).catch(() => undefined);
      },

      skipRoutineTask: (taskId) => {
        set((s) => {
          if (!s.routineToday) return {};
          const nextTasks = s.routineToday.tasks.map((task) =>
            task.id !== taskId
              ? task
              : {
                  ...task,
                  status: (task.status === "skipped"
                    ? "todo"
                    : "skipped") as RoutineTaskStatus,
                },
          );
          return { routineToday: { ...s.routineToday, tasks: nextTasks } };
        });
        const state = get();
        const userId = state.session?.user?.id;
        const today = state.routineToday;
        if (!userId || !today) return;
        const template = state.routineTemplates.find(
          (item) => item.id === today.templateId,
        );
        const task = today.tasks.find((item) => item.id === taskId);
        if (!template?.remoteId || !task?.stepRemoteId) return;
        void saveDayTaskStatus(
          userId,
          template.remoteId,
          today.dateKey,
          task.stepRemoteId,
          task.status,
        ).catch(() => undefined);
        void syncStepCompletion(
          userId,
          task.stepRemoteId,
          task.status === "done",
        ).catch(() => undefined);
      },

      resetRoutineDay: (dateKey) => {
        set((s) => {
          const templateId =
            s.routineToday?.templateId ??
            s.routineLastTemplateId ??
            s.routineTemplates[0]?.id;
          if (!templateId) return {};
          const selectedTemplate =
            s.routineTemplates.find((template) => template.id === templateId) ??
            s.routineTemplates[0];
          if (!selectedTemplate) return {};
          return {
            routineToday: {
              dateKey: dateKey ?? routineDateKey(),
              templateId: selectedTemplate.id,
              generatedAt: new Date().toISOString(),
              tasks: selectedTemplate.tasks.map((task) => ({
                ...task,
                status: "todo" as RoutineTaskStatus,
              })),
            },
            routineLastTemplateId: selectedTemplate.id,
          };
        });
        const state = get();
        const userId = state.session?.user?.id;
        const today = state.routineToday;
        const template = today
          ? state.routineTemplates.find((item) => item.id === today.templateId)
          : null;
        if (!userId || !today || !template?.remoteId) return;
        void clearDayStatuses(userId, template.remoteId, today.dateKey).catch(
          () => undefined,
        );
        void resetRoutineSteps(userId, template.remoteId).catch(
          () => undefined,
        );
      },

      clearStore: () =>
        set({
          session: null,
          profile: null,
          role: "participant",
          surface: "aac",
          isDemo: false,
          cells: [],
          boards: [],
          words: [],
          lastClearedWords: [],
          sessionSentences: [],
          sessionWordCount: 0,
          currentEmotion: null,
          boardHistory: [],
          currentBoardId: null,
          communicationLoggingEnabled: false,
          learnFromSpeechEnabled: false,
          caregiverLocked: false,
          routineTemplates: defaultRoutineTemplates(),
          routineToday: null,
          routineLastTemplateId: null,
          routineSyncing: false,
          routineSyncError: null,
        }),
    }),
    {
      name: "taptalk-store",
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) =>
        Object.fromEntries(
          Object.entries(state).filter(
            ([k]) => !PERSIST_EXCLUDE.has(k as keyof AppStore),
          ),
        ) as AppStore,
      migrate: (persisted, _version) => persisted as AppStore,
    },
  ),
);

// ─── Selectors ────────────────────────────────────────────────────────────────

export const visibleCells = (cells: Cell[], category: string) =>
  cells
    .filter((c) => !c.is_hidden)
    .filter((c) => category === "all" || c.category === category)
    .sort((a, b) => a.position - b.position);
