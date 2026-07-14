/** The parcel flies into the night. The hook is spoken here, in-game, at the moment
 * of maximum warmth — and this is also the one (skippable) ask: push notifications. */

import { useMemo, useState } from 'react';
import { showShareSheet } from '@devvit/web/client';
import type { GiftContents, SendResponse } from '../../../shared/types';
import { client } from '../api';
import { ParcelBox } from '../components/ParcelBox';

type Props = {
  result: SendResponse;
  contents: GiftContents;
  notifOptIn: boolean | null;
  onDone: () => void;
};

export function SendOffScreen({ result, contents, notifOptIn, onDone }: Props) {
  const [notifAnswered, setNotifAnswered] = useState(notifOptIn !== null);
  const [notifBusy, setNotifBusy] = useState(false);

  const stars = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        id: i,
        left: `${(i * 37 + 13) % 100}%`,
        top: `${(i * 53 + 7) % 72}%`,
        delay: `${(i % 7) * 0.4}s`,
      })),
    []
  );

  const answerNotifications = async (optIn: boolean) => {
    if (notifBusy) return;
    setNotifBusy(true);
    try {
      await client.notifications(optIn);
    } catch {
      // best-effort — the mailbox still shows reactions either way
    }
    setNotifAnswered(true);
    setNotifBusy(false);
  };

  return (
    <div className="sendoff-stage">
      <div className="sendoff-stars" aria-hidden="true">
        {stars.map((s) => (
          <i key={s.id} style={{ left: s.left, top: s.top, animationDelay: s.delay }} />
        ))}
      </div>

      <div className="fly-parcel">
        <ParcelBox
          box={contents.box}
          wrap={contents.wrap}
          ribbon={contents.ribbon}
          materialId={contents.materialId}
          trinketId={contents.trinketId}
          size={120}
        />
      </div>

      <div className="sendoff-copy">
        <h1 className="h-display h-xl">Off it goes.</h1>
        <p className="hook-line">
          It will land on a stranger’s doormat.
          <br />
          Come back tomorrow to see what they thought — and there’ll be a new parcel waiting for
          you.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, marginTop: 14 }}>
          <span className="streak-callout">🔥 {result.streak}-day sending streak</span>
          {result.newUnlocks.map((label) => (
            <span key={label} className="unlock-toast">✨ Unlocked: {label}</span>
          ))}
          {result.bonusParcel && (
            <span className="unlock-toast">
              🎁 Word travels fast on this street — another parcel just arrived for you.
            </span>
          )}
        </div>

        {!notifAnswered && (
          <div className="notif-card" style={{ margin: '16px auto 0' }}>
            <strong>Want a nudge when yours is opened?</strong>
            <p>One notification when a stranger unwraps your parcel and reacts. That’s it.</p>
            <div className="btn-row">
              <button
                type="button"
                className="btn btn-primary"
                disabled={notifBusy}
                onClick={() => void answerNotifications(true)}
              >
                Yes, tell me
              </button>
              <button
                type="button"
                className="btn btn-quiet"
                disabled={notifBusy}
                onClick={() => void answerNotifications(false)}
              >
                No thanks
              </button>
            </div>
          </div>
        )}

        <div style={{ marginTop: 18 }}>
          <button type="button" className="btn btn-rose" onClick={onDone}>
            {result.bonusParcel ? 'There’s something on your doormat →' : 'Back to the porch'}
          </button>
        </div>
        <button
          type="button"
          className="linklike"
          style={{ color: 'rgba(232, 226, 210, 0.7)' }}
          onClick={() =>
            void showShareSheet({
              title: 'Parcel',
              text: 'A stranger left a parcel on my doormat on Reddit. Yours is waiting too.',
            }).catch(() => {})
          }
        >
          invite a friend to the street
        </button>
      </div>
    </div>
  );
}
