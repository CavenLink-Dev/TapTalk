/**
 * lib/errors.ts — narrow `unknown` thrown values to readable error info.
 *
 * Replaces the `catch (e: any)` anti-pattern. Use:
 *   } catch (e) {
 *     toast.error('Could not save', { description: errorMessage(e) });
 *   }
 *
 * Supabase errors carry { message, code }; standard Error has { message };
 * thrown strings / unknown shapes fall back to a generic copy. This keeps
 * `strict: true` happy without sprinkling `any` through the app.
 */

interface ErrorLike {
  message?: unknown;
  code?: unknown;
}

/** Extract a user-facing message from any thrown value. */
export function errorMessage(err: unknown, fallback = 'Please try again.'): string {
  if (err instanceof Error) return err.message || fallback;
  if (typeof err === 'string') return err || fallback;
  if (err && typeof err === 'object') {
    const m = (err as ErrorLike).message;
    if (typeof m === 'string' && m.length > 0) return m;
  }
  return fallback;
}

/** Extract a code (e.g. Postgres '42P01') from any thrown value, or null. */
export function errorCode(err: unknown): string | null {
  if (err && typeof err === 'object') {
    const c = (err as ErrorLike).code;
    if (typeof c === 'string') return c;
  }
  return null;
}

/** Coerce any thrown value into a proper Error instance. */
export function toError(err: unknown): Error {
  if (err instanceof Error) return err;
  return new Error(errorMessage(err, 'Unknown error'));
}
