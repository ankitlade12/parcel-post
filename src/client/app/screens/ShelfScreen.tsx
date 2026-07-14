/** Your shelf: trinket collection, streak stats, and the outbox — where reactions to
 * your sent parcels land (the second half of the daily anticipation loop). */

import { useEffect, useState } from 'react';
import { REACTION_BY_ID, TRINKETS } from '../../../shared/catalog';
import type { ShelfResponse } from '../../../shared/types';
import { POST_OFFICE_NAME } from '../../../shared/types';
import { client } from '../api';
import { ParcelBox } from '../components/ParcelBox';

const showName = (name: string): string =>
  name === POST_OFFICE_NAME ? '📮 the Post Office' : `u/${name}`;

export function ShelfScreen({ onError }: { onError: (message: string) => void }) {
  const [data, setData] = useState<ShelfResponse | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let alive = true;
    client
      .shelf()
      .then((res) => {
        if (alive) setData(res);
      })
      .catch((error: unknown) => {
        if (alive) onError(error instanceof Error ? error.message : 'The shelf wobbled.');
      });
    return () => {
      alive = false;
    };
  }, [onError]);

  if (!data) {
    return (
      <div className="center-stage">
        <div className="spinner" />
      </div>
    );
  }

  const owned = new Set(data.trinketIds);
  const { profile } = data;

  const deleteData = async () => {
    if (deleting) return;
    if (
      !window.confirm(
        'Delete your Parcel data? Your public shares, notes, doodles, shelf, and history will be removed. This cannot be undone.'
      )
    ) {
      return;
    }
    setDeleting(true);
    try {
      await client.deleteData();
      window.location.reload();
    } catch (error) {
      setDeleting(false);
      onError(error instanceof Error ? error.message : 'Couldn’t delete your Parcel data.');
    }
  };

  return (
    <>
      <h1 className="h-display h-lg">Your shelf</h1>

      <section className="card" style={{ marginTop: 12 }}>
        <div className="chip-row">
          <span className="mat-chip">🔥 streak <span className="mat-count">{profile.streak}</span></span>
          <span className="mat-chip">🏅 best <span className="mat-count">{profile.bestStreak}</span></span>
          <span className="mat-chip">📤 sent <span className="mat-count">{profile.sentCount}</span></span>
          <span className="mat-chip">📥 opened <span className="mat-count">{profile.openedCount}</span></span>
          {profile.penpalBadge && <span className="badge-penpal">💌 pen pal</span>}
        </div>
      </section>

      <section className="card">
        <h2 className="h-display h-md" style={{ marginBottom: 10 }}>
          Trinkets · {owned.size}/{TRINKETS.length}
        </h2>
        <div className="shelf-grid">
          {TRINKETS.map((t) =>
            owned.has(t.id) ? (
              <div key={t.id} className="shelf-slot" title={t.lore}>
                <span className="sh-emoji">{t.emoji}</span>
                <span className="sh-name">{t.name}</span>
              </div>
            ) : (
              <div key={t.id} className="shelf-slot is-empty" title="not found yet">
                <span className="sh-emoji">❔</span>
                <span className="sh-name">{t.rarity}</span>
              </div>
            )
          )}
        </div>
        <p className="t-faint" style={{ marginTop: 10 }}>
          Found in the meadow, or tucked inside parcels strangers send you.
        </p>
      </section>

      <section>
        <h2 className="h-display h-md" style={{ margin: '4px 0 10px' }}>
          Parcels you sent
        </h2>
        {data.outbox.length === 0 ? (
          <div className="card t-center">
            <p className="t-soft">Nothing sent yet — the void awaits your first parcel. 🌙</p>
          </div>
        ) : (
          data.outbox.map((p) => (
            <div key={p.giftId} className="outbox-item">
              <ParcelBox
                box={p.contents.box}
                wrap={p.contents.wrap}
                ribbon={p.contents.ribbon}
                materialId={p.contents.materialId}
                size={54}
              />
              <div className="outbox-meta">
                <div className="outbox-status">
                  {p.wasReply ? '💌 reply · ' : ''}
                  {p.status === 'queued' && 'riding with the mail truck…'}
                  {p.status === 'delivered' && 'on a stranger’s doormat'}
                  {p.status === 'opened' && !p.reaction && 'opened — reaction pending'}
                  {p.status === 'opened' && p.reaction && 'opened!'}
                  {p.status === 'reported' && 'held at the Post Office'}
                </div>
                {p.reaction && (
                  <div className="outbox-reaction">
                    <span className="big">
                      {REACTION_BY_ID.get(p.reaction.emoji)?.emoji ?? '💛'}
                    </span>{' '}
                    {showName(p.reaction.reactorName)}
                    {p.reaction.note ? ` — “${p.reaction.note}”` : ''}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </section>

      <section className="privacy-controls">
        <strong>Your data, your choice</strong>
        <span>Remove your public shares, authored notes and doodles, shelf, and Parcel history.</span>
        <button
          type="button"
          className="linklike"
          disabled={deleting}
          onClick={() => void deleteData()}
        >
          {deleting ? 'Deleting…' : 'Delete my Parcel data'}
        </button>
      </section>
    </>
  );
}
