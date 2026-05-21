/**
 * lib/tapSound.ts
 *
 * Subtle UI sound system for VocaLink.
 *
 * Usage:
 *   import { tapSound } from '@/lib/tapSound';
 *   tapSound.tile();         // random one of 10 tap varieties
 *   tapSound.open();         // screen push forward
 *   tapSound.close();        // screen pop / back
 *   tapSound.chipAdd();      // word appears in speech bar
 *   tapSound.chipRemove();   // word removed from bar
 *   tapSound.speakStart();   // full sentence TTS begins
 *   tapSound.speakStop();    // TTS stopped
 *   tapSound.editOn();       // edit mode toggled on
 *   tapSound.editOff();      // edit mode toggled off
 *   tapSound.pop();          // sheet / modal presented
 *   tapSound.dismiss();      // sheet dismissed
 *   tapSound.toggle();       // settings switch flipped
 *   tapSound.login();        // signed in
 *   tapSound.logout();       // signed out
 *
 * All sounds respect `soundEffectsEnabled` from the Zustand store.
 * Players are created lazily and reused across calls.
 * Volume is baked into the WAV files (very quiet — amplitude 0.05–0.10).
 */

import { createAudioPlayer, type AudioPlayer } from "expo-audio";
import { useAppStore } from "@/store/appStore";

// ─── Asset map ────────────────────────────────────────────────────────────────

const TILE_ASSETS = [
  require("../assets/sounds/tap_1.wav"),
  require("../assets/sounds/tap_2.wav"),
  require("../assets/sounds/tap_3.wav"),
  require("../assets/sounds/tap_4.wav"),
  require("../assets/sounds/tap_5.wav"),
  require("../assets/sounds/tap_6.wav"),
  require("../assets/sounds/tap_7.wav"),
  require("../assets/sounds/tap_8.wav"),
  require("../assets/sounds/tap_9.wav"),
  require("../assets/sounds/tap_10.wav"),
] as const;

const SOUND_ASSETS = {
  chip_add: require("../assets/sounds/chip_add.wav"),
  chip_remove: require("../assets/sounds/chip_remove.wav"),
  open: require("../assets/sounds/open.wav"),
  close: require("../assets/sounds/close.wav"),
  pop: require("../assets/sounds/pop.wav"),
  dismiss: require("../assets/sounds/dismiss.wav"),
  speak_start: require("../assets/sounds/speak_start.wav"),
  speak_stop: require("../assets/sounds/speak_stop.wav"),
  edit_on: require("../assets/sounds/edit_on.wav"),
  edit_off: require("../assets/sounds/edit_off.wav"),
  login: require("../assets/sounds/login.wav"),
  logout: require("../assets/sounds/logout.wav"),
  toggle: require("../assets/sounds/toggle.wav"),
} as const;

// ─── Player cache ─────────────────────────────────────────────────────────────

// Tile players — one per pitch variety, created on first tile tap.
const tilePool: (AudioPlayer | null)[] = new Array(TILE_ASSETS.length).fill(
  null,
);

// Named players — one per sound type.
const namedPool = new Map<keyof typeof SOUND_ASSETS, AudioPlayer>();

/** Rotating index so consecutive tile taps feel natural. */
let tileRotation = 0;

/** Throttle picker ticks so fast wheel scrolls stay subtle. */
let pickerLastAt = 0;

// ─── Helpers ─────────────────────────────────────────────────────────────────

function isEnabled(): boolean {
  return useAppStore.getState().soundEffectsEnabled;
}

function playAsset(asset: object, volume = 1): void {
  if (!isEnabled()) return;
  try {
    const player = createAudioPlayer(asset);
    if (volume < 1) {
      try {
        (player as AudioPlayer & { volume?: number }).volume = volume;
      } catch {
        /* volume unsupported on this build */
      }
    }
    player.play();
    // Dispose after 2 s — longer than any of our sounds (max 200 ms).
    setTimeout(() => {
      try {
        player.remove();
      } catch {
        /* non-fatal */
      }
    }, 2000);
  } catch {
    /* non-fatal — never crash on sound failure */
  }
}

function getOrCreateNamed(key: keyof typeof SOUND_ASSETS): AudioPlayer | null {
  if (namedPool.has(key)) return namedPool.get(key)!;
  try {
    const player = createAudioPlayer(SOUND_ASSETS[key]);
    namedPool.set(key, player);
    return player;
  } catch {
    return null;
  }
}

function playNamed(key: keyof typeof SOUND_ASSETS): void {
  if (!isEnabled()) return;
  try {
    // Reuse and replay from start for instant response.
    playAsset(SOUND_ASSETS[key]);
  } catch {
    /* non-fatal */
  }
}

// ─── Public API ───────────────────────────────────────────────────────────────

export const tapSound = {
  /**
   * Play one of 10 tile-tap sound varieties.
   * Rotates sequentially so rapid taps cycle through pitches naturally.
   */
  tile(): void {
    if (!isEnabled()) return;
    const idx = tileRotation % TILE_ASSETS.length;
    tileRotation = (tileRotation + 1) % TILE_ASSETS.length;
    playAsset(TILE_ASSETS[idx]);
  },

  /** Word chip added to speech bar. */
  chipAdd(): void {
    playNamed("chip_add");
  },
  /** Word chip removed from speech bar. */
  chipRemove(): void {
    playNamed("chip_remove");
  },

  /** Screen pushed / something opened. */
  open(): void {
    playNamed("open");
  },
  /** Screen popped / something closed / back button. */
  close(): void {
    playNamed("close");
  },

  /** Bottom sheet or modal appeared. */
  pop(): void {
    playNamed("pop");
  },
  /** Bottom sheet or modal dismissed. */
  dismiss(): void {
    playNamed("dismiss");
  },

  /** Full-sentence TTS started. */
  speakStart(): void {
    playNamed("speak_start");
  },
  /** TTS stopped mid-sentence. */
  speakStop(): void {
    playNamed("speak_stop");
  },

  /** Edit mode toggled on. */
  editOn(): void {
    playNamed("edit_on");
  },
  /** Edit mode toggled off. */
  editOff(): void {
    playNamed("edit_off");
  },

  /** Settings switch flipped. */
  toggle(): void {
    playNamed("toggle");
  },

  /** iOS-style picker scroll tick — soft, low volume, throttled. */
  picker(): void {
    if (!isEnabled()) return;
    const now = Date.now();
    if (now - pickerLastAt < 72) return;
    pickerLastAt = now;
    playAsset(SOUND_ASSETS.chip_add, 0.5);
  },

  /** User signed in successfully. */
  login(): void {
    playNamed("login");
  },
  /** User signed out. */
  logout(): void {
    playNamed("logout");
  },
} as const;
