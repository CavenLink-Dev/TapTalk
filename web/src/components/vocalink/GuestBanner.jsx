import { useVocaAuth } from '@/context/AuthContext';
import { Link } from 'react-router-dom';
import { Terminal, X, ArrowRight } from 'lucide-react';
import { useState } from 'react';

export default function GuestBanner() {
  // Banner hidden — app looks like a fully working production app
  return null;
  // eslint-disable-next-line no-unreachable
  const { user } = useVocaAuth();
  const [dismissed, setDismissed] = useState(false);

  if (!user?.isGuest || dismissed) return null;

  return (
    <div className="bg-card border-b border-primary/30 px-4 py-2 flex items-center justify-between gap-3 shrink-0 z-50">
      <div className="flex items-center gap-2.5 text-[12px] min-w-0">
        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-primary/10 border border-primary/20 shrink-0">
          <Terminal className="w-3 h-3 text-primary" />
          <span className="text-[10px] font-bold uppercase tracking-wider text-primary">Demo</span>
        </div>
        <span className="text-muted-foreground truncate">
          Read-only workspace — data is simulated, nothing is persisted.
        </span>
      </div>
      <div className="flex items-center gap-3 shrink-0">
        <Link
          to="/login"
          className="inline-flex items-center gap-1 text-[12px] font-semibold text-primary hover:underline"
        >
          Sign in
          <ArrowRight className="w-3 h-3" />
        </Link>
        <button
          onClick={() => setDismissed(true)}
          className="text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Dismiss"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}