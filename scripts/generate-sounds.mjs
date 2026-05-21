/**
 * scripts/generate-sounds.mjs
 *
 * Generates 23 subtle WAV UI sound effects into assets/sounds/.
 * Run once: node scripts/generate-sounds.mjs
 *
 * Sounds are damped sine waves — pure tones with an exponential decay
 * envelope. Amplitude is deliberately quiet (0.05–0.12) so they feel
 * like feedback, not noise. Duration: 25–200 ms.
 */

import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(__dirname, '..', 'assets', 'sounds');

const SAMPLE_RATE = 44100;
const MAX_INT16 = 32767;

// ─── WAV writer ───────────────────────────────────────────────────────────────
function writeWav(filename, samples) {
  const dataSize = samples.length * 2; // 16-bit mono
  const buf = Buffer.alloc(44 + dataSize);

  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);                     // PCM
  buf.writeUInt16LE(1, 22);                     // mono
  buf.writeUInt32LE(SAMPLE_RATE, 24);
  buf.writeUInt32LE(SAMPLE_RATE * 2, 28);       // byte rate
  buf.writeUInt16LE(2, 32);                     // block align
  buf.writeUInt16LE(16, 34);                    // bits/sample
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(clamped * MAX_INT16), 44 + i * 2);
  }

  writeFileSync(join(OUT_DIR, filename), buf);
}

// ─── Sound primitives ─────────────────────────────────────────────────────────

/** Damped sine wave — the core tap/click building block. */
function dampedSine({ freq, duration, amplitude = 0.08, decay = 40 }) {
  const n = Math.round(SAMPLE_RATE * duration);
  const s = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    s[i] = amplitude * Math.exp(-decay * t) * Math.sin(2 * Math.PI * freq * t);
  }
  return s;
}

/** Sequence of damped sines played one after another. */
function sequence(tones) {
  const totalSamples = tones.reduce(
    (acc, t) => acc + Math.round(SAMPLE_RATE * t.duration),
    0,
  );
  const out = new Float32Array(totalSamples);
  let offset = 0;
  for (const t of tones) {
    const s = dampedSine(t);
    out.set(s, offset);
    offset += s.length;
  }
  return out;
}

/** Overlap / mix two sample arrays (same length). */
function mix(a, b) {
  const out = new Float32Array(Math.max(a.length, b.length));
  for (let i = 0; i < a.length; i++) out[i] += a[i];
  for (let i = 0; i < b.length; i++) out[i] += b[i];
  return out;
}

/** Apply a short linear fade-in to avoid clicks at sample[0]. */
function fadeIn(samples, fadeSamples = 20) {
  const out = new Float32Array(samples);
  for (let i = 0; i < Math.min(fadeSamples, out.length); i++) {
    out[i] *= i / fadeSamples;
  }
  return out;
}

// ─── Generate all sounds ──────────────────────────────────────────────────────

if (!existsSync(OUT_DIR)) mkdirSync(OUT_DIR, { recursive: true });

// ── 1–10: Tile taps (10 pitch variants, randomly chosen at runtime) ──────────
const TAP_FREQS = [880, 988, 1047, 1175, 1319, 1397, 1568, 1661, 1760, 1976];
TAP_FREQS.forEach((freq, i) => {
  writeWav(`tap_${i + 1}.wav`, fadeIn(dampedSine({ freq, duration: 0.055, amplitude: 0.07, decay: 55 })));
});

// ── 11: Word chip appears in speech bar ──────────────────────────────────────
writeWav('chip_add.wav', fadeIn(sequence([
  { freq: 1047, duration: 0.028, amplitude: 0.06, decay: 70 },
  { freq: 1319, duration: 0.032, amplitude: 0.055, decay: 70 },
])));

// ── 12: Word chip removed from speech bar ─────────────────────────────────────
writeWav('chip_remove.wav', fadeIn(sequence([
  { freq: 880, duration: 0.030, amplitude: 0.06, decay: 65 },
  { freq: 698, duration: 0.035, amplitude: 0.05, decay: 65 },
])));

// ── 13: Navigation forward / screen opens ────────────────────────────────────
writeWav('open.wav', fadeIn(sequence([
  { freq: 784, duration: 0.030, amplitude: 0.065, decay: 60 },
  { freq: 1047, duration: 0.040, amplitude: 0.06, decay: 60 },
])));

// ── 14: Navigation back / screen closes ──────────────────────────────────────
writeWav('close.wav', fadeIn(sequence([
  { freq: 1047, duration: 0.030, amplitude: 0.065, decay: 60 },
  { freq: 784,  duration: 0.040, amplitude: 0.06,  decay: 60 },
])));

// ── 15: Sheet presented (bottom sheet / modal) ────────────────────────────────
writeWav('pop.wav', fadeIn(dampedSine({ freq: 1568, duration: 0.030, amplitude: 0.07, decay: 90 })));

// ── 16: Sheet dismissed ───────────────────────────────────────────────────────
writeWav('dismiss.wav', fadeIn(dampedSine({ freq: 622, duration: 0.045, amplitude: 0.065, decay: 50 })));

// ── 17: TTS / Speak button pressed (sentence starts) ─────────────────────────
writeWav('speak_start.wav', fadeIn(sequence([
  { freq: 784,  duration: 0.025, amplitude: 0.065, decay: 65 },
  { freq: 1047, duration: 0.025, amplitude: 0.060, decay: 65 },
  { freq: 1319, duration: 0.040, amplitude: 0.055, decay: 65 },
])));

// ── 18: TTS stopped ───────────────────────────────────────────────────────────
writeWav('speak_stop.wav', fadeIn(dampedSine({ freq: 523, duration: 0.040, amplitude: 0.06, decay: 55 })));

// ── 19: Edit mode toggled ON ──────────────────────────────────────────────────
writeWav('edit_on.wav', fadeIn(sequence([
  { freq: 880,  duration: 0.025, amplitude: 0.065, decay: 70 },
  { freq: 1175, duration: 0.035, amplitude: 0.06,  decay: 70 },
])));

// ── 20: Edit mode toggled OFF ─────────────────────────────────────────────────
writeWav('edit_off.wav', fadeIn(sequence([
  { freq: 1175, duration: 0.025, amplitude: 0.065, decay: 70 },
  { freq: 880,  duration: 0.035, amplitude: 0.06,  decay: 70 },
])));

// ── 21: Sign in / account loaded ─────────────────────────────────────────────
writeWav('login.wav', fadeIn(sequence([
  { freq: 523,  duration: 0.028, amplitude: 0.060, decay: 55 },
  { freq: 784,  duration: 0.028, amplitude: 0.058, decay: 55 },
  { freq: 1047, duration: 0.050, amplitude: 0.055, decay: 50 },
])));

// ── 22: Sign out ──────────────────────────────────────────────────────────────
writeWav('logout.wav', fadeIn(sequence([
  { freq: 1047, duration: 0.030, amplitude: 0.060, decay: 55 },
  { freq: 784,  duration: 0.030, amplitude: 0.058, decay: 55 },
  { freq: 523,  duration: 0.060, amplitude: 0.050, decay: 45 },
])));

// ── 23: Settings toggle on/off generic ───────────────────────────────────────
writeWav('toggle.wav', fadeIn(dampedSine({ freq: 1175, duration: 0.040, amplitude: 0.06, decay: 75 })));

console.log(`Generated 23 sounds into assets/sounds/`);
