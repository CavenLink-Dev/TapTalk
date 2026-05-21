/**
 * PageTransition — wraps any page content with a subtle fade + rise on mount.
 * Designed to feel native: short, spring-eased, respects reduced motion.
 *
 * Drop it inside <Layout> at the page root.
 */
import { useLocation } from 'react-router-dom';

export default function PageTransition({ children, className = '' }) {
  const location = useLocation();
  return (
    <div
      key={location.pathname}
      className={className}
      style={{
        animation:
          'page-rise 380ms cubic-bezier(0.32, 0.72, 0, 1) both',
        willChange: 'transform, opacity',
      }}
    >
      {children}
      <style>{`
        @keyframes page-rise {
          0%   { opacity: 0; transform: translate3d(0, 8px, 0); }
          100% { opacity: 1; transform: translate3d(0, 0,    0); }
        }
        @media (prefers-reduced-motion: reduce) {
          [style*="page-rise"] {
            animation: none !important;
            opacity: 1 !important;
            transform: none !important;
          }
        }
      `}</style>
    </div>
  );
}