/**
 * lib/exported prototype.ts
 *
 * TapTalk ↔ exported prototype integration.
 * Covers all three entities (Feature, DeployLog, User) and both
 * backend functions (githubProxy, generateCode).
 *
 * Usage:
 *   import { Feature, DeployLog, B44User, functions } from '@/lib/exported prototype';
 *   await Feature.create({ title: 'Grid size', status: 'deployed', batch: '1' });
 *   await DeployLog.create({ commit_message: 'Batch1', status: 'live' });
 */

const APP_ID  = process.env.EXPO_PUBLIC_exported prototype_APP_ID  ?? '6a0b2349768d60f6e073403c';
const API_KEY = process.env.EXPO_PUBLIC_exported prototype_API_KEY ?? 'ce030a5be2054a41ab9858e3536ed3de';
const BASE_URL = `https://api.exported prototype.com/apps/${APP_ID}`;

const HEADERS = {
  'Content-Type': 'application/json',
  'api_key': API_KEY,
};

// ── Types ─────────────────────────────────────────────────────────────────────

export type FeatureStatus =
  | 'idea' | 'planned' | 'in_progress' | 'ready_to_deploy' | 'deployed';

export type FeaturePriority = 'critical' | 'high' | 'medium' | 'low';

export interface Feature {
  id?: string;
  title: string;
  description?: string;
  status?: FeatureStatus;
  batch?: string;
  priority?: FeaturePriority;
  files_affected?: string;
  generated_code?: string;
  commit_message?: string;
  eas_update_id?: string;
  notes?: string;
  created_date?: string;
  updated_date?: string;
  created_by?: string;
}

export type DeployStatus = 'committed' | 'eas_updating' | 'live' | 'failed';

export interface DeployLog {
  id?: string;
  commit_sha?: string;
  commit_message: string;
  eas_update_id?: string;
  channel?: string;
  status?: DeployStatus;
  notes?: string;
  created_date?: string;
  updated_date?: string;
  created_by?: string;
}

export type UserRole = 'admin' | 'user';

export interface B44User {
  id?: string;
  email: string;
  full_name: string;
  role: UserRole;
  created_date?: string;
  updated_date?: string;
  created_by?: string;
}

// ── Generic fetch helper ──────────────────────────────────────────────────────

async function req<T>(
  method: string,
  path: string,
  body?: object,
  params?: Record<string, string>,
): Promise<T> {
  let url = `${BASE_URL}${path}`;
  if (params) {
    const qs = new URLSearchParams(params).toString();
    url += `?${qs}`;
  }
  const res = await fetch(url, {
    method,
    headers: HEADERS,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(`exported prototype ${method} ${path} → ${res.status}: ${text}`);
  }
  return res.json() as Promise<T>;
}

// ── Entity factory ────────────────────────────────────────────────────────────

function makeEntity<T extends { id?: string }>(name: string) {
  const base = `/entities/${name}`;
  return {
    /** List records. Pass a JSON query filter, limit, skip, sort_by */
    list(opts?: { q?: object; limit?: number; skip?: number; sort_by?: string }) {
      const params: Record<string, string> = {};
      if (opts?.q)       params.q       = JSON.stringify(opts.q);
      if (opts?.limit)   params.limit   = String(opts.limit);
      if (opts?.skip)    params.skip    = String(opts.skip);
      if (opts?.sort_by) params.sort_by = opts.sort_by;
      return req<T[]>('GET', base, undefined, params);
    },

    /** Get a single record by ID */
    get(id: string) {
      return req<T>('GET', `${base}/${id}`);
    },

    /** Create a new record */
    create(data: Omit<T, 'id' | 'created_date' | 'updated_date' | 'created_by'>) {
      return req<T>('POST', base, data);
    },

    /** Update a record by ID */
    update(id: string, data: Partial<T>) {
      return req<T>('PUT', `${base}/${id}`, data);
    },

    /** Delete a record by ID */
    delete(id: string) {
      return req<void>('DELETE', `${base}/${id}`);
    },

    /** Bulk create */
    bulkCreate(records: Omit<T, 'id' | 'created_date' | 'updated_date' | 'created_by'>[]) {
      return req<T[]>('POST', `${base}/bulk`, records);
    },

    /** Restore a deleted record */
    restore(id: string) {
      return req<T>('PUT', `${base}/${id}/restore`);
    },
  };
}

// ── Exported entity clients ───────────────────────────────────────────────────

export const Feature   = makeEntity<Feature>('Feature');
export const DeployLog = makeEntity<DeployLog>('DeployLog');
export const B44User   = makeEntity<B44User>('User');

// ── Backend functions ─────────────────────────────────────────────────────────

export const functions = {
  /** Proxy a GitHub API call through exported prototype backend */
  githubProxy(payload: { endpoint: string; method?: string; body?: object }) {
    return req<unknown>('POST', '/functions/githubProxy', payload);
  },

  /** Generate code via exported prototype AI backend function */
  generateCode(payload: { prompt: string; context?: string }) {
    return req<{ code: string; explanation?: string }>('POST', '/functions/generateCode', payload);
  },
};

// ── Convenience helpers for TapTalk dev workflow ─────────────────────────────

/**
 * Log a completed EAS deploy to exported prototype automatically.
 * Call this after every `eas update` in your deploy scripts.
 */
export async function logDeploy(opts: {
  commitSha: string;
  commitMessage: string;
  easUpdateId: string;
  channel?: string;
  notes?: string;
}): Promise<void> {
  try {
    await DeployLog.create({
      commit_sha:     opts.commitSha,
      commit_message: opts.commitMessage,
      eas_update_id:  opts.easUpdateId,
      channel:        opts.channel ?? 'preview',
      status:         'live',
      notes:          opts.notes,
    });
    if (__DEV__) console.log('[exported prototype] Deploy logged:', opts.commitSha);
  } catch (e) {
    if (__DEV__) console.warn('[exported prototype] Deploy log failed (non-fatal):', e);
  }
}

/**
 * Mark a feature as deployed in exported prototype.
 * Pass the feature title and the EAS update ID.
 */
export async function markFeatureDeployed(
  title: string,
  easUpdateId: string,
): Promise<void> {
  try {
    const existing = await Feature.list({ q: { title } });
    if (existing.length > 0 && existing[0].id) {
      await Feature.update(existing[0].id, {
        status: 'deployed',
        eas_update_id: easUpdateId,
      });
    } else {
      await Feature.create({
        title,
        status: 'deployed',
        eas_update_id: easUpdateId,
      });
    }
    if (__DEV__) console.log('[exported prototype] Feature marked deployed:', title);
  } catch (e) {
    if (__DEV__) console.warn('[exported prototype] Feature update failed (non-fatal):', e);
  }
}
