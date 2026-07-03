/** The craft table. Pre-assembled with today's featured wrap so one tap can reach
 * Send; every layer (box, wrap, ribbon, trinket, doodle, note) is optional flourish. */

import { useMemo, useState } from 'react';
import {
  BOXES,
  MATERIAL_BY_ID,
  RIBBONS,
  TRINKET_BY_ID,
  WRAPS,
} from '../../../shared/catalog';
import { doodleHasInk, emptyDoodle, encodeDoodle } from '../../../shared/doodle';
import { checkNote } from '../../../shared/filter';
import type { GiftContents, SendResponse, StateResponse } from '../../../shared/types';
import { client } from '../api';
import { DoodleEditor } from '../components/Doodle';
import { ParcelBox } from '../components/ParcelBox';

type Props = {
  state: StateResponse;
  replyToGiftId?: string | undefined;
  replyToName?: string | undefined;
  onSent: (result: SendResponse, contents: GiftContents) => void;
  onBack: () => void;
  onError: (message: string) => void;
};

export function CraftScreen({ state, replyToGiftId, replyToName, onSent, onBack, onError }: Props) {
  const tier = state.profile.tier;
  const [box, setBox] = useState('kraft');
  const [wrap, setWrap] = useState(state.today.featuredWrapId);
  const [ribbon, setRibbon] = useState('twine');
  const [attachTrinket, setAttachTrinket] = useState(true);
  const [cells, setCells] = useState<number[]>(emptyDoodle());
  const [note, setNote] = useState('');
  const [allowWall, setAllowWall] = useState(true);
  const [filterMsg, setFilterMsg] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const haul = state.gathered;
  const trinket = haul?.trinketId ? TRINKET_BY_ID.get(haul.trinketId) : undefined;

  const haulChips = useMemo(() => {
    if (!haul) return [];
    return Object.entries(haul.materials)
      .filter(([, n]) => n > 0)
      .map(([id, n]) => ({ mat: MATERIAL_BY_ID.get(id), n }))
      .filter((x) => x.mat);
  }, [haul]);

  const send = async () => {
    if (sending) return;
    if (note.trim() !== '') {
      const verdict = checkNote(note);
      if (!verdict.ok) {
        setFilterMsg(verdict.message);
        return;
      }
    }
    setSending(true);
    const contents: GiftContents = {
      box,
      wrap,
      ribbon,
      ...(trinket && attachTrinket ? { trinketId: trinket.id } : {}),
      ...(doodleHasInk(cells) ? { doodle: encodeDoodle(cells) } : {}),
      ...(note.trim() !== '' ? { note } : {}),
    };
    try {
      const result = await client.send({
        contents,
        allowWall,
        ...(replyToGiftId ? { replyToGiftId } : {}),
      });
      onSent(result, contents);
    } catch (error) {
      setSending(false);
      onError(error instanceof Error ? error.message : 'The parcel slipped off the counter.');
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <button type="button" className="linklike" onClick={onBack}>
          ← porch
        </button>
        <div className="brand" style={{ fontSize: 18 }}>
          The craft table
        </div>
        <span />
      </header>

      <main className="app-main">
        {replyToName && (
          <div className="bonus-banner" style={{ cursor: 'default', marginBottom: 12 }}>
            💌 This one goes straight back to u/{replyToName} — a pen pal in the making.
          </div>
        )}

        <div className="craft-preview">
          <ParcelBox
            box={box}
            wrap={wrap}
            ribbon={ribbon}
            trinketId={trinket && attachTrinket ? trinket.id : undefined}
            size={150}
            tag={replyToName ? `for u/${replyToName}` : 'for a stranger'}
          />
        </div>

        {haulChips.length > 0 && (
          <div className="chip-row" style={{ justifyContent: 'center', marginBottom: 14 }}>
            {haulChips.map(({ mat, n }) => (
              <span key={mat!.id} className="mat-chip">
                {mat!.emoji} <span className="mat-count">×{n}</span>
              </span>
            ))}
            {haul?.skipped && <span className="mat-chip">took the shortcut today</span>}
          </div>
        )}

        <div className="picker-block">
          <span className="field-label">Box</span>
          <div className="picker-row">
            {BOXES.map((b) => {
              const locked = b.tier > tier;
              return (
                <button
                  key={b.id}
                  type="button"
                  aria-label={`${b.name}${locked ? ' (locked)' : ''}`}
                  className={`swatch${box === b.id ? ' is-picked' : ''}${locked ? ' is-locked' : ''}`}
                  style={{ background: b.color, marginBottom: 18 }}
                  disabled={locked}
                  onClick={() => setBox(b.id)}
                >
                  {locked && <span className="lock-ico">🔒</span>}
                  <span className="swatch-name">{b.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="picker-block">
          <span className="field-label">Wrapping paper</span>
          <div className="picker-row">
            {WRAPS.map((w) => {
              const locked = w.tier > tier;
              const featured = w.id === state.today.featuredWrapId;
              return (
                <button
                  key={w.id}
                  type="button"
                  aria-label={`${w.name}${locked ? ' (locked)' : ''}${featured ? ' (today’s paper)' : ''}`}
                  className={`swatch${wrap === w.id ? ' is-picked' : ''}${locked ? ' is-locked' : ''}`}
                  style={{
                    background: `radial-gradient(${w.accent} 2px, transparent 2.4px) 0 0 / 10px 10px, ${w.color}`,
                    marginBottom: 18,
                  }}
                  disabled={locked}
                  onClick={() => setWrap(w.id)}
                >
                  {locked && <span className="lock-ico">🔒</span>}
                  <span className="swatch-name">
                    {featured ? '⭐ ' : ''}
                    {w.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="picker-block">
          <span className="field-label">Ribbon</span>
          <div className="picker-row">
            {RIBBONS.map((r) => {
              const locked = r.tier > tier;
              return (
                <button
                  key={r.id}
                  type="button"
                  aria-label={`${r.name}${locked ? ' (locked)' : ''}`}
                  className={`swatch${ribbon === r.id ? ' is-picked' : ''}${locked ? ' is-locked' : ''}`}
                  style={{
                    background: `linear-gradient(180deg, transparent 38%, ${r.color} 38% 62%, transparent 62%), linear-gradient(90deg, transparent 38%, ${r.color} 38% 62%, transparent 62%), #fdf9ef`,
                    marginBottom: 18,
                  }}
                  disabled={locked}
                  onClick={() => setRibbon(r.id)}
                >
                  {locked && <span className="lock-ico">🔒</span>}
                  <span className="swatch-name">{r.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {trinket && (
          <label className="toggle-row" style={{ marginBottom: 14 }}>
            <input
              type="checkbox"
              checked={attachTrinket}
              onChange={(e) => setAttachTrinket(e.target.checked)}
            />
            Tuck in the {trinket.emoji} {trinket.name} you found today
          </label>
        )}

        <span className="field-label">Doodle something (optional)</span>
        <DoodleEditor cells={cells} onChange={setCells} />

        <label className="field-label" htmlFor="gift-note">
          A short note (optional)
        </label>
        <textarea
          id="gift-note"
          className="note-input"
          maxLength={280}
          value={note}
          placeholder="happy thursday, stranger…"
          onChange={(e) => {
            setNote(e.target.value);
            setFilterMsg(null);
          }}
        />
        <p className="t-faint" style={{ textAlign: 'right' }}>
          {note.length}/280
        </p>
        {filterMsg && <p className="filter-msg">{filterMsg}</p>}

        <label className="toggle-row">
          <input
            type="checkbox"
            checked={allowWall}
            onChange={(e) => setAllowWall(e.target.checked)}
          />
          OK to feature on the Gratitude Wall when opened
        </label>

        <div style={{ margin: '18px 0 8px' }}>
          <button
            type="button"
            className="btn btn-primary btn-block"
            disabled={sending}
            onClick={() => void send()}
          >
            {sending ? 'Wrapping…' : replyToName ? `Send to u/${replyToName}` : 'Send into the void'}
          </button>
        </div>
        <p className="t-faint t-center" style={{ paddingBottom: 12 }}>
          {replyToName
            ? 'It will land on their doormat next time they visit.'
            : 'It will land on a random stranger’s doormat.'}
        </p>
      </main>
    </div>
  );
}
