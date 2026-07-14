/** The porch after opening: the revealed gift, the react panel, and exactly one
 * primary action at a time — react first, then craft. */

import { useMemo, useState } from 'react';
import {
  MATERIAL_BY_ID,
  REACTIONS,
  TRINKET_BY_ID,
} from '../../../shared/catalog';
import { agoPhrase } from '../../../shared/dates';
import { checkNote } from '../../../shared/filter';
import type { StateResponse } from '../../../shared/types';
import { ApiClientError, client } from '../api';
import { DoodleView } from '../components/Doodle';
import { ParcelBox } from '../components/ParcelBox';

type Props = {
  state: StateResponse;
  onCraft: (replyTo?: { giftId: string; name: string }) => void;
  onReported: () => void;
  onSeeShelf: () => void;
  onError: (message: string) => void;
};

export function HomeScreen({ state, onCraft, onReported, onSeeShelf, onError }: Props) {
  const gift = state.doormat.gift;
  const [reacted, setReacted] = useState<string | null>(state.doormat.reactedWith ?? null);
  const [picked, setPicked] = useState<string | null>(null);
  const [thanks, setThanks] = useState('');
  const [shared, setShared] = useState(state.doormat.sharedToWall === true);
  const [sharing, setSharing] = useState(false);
  const [filterMsg, setFilterMsg] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [reporting, setReporting] = useState(false);

  const materials = useMemo(
    () => gift?.materials.map((id) => MATERIAL_BY_ID.get(id)).filter(Boolean) ?? [],
    [gift]
  );

  if (!gift) return null;
  const trinket = gift.trinketId ? TRINKET_BY_ID.get(gift.trinketId) : undefined;

  const sendReaction = async () => {
    if (!picked || sending) return;
    if (thanks.trim() !== '') {
      const verdict = checkNote(thanks);
      if (!verdict.ok) {
        setFilterMsg(verdict.message);
        return;
      }
    }
    setSending(true);
    try {
      await client.react({
        giftId: gift.id,
        emoji: picked,
        ...(thanks.trim() !== '' ? { note: thanks } : {}),
      });
      setReacted(picked);
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Reaction got lost in the mail.');
    } finally {
      setSending(false);
    }
  };

  const shareOpening = async () => {
    if (sharing) return;
    setSharing(true);
    try {
      await client.shareWall(gift.id);
      setShared(true);
    } catch (error) {
      onError(error instanceof Error ? error.message : 'The pin slipped off the wall.');
    } finally {
      setSharing(false);
    }
  };

  const removeShare = async () => {
    if (sharing) return;
    setSharing(true);
    try {
      await client.removeWall(gift.id);
      setShared(false);
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Couldn’t take that off the wall.');
    } finally {
      setSharing(false);
    }
  };

  const report = async () => {
    if (reporting) return;
    if (!window.confirm('Report this parcel? You’ll get a replacement right away.')) return;
    setReporting(true);
    try {
      await client.report({ giftId: gift.id, reason: 'inappropriate' });
      onReported();
    } catch (error) {
      if (error instanceof ApiClientError) onError(error.message);
      setReporting(false);
    }
  };

  const canSend = state.sendsRemaining > 0;
  const hasSentToday = state.sendsToday > 0;
  const { street } = state;
  const milestoneProgress =
    street.nextMilestone !== null
      ? Math.min(100, Math.round((street.totalSent / street.nextMilestone) * 100))
      : 100;

  return (
    <>
      {/* ---- the street ---- */}
      {street.festivalToday ? (
        <div className="festival-banner">
          🎊 <strong>Street Festival!</strong> The whole street crossed a milestone — golden
          trinkets fall easier in the meadow today.
        </div>
      ) : (
        <div className="street-strip">
          <span>
            🏘️ <strong>{street.totalSent}</strong>{' '}
            {street.totalSent === 1 ? 'parcel' : 'parcels'} exchanged on this street
          </span>
          {street.nextMilestone !== null && (
            <>
              <span className="street-bar" aria-hidden="true">
                <span className="street-bar-fill" style={{ width: `${milestoneProgress}%` }} />
              </span>
              <span className="t-faint">
                {street.nextMilestone - street.totalSent} more to the next Street Festival
              </span>
            </>
          )}
        </div>
      )}
      {state.recap && state.recap.parcelsSince > 0 && (
        <p className="t-faint" style={{ margin: '-6px 2px 12px' }}>
          While you were away, {state.recap.parcelsSince}{' '}
          {state.recap.parcelsSince === 1 ? 'parcel' : 'parcels'} crossed the street.
        </p>
      )}

      {/* ---- the payoff: someone opened yours ---- */}
      {state.freshReaction && (
        <button type="button" className="payoff-banner" onClick={onSeeShelf}>
          <span className="payoff-emoji">
            {REACTIONS.find((r) => r.id === state.freshReaction!.emoji)?.emoji ?? '💛'}
          </span>
          <span className="payoff-text">
            <strong>
              {state.freshReaction.reactorName === 'the Post Office'
                ? 'The Post Office'
                : `u/${state.freshReaction.reactorName}`}
            </strong>{' '}
            opened your parcel
            {state.freshReaction.count > 1
              ? ` — and ${state.freshReaction.count - 1} more reaction${state.freshReaction.count > 2 ? 's' : ''} waiting`
              : ''}
            . See how it landed →
          </span>
        </button>
      )}
      {/* ---- the opened gift ---- */}
      <section className="card card-tilt-l">
        <div className="gift-reveal">
          <ParcelBox
            box={gift.box}
            wrap={gift.wrap}
            ribbon={gift.ribbon}
            materialId={gift.materialId}
            size={120}
            phase={3}
          />
          <span className="gift-tag">
            from {gift.fromPostOffice ? '📮 the Post Office' : `u/${gift.senderName}`}
          </span>
          {gift.doodle && <DoodleView encoded={gift.doodle} px={5} />}
          {gift.note && <p className="gift-note">“{gift.note}”</p>}
          {trinket && (
            <div className={`trinket-pop rarity-${trinket.rarity}`}>
              <span className="tk-emoji">{trinket.emoji}</span>
              <span>
                <span className="tk-name">
                  {trinket.name} · kept on your shelf
                </span>
                <br />
                <span className="tk-lore">{trinket.lore}</span>
              </span>
            </div>
          )}
          <p className="capsule-stamp">
            postmarked {agoPhrase(gift.createdAt, Date.now())} · day {gift.dayNumber} · a{' '}
            {materials.map((m) => m!.name.toLowerCase()).join(', ')} kind of day
          </p>
        </div>
      </section>

      {/* ---- react ---- */}
      <section className="card card-tilt-r">
        {reacted ? (
          <>
            <div className="sent-banner">
              <span style={{ fontSize: 22 }}>
                {REACTIONS.find((r) => r.id === reacted)?.emoji ?? '💛'}
              </span>
              <span>
                Your thanks is on its way to{' '}
                {gift.fromPostOffice ? 'the Post Office' : `u/${gift.senderName}`}. ✈️
              </span>
            </div>
            {gift.wallAllowed && (
              <div className="share-moment-card">
                {shared ? (
                  <>
                    <span>📌 Shared publicly on the Gratitude Wall and game-post thread.</span>
                    <button
                      type="button"
                      className="linklike"
                      disabled={sharing}
                      onClick={() => void removeShare()}
                    >
                      remove my share
                    </button>
                  </>
                ) : (
                  <>
                    <span>
                      Want to celebrate this publicly? Your username, reaction, and thank-you
                      note will appear on the Wall and in the game-post thread.
                    </span>
                    <button
                      type="button"
                      className="btn btn-quiet"
                      disabled={sharing}
                      onClick={() => void shareOpening()}
                    >
                      {sharing ? 'Pinning…' : 'Share this opening'}
                    </button>
                  </>
                )}
              </div>
            )}
          </>
        ) : (
          <>
            <h2 className="h-display h-md t-center">Someone made that for you.</h2>
            <p className="t-faint t-center" style={{ margin: '4px 0 12px' }}>
              Send a little something back — they’ll see it.
            </p>
            <div className="react-row" role="radiogroup" aria-label="pick a reaction">
              {REACTIONS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  role="radio"
                  aria-checked={picked === r.id}
                  className={`react-btn${picked === r.id ? ' is-picked' : ''}`}
                  onClick={() => setPicked(r.id)}
                >
                  <span className="re">{r.emoji}</span>
                  <span className="rl">{r.label}</span>
                </button>
              ))}
            </div>
            {picked && (
              <>
                <label className="field-label" htmlFor="thanks-note">
                  add a thank-you note (optional)
                </label>
                <textarea
                  id="thanks-note"
                  className="note-input"
                  maxLength={280}
                  value={thanks}
                  placeholder="it made my Tuesday…"
                  onChange={(e) => {
                    setThanks(e.target.value);
                    setFilterMsg(null);
                  }}
                />
                {filterMsg && <p className="filter-msg">{filterMsg}</p>}
                <div style={{ marginTop: 14 }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-block"
                    disabled={sending}
                    onClick={() => void sendReaction()}
                  >
                    {sending ? 'Sending…' : 'Send thanks'}
                  </button>
                </div>
              </>
            )}
          </>
        )}
      </section>

      {/* ---- craft ---- */}
      {reacted && (
        <section className="card">
          {hasSentToday && (
            <div className="sent-banner" style={{ marginBottom: 12 }}>
              <span style={{ fontSize: 22 }}>📮</span>
              <span>
                Today’s parcel is in the mail. Streak: 🔥 {state.profile.streak} — come back
                tomorrow for what lands next.
                <br />
                <span className="t-faint">
                  Doormats refill at{' '}
                  {new Intl.DateTimeFormat(undefined, {
                    hour: 'numeric',
                    minute: '2-digit',
                  }).format(new Date(new Date().setUTCHours(24, 0, 0, 0)))}{' '}
                  your time.
                </span>
              </span>
            </div>
          )}
          {canSend ? (
            <>
              {!hasSentToday && (
                <h2 className="h-display h-md t-center" style={{ marginBottom: 12 }}>
                  Make one back?
                </h2>
              )}
              <button
                type="button"
                className={`btn ${hasSentToday ? 'btn-quiet' : 'btn-primary'} btn-block`}
                onClick={() => onCraft()}
              >
                {hasSentToday
                  ? `Send another (${state.sendsRemaining} left today)`
                  : 'Craft a parcel for a stranger'}
              </button>
              {gift.canReply && !gift.fromPostOffice && (
                <div style={{ marginTop: 10 }}>
                  <button
                    type="button"
                    className="btn btn-rose btn-block"
                    onClick={() => onCraft({ giftId: gift.id, name: gift.senderName })}
                  >
                    Send one back to u/{gift.senderName}
                  </button>
                </div>
              )}
            </>
          ) : (
            <p className="t-soft t-center">
              The mailbox is full for today. Come back tomorrow — there’ll be a new parcel on the
              mat.
            </p>
          )}
        </section>
      )}

      {!gift.fromPostOffice && (
        <p className="report-line">
          <button type="button" className="linklike" disabled={reporting} onClick={() => void report()}>
            report this parcel
          </button>
        </p>
      )}
    </>
  );
}
