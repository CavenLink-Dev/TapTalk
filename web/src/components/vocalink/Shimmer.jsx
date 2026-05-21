/**
 * Shimmer — animated skeleton placeholder with iOS-style sheen sweep.
 * Use <Shimmer className="h-20 w-full rounded-2xl" /> for any shape.
 *
 * SkeletonCard — pre-built shimmer card for list rows (avatar + 2 text lines).
 */

export default function Shimmer({ className = '', style = {} }) {
  return (
    <div
      className={className}
      style={{
        position: 'relative',
        overflow: 'hidden',
        background: 'hsl(var(--muted))',
        ...style,
      }}
    >
      <div
        aria-hidden
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(90deg, transparent 0%, hsl(var(--card-elevated) / 0.6) 50%, transparent 100%)',
          backgroundSize: '200% 100%',
          animation: 'shimmer-sweep 1.4s ease-in-out infinite',
        }}
      />
      <style>{`
        @keyframes shimmer-sweep {
          0%   { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
      `}</style>
    </div>
  );
}

export function SkeletonCard({ lines = 2 }) {
  return (
    <div className="ios-card p-4 flex items-center gap-3">
      <Shimmer className="w-12 h-12 rounded-2xl shrink-0" />
      <div className="flex-1 space-y-2">
        <Shimmer className="h-3.5 rounded w-1/2" />
        {lines > 1 && <Shimmer className="h-3 rounded w-1/3" />}
      </div>
    </div>
  );
}

export function SkeletonHero() {
  return <Shimmer className="rounded-3xl h-44 w-full" />;
}