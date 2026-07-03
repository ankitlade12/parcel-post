/** The parcel, drawn entirely from catalog data (no image assets): box color under a
 * patterned wrap, crossed ribbons, a bow, and an optional trinket charm. The same
 * component renders doormat parcels, craft previews, wall cards, and outbox rows.
 * `phase` drives the unwrap animation via CSS classes. */

import type { CSSProperties } from 'react';
import { BOX_BY_ID, RIBBON_BY_ID, TRINKET_BY_ID, WRAP_BY_ID } from '../../../shared/catalog';

export type UnwrapPhase = 0 | 1 | 2 | 3;

type Props = {
  box: string;
  wrap: string;
  ribbon: string;
  trinketId?: string | undefined;
  size?: number;
  phase?: UnwrapPhase;
};

export function ParcelBox({ box, wrap, ribbon, trinketId, size = 120, phase = 0 }: Props) {
  const boxDef = BOX_BY_ID.get(box);
  const wrapDef = WRAP_BY_ID.get(wrap);
  const ribbonDef = RIBBON_BY_ID.get(ribbon);
  const trinket = trinketId ? TRINKET_BY_ID.get(trinketId) : undefined;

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
      <div className="pbox-lid" />
      <div className="pbox-ribbon-v" />
      <div className="pbox-ribbon-h" />
      <div className="pbox-bow">
        <span className="bl" />
        <span className="bk" />
        <span className="br" />
      </div>
      {trinket && phase === 0 && <div className="pbox-charm">{trinket.emoji}</div>}
    </div>
  );
}
