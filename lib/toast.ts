/**
 * lib/toast.ts — Singleton message bus for the global Toast banner.
 *
 * The actual UI lives in `components/Toast.tsx` (mounted once at the
 * root layout). Any code anywhere can fire a toast without touching
 * React context:
 *
 *   import { toast } from '@/lib/toast';
 *   toast.success('Saved');
 *   toast.error('Could not connect');
 *   toast.info('Reset link sent', { duration: 3500 });
 *
 * Falls back to a queued event if the banner host hasn't mounted yet.
 */

export type ToastVariant = 'success' | 'error' | 'info' | 'warning';

export interface ToastOptions {
  /** Auto-dismiss in ms. Default: 3000 (3500 for error). 0 = sticky. */
  duration?: number;
  /** Optional supporting description shown under the title. */
  description?: string;
  /** Optional action button shown in the toast. */
  action?: { label: string; onPress: () => void };
}

export interface ToastPayload extends ToastOptions {
  id:      string;
  variant: ToastVariant;
  title:   string;
}

type Listener = (toast: ToastPayload) => void;

class ToastBus {
  private listeners = new Set<Listener>();
  private pending:    ToastPayload[] = [];

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    // Flush any messages queued before the host mounted.
    for (const p of this.pending) fn(p);
    this.pending = [];
    return () => { this.listeners.delete(fn); };
  }

  private push(variant: ToastVariant, title: string, opts?: ToastOptions): void {
    const payload: ToastPayload = {
      id:      `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      variant,
      title,
      description: opts?.description,
      duration:    opts?.duration ?? (variant === 'error' ? 3500 : 3000),
      action:      opts?.action,
    };
    if (this.listeners.size === 0) this.pending.push(payload);
    else this.listeners.forEach((l) => l(payload));
  }

  success(title: string, opts?: ToastOptions): void { this.push('success', title, opts); }
  error  (title: string, opts?: ToastOptions): void { this.push('error',   title, opts); }
  info   (title: string, opts?: ToastOptions): void { this.push('info',    title, opts); }
  warning(title: string, opts?: ToastOptions): void { this.push('warning', title, opts); }
}

export const toast = new ToastBus();
