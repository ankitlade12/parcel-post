/** The parcel, drawn entirely from catalog data (no image assets): box color under a
 * patterned wrap, crossed ribbons, a bow, and an optional trinket charm. The same
 * component renders doormat parcels, craft previews, wall cards, and outbox rows.
 * `phase` drives the unwrap animation via CSS classes. */

import type { CSSProperties } from 'react';
import {
  BOX_BY_ID,
  MATERIAL_BY_ID,
  RIBBON_BY_ID,
  TRINKET_BY_ID,
  WRAP_BY_ID,
} from '../../../shared/catalog';
import { MaterialMark } from './MaterialMark';

export type UnwrapPhase = 0 | 1 | 2 | 3;

type Props = {
  box: string;
  wrap: string;
  ribbon: string;
  materialId?: string | undefined;
  trinketId?: string | undefined;
  size?: number;
  phase?: UnwrapPhase;
  /** Day number for the circular postmark; postage renders only when set. */
  postmarkDay?: number | undefined;
  /** Address-tag text under the postage (e.g. "for you"). */
  tag?: string | undefined;
};

export function ParcelBox({
  box,
  wrap,
  ribbon,
  materialId,
  trinketId,
  size = 120,
  phase = 0,
  postmarkDay,
  tag,
}: Props) {
  const boxDef = BOX_BY_ID.get(box);
  const wrapDef = WRAP_BY_ID.get(wrap);
  const ribbonDef = RIBBON_BY_ID.get(ribbon);
  const trinket = trinketId ? TRINKET_BY_ID.get(trinketId) : undefined;
  const material = materialId ? MATERIAL_BY_ID.get(materialId) : undefined;

  const style = {
    '--pb-size': `${size}px`,
    '--box-c': boxDef?.color ?? '#b08968',
    '--wrap-c': wrapDef?.color ?? '#c9a887',
    '--wrap-a': wrapDef?.accent ?? '#b08968',
    '--ribbon-c': ribbonDef?.color ?? '#a98c67',
  } as CSSProperties;

  const phaseClass = phase > 0 ? ` unwrap-${phase}` : '';

  return (
    <div className={`pbox pat-${wrapDef?.pattern ?? 'plain'}${phaseClass}`} style={style}>
      <div className="pbox-body" />
      <div className="pbox-inner" aria-hidden="true">
        <span className="tissue t1" />
        <span className="tissue t2" />
        <span className="tissue t3" />
      </div>
      <div className="pbox-lid" />
      <div className="pbox-ribbon-v" />
      <div className="pbox-ribbon-h" />
      <div className="pbox-bow">
        <span className="bl" />
        <span className="bk" />
        <span className="br" />
      </div>
      {phase === 0 && (postmarkDay !== undefined || material) && (
        <div className="pbox-stamp" aria-hidden="true">
          {materialId ? (
            <MaterialMark id={materialId} size={Math.max(8, size * 0.09)} />
          ) : (
            <span>♥</span>
          )}
        </div>
      )}
      {postmarkDay !== undefined && phase === 0 && (
        <>
          <div className="pbox-postmark" aria-hidden="true">
            PARCEL
            <br />
            DAY {postmarkDay}
          </div>
        </>
      )}
      {tag && phase === 0 && <div className="pbox-tag">{tag}</div>}
      {trinket && phase === 0 && <div className="pbox-charm">{trinket.emoji}</div>}
    </div>
  );
}
