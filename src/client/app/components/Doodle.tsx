/** Doodle rendering + editing on the shared 32×32 indexed-palette codec. */

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import {
  BLANK,
  DOODLE_PALETTE,
  DOODLE_SIZE,
  decodeDoodle,
  emptyDoodle,
} from '../../../shared/doodle';

function paintCells(canvas: HTMLCanvasElement, cells: readonly number[], cellPx: number): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < DOODLE_SIZE; y++) {
    for (let x = 0; x < DOODLE_SIZE; x++) {
      const cell = cells[y * DOODLE_SIZE + x]!;
      if (cell === BLANK) continue;
      ctx.fillStyle = DOODLE_PALETTE[cell]!;
      ctx.fillRect(x * cellPx, y * cellPx, cellPx, cellPx);
    }
  }
}

export function DoodleView({ encoded, px = 4 }: { encoded: string; px?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cells = useMemo(() => {
    try {
      return decodeDoodle(encoded);
    } catch {
      return null;
    }
  }, [encoded]);

  useEffect(() => {
    if (canvasRef.current && cells) paintCells(canvasRef.current, cells, px);
  }, [cells, px]);

  if (!cells) return null;
  return (
    <div className="doodle-frame">
      <canvas
        ref={canvasRef}
        width={DOODLE_SIZE * px}
        height={DOODLE_SIZE * px}
        aria-label="a small doodle drawn by the sender"
      />
    </div>
  );
}

const EDIT_PX = 9;

export function DoodleEditor({
  cells,
  onChange,
}: {
  cells: number[];
  onChange: (cells: number[]) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [color, setColor] = useState(2); // start with berry red
  const drawing = useRef(false);
  // draft lives in a ref during a stroke; committed to state on pointer-up
  const draft = useRef<number[]>(cells);

  useEffect(() => {
    draft.current = [...cells];
    if (canvasRef.current) paintCells(canvasRef.current, cells, EDIT_PX);
  }, [cells]);

  const applyPoint = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor(((clientX - rect.left) / rect.width) * DOODLE_SIZE);
    const y = Math.floor(((clientY - rect.top) / rect.height) * DOODLE_SIZE);
    if (x < 0 || x >= DOODLE_SIZE || y < 0 || y >= DOODLE_SIZE) return;
    const idx = y * DOODLE_SIZE + x;
    const value = colorRef.current;
    if (draft.current[idx] === value) return;
    draft.current[idx] = value;
    paintCells(canvas, draft.current, EDIT_PX);
  }, []);

  // keep the active color in a ref so pointermove doesn't re-bind
  const colorRef = useRef(color);
  colorRef.current = color;

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    drawing.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    applyPoint(e.clientX, e.clientY);
  };

  const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (drawing.current) applyPoint(e.clientX, e.clientY);
  };

  const endStroke = () => {
    if (!drawing.current) return;
    drawing.current = false;
    onChange([...draft.current]);
  };

  return (
    <div className="doodle-editor">
      <canvas
        ref={canvasRef}
        className="doodle-canvas"
        width={DOODLE_SIZE * EDIT_PX}
        height={DOODLE_SIZE * EDIT_PX}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endStroke}
        onPointerLeave={endStroke}
        aria-label="doodle canvas — draw with your finger or mouse"
      />
      <div className="palette-row" role="radiogroup" aria-label="doodle colors">
        {DOODLE_PALETTE.map((hex, i) => (
          <button
            key={hex}
            type="button"
            role="radio"
            aria-checked={color === i}
            aria-label={`color ${i + 1}`}
            className={`pal-swatch${color === i ? ' is-picked' : ''}`}
            style={{ background: hex }}
            onClick={() => setColor(i)}
          />
        ))}
        <button
          type="button"
          role="radio"
          aria-checked={color === BLANK}
          aria-label="eraser"
          className={`pal-swatch pal-eraser${color === BLANK ? ' is-picked' : ''}`}
          onClick={() => setColor(BLANK)}
        />
      </div>
      <button type="button" className="linklike" onClick={() => onChange(emptyDoodle())}>
        clear doodle
      </button>
    </div>
  );
}
