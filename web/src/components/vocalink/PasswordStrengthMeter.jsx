/**
 * PasswordStrengthMeter — iOS-style animated strength bar.
 * 0 → empty · 1 → Weak (systemRed) · 2 → Fair (systemOrange) · 3 → Good (systemYellow) · 4 → Strong (systemGreen)
 */
import { useMemo } from 'react';

const COLORS = {
  0: 'rgba(118,118,128,0.30)',
  1: '#FF453A', // systemRed
  2: '#FF9F0A', // systemOrange
  3: '#FFD60A', // systemYellow
  4: '#30D158', // systemGreen
};
const LABELS = { 0: '', 1: 'Weak', 2: 'Fair', 3: 'Good', 4: 'Strong' };

function scorePassword(pw) {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 8)  score++;
  if (pw.length >= 12) score++;
  if (/\d/.test(pw) && /[a-zA-Z]/.test(pw)) score++;
  if (/[!@#$%^&*(),.?":{}|<>]/.test(pw)) score++;
  return Math.min(score, 4);
}

export default function PasswordStrengthMeter({ password }) {
  const score = useMemo(() => scorePassword(password), [password]);
  const color = COLORS[score];
  const label = LABELS[score];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: -4 }}>
      <div
        style={{
          display: 'flex',
          gap: 4,
          height: 3,
        }}
        aria-label={`Password strength: ${label || 'empty'}`}
      >
        {[1, 2, 3, 4].map((i) => {
          const filled = score >= i;
          return (
            <div
              key={i}
              style={{
                flex: 1,
                borderRadius: 999,
                background: filled ? color : 'rgba(118,118,128,0.10)',
                boxShadow: filled ? `0 0 6px ${color}55` : 'none',
                transition:
                  'background-color 280ms cubic-bezier(0.32,0.72,0,1), box-shadow 280ms cubic-bezier(0.32,0.72,0,1)',
              }}
            />
          );
        })}
      </div>
      {label && (
        <span
          style={{
            fontSize: 12,
            fontWeight: 600,
            color,
            letterSpacing: '-0.003em',
            transition: 'color 200ms cubic-bezier(0.32,0.72,0,1)',
          }}
        >
          {label} password
        </span>
      )}
    </div>
  );
}