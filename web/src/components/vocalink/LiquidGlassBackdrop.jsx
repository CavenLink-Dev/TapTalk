/**
 * LiquidGlassBackdrop
 * ──────────────────────────────────────────────────────────────────────────────
 * Apple HIG "Liquid Glass" backdrop:
 *   • Vivid multi-color orb field — drifts on independent spring orbits
 *   • Heavy dark frosted overlay (~.thickMaterial) so foreground content reads
 *   • Subtle film-grain noise layer for that premium iOS depth
 *   • Top + bottom luminance gradients so text never floats on a hot spot
 *
 * Respects `prefers-reduced-motion`.
 */
import { useEffect, useRef } from 'react';

// Vivid system-style accents (iOS systemColor palette)
const ORBS = [
  { x: '8%',   y: '10%', size: 360, color: '#0A84FF', hue: 'blue'    },   // systemBlue
  { x: '72%',  y: '4%',  size: 300, color: '#BF5AF2', hue: 'purple'  },   // systemPurple
  { x: '88%',  y: '34%', size: 240, color: '#FF375F', hue: 'pink'    },   // systemPink
  { x: '-6%',  y: '48%', size: 380, color: '#30D158', hue: 'green'   },   // systemGreen
  { x: '58%',  y: '58%', size: 280, color: '#FF9F0A', hue: 'orange'  },   // systemOrange
  { x: '18%',  y: '78%', size: 320, color: '#64D2FF', hue: 'cyan'    },   // systemCyan
  { x: '82%',  y: '82%', size: 260, color: '#5E5CE6', hue: 'indigo'  },   // systemIndigo
  { x: '40%',  y: '32%', size: 220, color: '#FF453A', hue: 'red'     },   // systemRed
];

function Orb({ x, y, size, color, seed }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let frame;
    const start = performance.now() - seed * 1000;

    // Each orb drifts on a unique Lissajous-style path — gives natural,
    // never-quite-repeating motion. Periods sized for slow, calm motion.
    const periodX = 14000 + seed * 1700;
    const periodY = 17000 + seed * 1300;
    const ampX    = 60 + seed * 8;
    const ampY    = 50 + seed * 6;
    const periodS = 9000  + seed * 600;

    const tick = (now) => {
      const t = now - start;
      const dx = Math.sin((t / periodX) * Math.PI * 2) * ampX;
      const dy = Math.cos((t / periodY) * Math.PI * 2) * ampY;
      const s  = 1 + Math.sin((t / periodS) * Math.PI * 2) * 0.06;
      el.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${s})`;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [seed]);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      style={{
        position: 'absolute',
        left: x, top: y,
        width: size, height: size,
        borderRadius: '50%',
        background: `radial-gradient(circle at 30% 30%, ${color}, ${color}00 70%)`,
        filter: 'blur(80px)',
        opacity: 0.85,
        willChange: 'transform',
        pointerEvents: 'none',
      }}
    />
  );
}

export default function LiquidGlassBackdrop({ intensity = 'strong' }) {
  // "strong" = darker overlay (auth/welcome). "soft" = lighter (in-app).
  const overlayAlpha = intensity === 'strong' ? 0.55 : 0.32;

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        // pure black canvas behind orbs — like OLED iOS dark mode
        background: '#000',
      }}
    >
      {/* Color orb field */}
      <div style={{ position: 'absolute', inset: 0 }}>
        {ORBS.map((o, i) => (
          <Orb key={i} {...o} seed={i} />
        ))}
      </div>

      {/* Heavy frosted dark glass overlay — this is what makes the orbs
          "behind glass". Backdrop-filter on the *content* card adds the
          second pass of blur for true depth. */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `rgba(0,0,0,${overlayAlpha})`,
          backdropFilter: 'blur(40px) saturate(160%)',
          WebkitBackdropFilter: 'blur(40px) saturate(160%)',
        }}
      />

      {/* Top luminance gradient — keeps status bar / large title legible */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(to bottom, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 70%, rgba(0,0,0,0.55) 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Subtle film grain — adds the iOS "frosted" tactility */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0.08,
          mixBlendMode: 'overlay',
          pointerEvents: 'none',
          backgroundImage:
            'url("data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22200%22 height=%22200%22><filter id=%22n%22><feTurbulence type=%22fractalNoise%22 baseFrequency=%220.9%22 numOctaves=%222%22 stitchTiles=%22stitch%22/></filter><rect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23n)%22/></svg>")',
        }}
      />
    </div>
  );
}