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
import { MaterialMark } from '../components/MaterialMark';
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
  const [materialId, setMaterialId] = useState(
    () =>
      Object.entries(state.gathered?.materials ?? {})
        .sort(([, a], [, b]) => b - a)
        .find(([, count]) => count > 0)?.[0] ?? state.today.materialIds[0]
  );
  const [attachTrinket, setAttachTrinket] = useState(true);
  const [cells, setCells] = useState<number[]>(emptyDoodle());
  const [note, setNote] = useState('');
  const [allowWall, setAllowWall] = useState(false);
  const [filterMsg, setFilterMsg] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const haul = state.gathered;
  const trinket = haul?.trinketId ? TRINKET_BY_ID.get(haul.trinketId) : undefined;
  // Keep the table inviting: show everything earned plus one tier of aspiration,
  // instead of making a new player swipe past the entire long-term catalog.
  const visibleBoxes = BOXES.filter((item) => item.tier <= tier + 1);
  const visibleWraps = WRAPS.filter((item) => item.tier <= tier + 1);
  const visibleRibbons = RIBBONS.filter((item) => item.tier <= tier + 1);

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
      ...(materialId ? { materialId } : {}),
      ...(trinket && attachTrinket ? { trinketId: trinket.id } : {}),
      ...(state.ugcAllowed && doodleHasInk(cells) ? { doodle: encodeDoodle(cells) } : {}),
      ...(state.ugcAllowed && note.trim() !== '' ? { note } : {}),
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
            materialId={materialId}
            trinketId={trinket && attachTrinket ? trinket.id : undefined}
            size={150}
            tag={replyToName ? `for u/${replyToName}` : 'for a stranger'}
          />
        </div>

        {haulChips.length > 0 && (
          <div className="material-seal-picker">
            <span className="field-label">Handmade postage · choose one of your finds</span>
            <div className="chip-row" style={{ justifyContent: 'center' }}>
              {haulChips.map(({ mat, n }) => (
                <button
                  key={mat!.id}
                  type="button"
                  className={`mat-chip material-pick${materialId === mat!.id ? ' is-picked' : ''}`}
                  aria-pressed={materialId === mat!.id}
                  onClick={() => setMaterialId(mat!.id)}
                >
                  <MaterialMark id={mat!.id} size={12} /> {mat!.name}{' '}
                  <span className="mat-count">×{n}</span>
                </button>
              ))}
            </div>
            <p className="t-faint t-center">
              This seal travels on the parcel — what you catch now changes what they open.
            </p>
          </div>
        )}

        <div className="picker-block">
          <span className="field-label">Box</span>
          <div className="picker-row">
            {visibleBoxes.map((b) => {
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
            {visibleWraps.map((w) => {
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
            {visibleRibbons.map((r) => {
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

        {state.ugcAllowed ? (
          <>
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
          </>
        ) : (
          <div className="ugc-lock-note">
            🛡️ New Reddit accounts send classic parcels for their first 24 hours. Doodles and
            free-text notes unlock automatically after that; your wrapping and gathered seal
            still make this one yours.
          </div>
        )}

        <label className="toggle-row">
          <input
            type="checkbox"
            checked={allowWall}
            onChange={(e) => setAllowWall(e.target.checked)}
          />
          Let the receiver publicly share this parcel on the Gratitude Wall
        </label>

        <div style={{ margin: '18px 0 8px' }}>
          <button
            type="button"
            className="btn btn-primary btn-block"
            disabled={sending}
            onClick={() => void send()}
          >
            {sending
              ? 'Wrapping…'
              : replyToName
                ? `Send to u/${replyToName}`
                : 'Send down the street'}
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
