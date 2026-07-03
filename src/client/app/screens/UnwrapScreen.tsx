/** The crown jewel: bow pull → ribbons slide → lid pops → confetti → reveal.
 * One tap, no menus, reward before any ask. */

import { useCallback, useRef, useState } from 'react';
import type { OpenedGift, WrappedParcel } from '../../../shared/types';
import { client } from '../api';
import { Confetti } from '../components/Confetti';
import { ParcelBox, type UnwrapPhase } from '../components/ParcelBox';

type Props = {
  parcel: WrappedParcel;
  bonus: boolean;
  festival: boolean;
  onOpened: (gift: OpenedGift) => void;
  onError: (message: string) => void;
};

const PHASE_MS: Record<Exclude<UnwrapPhase, 0>, number> = { 1: 380, 2: 480, 3: 750 };

export function UnwrapScreen({ parcel, bonus, festival, onOpened, onError }: Props) {
  const [phase, setPhase] = useState<UnwrapPhase>(0);
  const [confetti, setConfetti] = useState(false);
  const busy = useRef(false);

  const unwrap = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;

    // fire the network call and the animation together; both must land
    const giftPromise = client.open(parcel.giftId);
    setPhase(1);
    await new Promise((r) => setTimeout(r, PHASE_MS[1]));
    setPhase(2);
    await new Promise((r) => setTimeout(r, PHASE_MS[2]));
    setPhase(3);
    setConfetti(true);

    try {
      const [{ gift }] = await Promise.all([
        giftPromise,
        new Promise((r) => setTimeout(r, PHASE_MS[3])),
      ]);
      onOpened(gift);
    } catch (error) {
      busy.current = false;
      setPhase(0);
      setConfetti(false);
      onError(error instanceof Error ? error.message : 'The knot won’t budge. Try again?');
    }
  }, [parcel.giftId, onOpened, onError]);

  return (
    <div className="unwrap-stage">
      <span className="postmark">
        Parcel
        <br />
        post
      </span>
      {festival && <div className="festival-badge">🎊 Street Festival today</div>}
      <h1 className="h-display h-xl">
        {bonus ? 'Word travels fast — another parcel!' : 'A stranger sent you this.'}
      </h1>
      <p className="t-soft t-italic">
        {parcel.fromPostOffice
          ? 'Hand-packed at the Post Office.'
          : 'Someone, somewhere on Reddit, made this on purpose.'}
      </p>

      <button
        type="button"
        className={`unwrap-parcel-wrap${phase === 0 ? ' unwrap-idle' : ''}`}
        onClick={() => void unwrap()}
        aria-label="unwrap the parcel"
      >
        <ParcelBox
          box={parcel.box}
          wrap={parcel.wrap}
          ribbon={parcel.ribbon}
          size={170}
          phase={phase}
        />
        {confetti && <Confetti gold={festival} />}
      </button>

      <p className="unwrap-hint">{phase === 0 ? 'tap to unwrap' : '…'}</p>
    </div>
  );
}
