/** The Gratitude Wall — the public heart of the game and the UGC showcase. */

import { useEffect, useState } from 'react';
import { REACTION_BY_ID } from '../../../shared/catalog';
import { agoPhrase } from '../../../shared/dates';
import { nextMilestoneAfter } from '../../../shared/milestones';
import type { WallResponse } from '../../../shared/types';
import { POST_OFFICE_NAME } from '../../../shared/types';
import { client } from '../api';
import { DoodleView } from '../components/Doodle';
import { ParcelBox } from '../components/ParcelBox';

const showName = (name: string): string =>
  name === POST_OFFICE_NAME ? '📮 the Post Office' : `u/${name}`;

export function WallScreen({ onError }: { onError: (message: string) => void }) {
  const [data, setData] = useState<WallResponse | null>(null);
  const [failed, setFailed] = useState(false);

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
                <ParcelBox box={entry.box} wrap={entry.wrap} ribbon={entry.ribbon} size={64} />
              )}
              <span className="wall-re">
                {REACTION_BY_ID.get(entry.reaction)?.emoji ?? '💛'}
              </span>
              {entry.noteSnippet && <p className="wall-snippet">“{entry.noteSnippet}”</p>}
              <p className="wall-names">
                {showName(entry.receiverName)}
                <br />
                thanked {showName(entry.senderName)}
                <br />
                <span className="t-faint">{agoPhrase(entry.at, Date.now())}</span>
              </p>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
