// Evidence Collection (NDIS) — local-first capture of photos and notes
// participants and caregivers use to document goal progress for plan reviews.
//
// Persistence: AsyncStorage (key `evidence.v1`).
// Photo files are copied into the documents directory so they survive
// across image-picker cache evictions.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { File, Paths } from 'expo-file-system';

const KEY = 'evidence.v1';

export type EvidenceKind = 'photo' | 'note' | 'story';

export interface EvidenceItem {
  id: string;
  kind: EvidenceKind;
  title: string;
  description?: string;
  // For photos: file URI inside app documents dir.
  fileUri?: string;
  // Optional NDIS goal tag (free text).
  goalTag?: string;
  createdAt: string; // ISO
}

export function makeEvidenceId(): string {
  return 'ev_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
}

export async function listEvidence(): Promise<EvidenceItem[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as EvidenceItem[];
    if (!Array.isArray(arr)) return [];
    return arr.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  } catch {
    return [];
  }
}

async function writeAll(items: EvidenceItem[]): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(items));
}

export async function saveEvidence(item: EvidenceItem): Promise<void> {
  const items = await listEvidence();
  const idx = items.findIndex((x) => x.id === item.id);
  if (idx >= 0) items[idx] = item; else items.unshift(item);
  await writeAll(items);
}

export async function deleteEvidence(id: string): Promise<void> {
  const items = await listEvidence();
  const target = items.find((x) => x.id === id);
  const next = items.filter((x) => x.id !== id);
  await writeAll(next);
  // Best-effort file cleanup for photo evidence.
  if (target?.fileUri) {
    try {
      const f = new File(target.fileUri);
      if (f.exists) f.delete();
    } catch {
      // ignore — file may already be gone
    }
  }
}

// Copy a transient image-picker URI into the documents dir so it
// survives picker-cache cleanup and reinstall-safe relative resolution.
export async function persistPhotoAsset(sourceUri: string, id: string): Promise<string> {
  const safeId = id.replace(/[^a-zA-Z0-9_-]/g, '');
  const dest = new File(Paths.document, 'evidence_' + safeId + '.jpg');
  const src = new File(sourceUri);
  if (dest.exists) dest.delete();
  src.copy(dest);
  return dest.uri;
}
