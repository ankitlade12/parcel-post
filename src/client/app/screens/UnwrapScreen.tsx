/** The crown jewel: press to shake the parcel (does it rattle?), release to unwrap —
 * bow pull → ribbons slide → lid pops → confetti. One gesture, no menus, reward
 * before any ask. */

import { useCallback, useRef, useState } from 'react';
import type { OpenedGift, WrappedParcel } from '../../../shared/types';
import { client } from '../api';
import { Confetti } from '../components/Confetti';
import { ParcelBox, type UnwrapPhase } from '../components/ParcelBox';
import { chime, rattle, rustle } from '../sfx';

type Props = {
  parcel: WrappedParcel;
  bonus: boolean;
  festival: boolean;
  recap: { parcelsSince: number } | null;
  onOpened: (gift: OpenedGift) => void;
  onError: (message: string) => void;
};

const PHASE_MS: Record<Exclude<UnwrapPhase, 0>, number> = { 1: 380, 2: 480, 3: 750 };
const SHAKE_AFTER_MS = 240;

export function UnwrapScreen({ parcel, bonus, festival, recap, onOpened, onError }: Props) {
  const [phase, setPhase] = useState<UnwrapPhase>(0);
  const [confetti, setConfetti] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [shakeHint, setShakeHint] = useState(false);
  const busy = useRef(false);
  const holdTimer = useRef<number | null>(null);
  const rattleTimer = useRef<number | null>(null);

  const stopShake = useCallback(() => {
    if (holdTimer.current !== null) window.clearTimeout(holdTimer.current);
    if (rattleTimer.current !== null) window.clearInterval(rattleTimer.current);
    holdTimer.current = null;
    rattleTimer.current = null;
    setShaking(false);
  }, []);

  const unwrap = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    stopShake();

    // fire the network call and the animation together; both must land
    const giftPromise = client.open(parcel.giftId);
    rustle(260);
    setPhase(1);
    await new Promise((r) => setTimeout(r, PHASE_MS[1]));
    rustle(340);
    setPhase(2);
    await new Promise((r) => setTimeout(r, PHASE_MS[2]));
    rustle(200);
    setPhase(3);
    setConfetti(true);
    chime();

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
  }, [parcel.giftId, onOpened, onError, stopShake]);

  /** Press-and-hold shakes the parcel like any curious human would; releasing
   * unwraps. A quick tap skips straight to the unwrap. */
  const onPress = useCallback(() => {
    if (busy.current) return;
    holdTimer.current = window.setTimeout(() => {
      setShaking(true);
      setShakeHint(true);
      if (parcel.rattles) {
        rattle();
        rattleTimer.current = window.setInterval(rattle, 300);
      } else {
        rustle(160);
      }
    }, SHAKE_AFTER_MS);
  }, [parcel.rattles]);

  const onRelease = useCallback(() => {
    if (busy.current) return;
    void unwrap();
  }, [unwrap]);

  const hint = (() => {
    if (phase !== 0) return '…';
    if (!shakeHint) return 'tap to unwrap · hold to shake';
    return parcel.rattles ? 'something rattles inside…' : 'soft and quiet. paper, maybe?';
  })();

  return (
    <div className="unwrap-stage">
      <span className="postmark">
        Parcel
        <br />
        post
      </span>
      {festival && <div className="festival-badge">🎊 Street Festival today</div>}
      {recap && recap.parcelsSince > 0 && (
        <p className="t-faint">
          While you were away, {recap.parcelsSince}{' '}
          {recap.parcelsSince === 1 ? 'parcel' : 'parcels'} crossed the street.
        </p>
      )}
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
        className={`unwrap-parcel-wrap${phase === 0 && !shaking ? ' unwrap-idle' : ''}`}
        onPointerDown={onPress}
        onPointerUp={onRelease}
        onPointerLeave={stopShake}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') void unwrap();
        }}
        aria-label="unwrap the parcel (hold to shake it first)"
      >
        <span className={shaking ? 'pbox-shaking' : undefined} style={{ display: 'inline-block' }}>
          <ParcelBox
            box={parcel.box}
            wrap={parcel.wrap}
            ribbon={parcel.ribbon}
            materialId={parcel.materialId}
            size={170}
            phase={phase}
            postmarkDay={parcel.postmarkDay}
            tag="for you"
          />
        </span>
        {confetti && <Confetti gold={festival} />}
      </button>

      <p className="unwrap-hint">{hint}</p>
    </div>
  );
}
