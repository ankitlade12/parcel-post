/** The Phaser minigame host. Phaser lives in a lazy chunk that only loads here, so
 * the doormat and unwrap stay instant. Skipping is honest: base materials, no
 * trinket — playing is always strictly better. */

import { useEffect, useRef, useState } from 'react';
import { MATERIAL_BY_ID } from '../../../shared/catalog';
import type { GatherHaul } from '../../../shared/types';
import { client } from '../api';
import { MaterialMark } from '../components/MaterialMark';

type Props = {
  materialIds: string[];
  canSkip: boolean;
  festival: boolean;
  onDone: (haul: GatherHaul) => void;
  onError: (message: string) => void;
};

export type GatherResult = {
  caught: Record<string, number>;
  score: number;
  trinketCaught: boolean;
};

export function GatherScreen({ materialIds, canSkip, festival, onDone, onError }: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<'loading' | 'playing' | 'reporting'>('loading');
  const [hintGone, setHintGone] = useState(false);
  const [muted, setMuted] = useState(false);
  const submitted = useRef(false);
  const handleRef = useRef<{ setMuted: (m: boolean) => void } | null>(null);

  const submit = async (result: GatherResult, skipped: boolean) => {
    if (submitted.current) return;
    submitted.current = true;
    setPhase('reporting');
    try {
      const { haul } = await client.gather({
        caught: result.caught,
        skipped,
        score: result.score,
        trinketCaught: result.trinketCaught,
      });
      onDone(haul);
    } catch (error) {
      submitted.current = false;
      onError(error instanceof Error ? error.message : 'The basket tipped over — try again.');
      setPhase('playing');
    }
  };

  useEffect(() => {
    let disposed = false;
    let dispose: (() => void) | undefined;

    void (async () => {
      const { mountGatherGame } = await import('../phaser/gather');
      if (disposed || !stageRef.current) return;
      const handle = mountGatherGame(
        stageRef.current,
        materialIds,
        (result) => {
          void submit(result, false);
        },
        { festival }
      );
      dispose = handle.dispose;
      handleRef.current = handle;
      setPhase('playing');
      setTimeout(() => setHintGone(true), 3200);
    })();

    return () => {
      disposed = true;
      dispose?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleMute = () => {
    setMuted((prev) => {
      handleRef.current?.setMuted(!prev);
      return !prev;
    });
  };

  const chips = materialIds.map((id) => MATERIAL_BY_ID.get(id)).filter(Boolean);

  return (
    <div className="gather-wrap">
      <div className="gather-head">
        <div>
          <h1 className="h-display h-lg">
            {festival ? '🎊 Festival in the meadow' : 'Gather today’s materials'}
          </h1>
          <div className="chip-row" style={{ marginTop: 6 }}>
            {chips.map((m) => (
              <span key={m!.id} className="mat-chip">
                <MaterialMark id={m!.id} size={12} /> {m!.name}
              </span>
            ))}
            {festival && <span className="mat-chip">⭐ golden trinkets fall easier</span>}
          </div>
        </div>
      </div>

      <div ref={stageRef} className="gather-stage">
        {phase === 'loading' && (
          <div className="center-stage">
            <div className="spinner" />
            <p className="t-soft">Walking to the meadow…</p>
          </div>
        )}
        {phase === 'playing' && !hintGone && (
          <p className="gather-overlay-hint">
            Tap the falling materials · chain 5 for a Postal Sweep
          </p>
        )}
        {phase === 'playing' && (
          <button
            type="button"
            className="mute-btn"
            aria-label={muted ? 'unmute sound' : 'mute sound'}
            onClick={toggleMute}
          >
            {muted ? '🔇' : '🔊'}
          </button>
        )}
      </div>

      {canSkip && phase === 'playing' && (
        <div style={{ padding: '0 16px 14px' }}>
          <button
            type="button"
            className="btn btn-quiet btn-block"
            onClick={() =>
              void submit({ caught: {}, score: 0, trinketCaught: false }, true)
            }
          >
            Skip today (base materials, no trinket)
          </button>
        </div>
      )}
    </div>
  );
}
