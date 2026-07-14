/** A tiny, catalog-driven material mark used instead of platform emoji.
 * The shape and color are deterministic, so each meadow material keeps the
 * same handmade visual identity everywhere it appears. */

import type { CSSProperties } from 'react';
import { MATERIAL_BY_ID } from '../../../shared/catalog';

type Props = {
  id: string;
  size?: number;
};

export function MaterialMark({ id, size = 14 }: Props) {
  const material = MATERIAL_BY_ID.get(id);
  const shape = [...id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 6;
  const style = {
    '--material-mark-color': material?.color ?? '#b08968',
    '--material-mark-size': `${size}px`,
  } as CSSProperties;

  return (
    <span
      className={`material-mark material-mark-${shape}`}
      style={style}
      aria-hidden="true"
    />
  );
}
