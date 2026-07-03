/** A one-shot CSS confetti burst. Pieces get random trajectories via CSS custom
 * properties; the whole thing removes itself after the animation. */

import { useEffect, useMemo, useState, type CSSProperties } from 'react';

const COLORS = ['#c96f7b', '#e2a53f', '#8a9b6e', '#3d5a80', '#a58ec4', '#c1443c'];
const GOLD_COLORS = ['#c9a227', '#f2cc8f', '#e2a53f', '#fff3d0', '#b57f22', '#f4cf7d'];
const PIECES = 26;

export function Confetti({ gold = false }: { gold?: boolean }) {
  const [gone, setGone] = useState(false);

  const pieces = useMemo(
    () =>
      Array.from({ length: PIECES }, (_, i) => {
        const palette = gold ? GOLD_COLORS : COLORS;
        const angle = (i / PIECES) * Math.PI * 2 + Math.random() * 0.5;
        const dist = 70 + Math.random() * 110;
        return {
          id: i,
          color: palette[i % palette.length]!,
          cx: `${Math.cos(angle) * dist}px`,
          cy: `${Math.sin(angle) * dist - 60}px`,
          cr: `${Math.round(Math.random() * 540 - 270)}deg`,
          delay: `${Math.random() * 0.12}s`,
        };
      }),
    [gold]
  );

  useEffect(() => {
    const t = setTimeout(() => setGone(true), 1800);
    return () => clearTimeout(t);
  }, []);

  if (gone) return null;
  return (
    <div className="confetti-burst" aria-hidden="true">
      {pieces.map((p) => (
        <i
          key={p.id}
          style={
            {
              background: p.color,
              animationDelay: p.delay,
              '--cx': p.cx,
              '--cy': p.cy,
              '--cr': p.cr,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
