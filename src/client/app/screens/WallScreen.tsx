/** The Gratitude Wall — the public heart of the game and the UGC showcase. */

import { useEffect, useState } from 'react';
import { REACTION_BY_ID } from '../../../shared/catalog';
import { agoPhrase } from '../../../shared/dates';
import { nextMilestoneAfter } from '../../../shared/milestones';
import type { WallResponse } from '../../../shared/types';
import { POST_OFFICE_NAME } from '../../../shared/types';
import { client } from '../api';
import { DoodleView } from '../components/Doodle';
import { MaterialMark } from '../components/MaterialMark';
import { ParcelBox } from '../components/ParcelBox';

const showName = (name: string): string =>
  name === POST_OFFICE_NAME ? '📮 the Post Office' : `u/${name}`;

export function WallScreen({ onError }: { onError: (message: string) => void }) {
  const [data, setData] = useState<WallResponse | null>(null);
  const [failed, setFailed] = useState(false);
  const [busyGiftId, setBusyGiftId] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    client
      .wall()
      .then((res) => {
        if (alive) setData(res);
      })
      .catch((error: unknown) => {
        if (!alive) return;
        setFailed(true);
        onError(error instanceof Error ? error.message : 'The wall is being re-plastered.');
      });
    return () => {
      alive = false;
    };
  }, [onError]);

  if (failed) {
    return (
      <div className="center-stage">
        <span style={{ fontSize: 40 }}>💌</span>
        <p className="t-soft">Couldn’t reach the wall right now.</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="center-stage">
        <div className="spinner" />
      </div>
    );
  }

  const removeEntry = async (giftId: string) => {
    if (busyGiftId) return;
    setBusyGiftId(giftId);
    try {
      await client.removeWall(giftId);
      setData((current) =>
        current ? { ...current, entries: current.entries.filter((entry) => entry.id !== giftId) } : current
      );
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Couldn’t remove that wall entry.');
    } finally {
      setBusyGiftId(null);
    }
  };

  const reportEntry = async (giftId: string) => {
    if (busyGiftId) return;
    if (!window.confirm('Report and hide this wall entry?')) return;
    setBusyGiftId(giftId);
    try {
      await client.reportWall(giftId, 'inappropriate');
      setData((current) =>
        current ? { ...current, entries: current.entries.filter((entry) => entry.id !== giftId) } : current
      );
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Couldn’t report that wall entry.');
    } finally {
      setBusyGiftId(null);
    }
  };

  return (
    <>
      <h1 className="h-display h-lg">The Gratitude Wall</h1>
      <p className="wall-count">
        {data.totalGiftsSent > 0
          ? `${data.totalGiftsSent} parcels sent between strangers so far.`
          : 'The first parcels are still in the mail.'}
        {nextMilestoneAfter(data.totalGiftsSent) !== null && (
          <>
            {' '}
            {nextMilestoneAfter(data.totalGiftsSent)! - data.totalGiftsSent} more and the street
            throws a festival. 🎊
          </>
        )}
      </p>
      {data.entries.length === 0 ? (
        <div className="card t-center">
          <p className="t-soft">
            Nothing pinned up yet. Open your parcel and share the moment — you could be first. 💛
          </p>
        </div>
      ) : (
        <div className="wall-grid">
          {data.entries.map((entry) => (
            <div key={`${entry.id}-${entry.at}`} className="wall-card">
              {entry.doodle ? (
                <DoodleView encoded={entry.doodle} px={3} />
              ) : (
                <ParcelBox
                  box={entry.box}
                  wrap={entry.wrap}
                  ribbon={entry.ribbon}
                  materialId={entry.materialId}
                  size={64}
                />
              )}
              <span className="wall-re">
                {REACTION_BY_ID.get(entry.reaction)?.emoji ?? '💛'}
              </span>
              {entry.materialId && (
                <span className="wall-seal" title="gathered postage seal">
                  <MaterialMark id={entry.materialId} size={10} /> handmade postage
                </span>
              )}
              {entry.noteSnippet && <p className="wall-snippet">“{entry.noteSnippet}”</p>}
              <p className="wall-names">
                {showName(entry.receiverName)}
                <br />
                thanked {showName(entry.senderName)}
                <br />
                <span className="t-faint">{agoPhrase(entry.at, Date.now())}</span>
              </p>
              <button
                type="button"
                className="wall-action"
                disabled={busyGiftId === entry.id}
                onClick={() =>
                  entry.senderName === data.viewerName || entry.receiverName === data.viewerName
                    ? void removeEntry(entry.id)
                    : void reportEntry(entry.id)
                }
              >
                {entry.senderName === data.viewerName || entry.receiverName === data.viewerName
                  ? 'remove my share'
                  : 'report'}
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
