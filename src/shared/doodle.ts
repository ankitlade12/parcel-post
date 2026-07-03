/** The doodle codec. Doodles are 32×32 pixels drawn from a fixed 8-color palette —
 * expressive enough to be charming, constrained enough that abuse is low-reward and
 * every payload stays tiny inside Redis.
 *
 * Wire format: `d1:` prefix + run-length pairs `<char><base36 run length>`, where char
 * is `.` (blank) or `0`–`7` (palette index) and runs longer than 35 are split. Worst
 * case ≈ 2 KB; a typical doodle is under 400 bytes. */

export const DOODLE_SIZE = 32;
export const DOODLE_CELLS = DOODLE_SIZE * DOODLE_SIZE;

/** Index-addressed palette. Order matters — stored doodles reference these by index. */
export const DOODLE_PALETTE: readonly string[] = [
  '#22223b', // 0 ink
  '#7f5539', // 1 bark brown
  '#c1443c', // 2 berry red
  '#e2a53f', // 3 honey
  '#69a35c', // 4 leaf green
  '#3d5a80', // 5 lake blue
  '#a58ec4', // 6 lavender
  '#f4f1de', // 7 paper cream
] as const;

export const BLANK = -1;

const VERSION_PREFIX = 'd1:';
const MAX_RUN = 35; // base36 single char

const cellChar = (cell: number): string => (cell === BLANK ? '.' : String(cell));

const charCell = (ch: string): number => {
  if (ch === '.') return BLANK;
  const idx = ch.charCodeAt(0) - 48;
  if (idx < 0 || idx >= DOODLE_PALETTE.length) throw new Error(`bad doodle char ${ch}`);
  return idx;
};

/** Cells are row-major, values -1 (blank) or 0–7 (palette index). */
export function encodeDoodle(cells: readonly number[]): string {
  if (cells.length !== DOODLE_CELLS) {
    throw new Error(`doodle must have ${DOODLE_CELLS} cells, got ${cells.length}`);
  }
  let out = VERSION_PREFIX;
  let i = 0;
  while (i < cells.length) {
    const cell = cells[i]!;
    if (cell !== BLANK && (cell < 0 || cell >= DOODLE_PALETTE.length || !Number.isInteger(cell))) {
      throw new Error(`bad doodle cell value ${cell}`);
    }
    let run = 1;
    while (i + run < cells.length && cells[i + run] === cell && run < MAX_RUN) run++;
    out += cellChar(cell) + run.toString(36);
    i += run;
  }
  return out;
}

export function decodeDoodle(encoded: string): number[] {
  if (!encoded.startsWith(VERSION_PREFIX)) throw new Error('unknown doodle version');
  const body = encoded.slice(VERSION_PREFIX.length);
  const cells: number[] = [];
  for (let i = 0; i < body.length; i += 2) {
    const ch = body[i]!;
    const runChar = body[i + 1];
    if (runChar === undefined) throw new Error('truncated doodle');
    const run = parseInt(runChar, 36);
    if (Number.isNaN(run) || run < 1) throw new Error('bad doodle run length');
    const cell = charCell(ch);
    for (let n = 0; n < run; n++) cells.push(cell);
    if (cells.length > DOODLE_CELLS) throw new Error('doodle overflows grid');
  }
  if (cells.length !== DOODLE_CELLS) throw new Error('doodle underflows grid');
  return cells;
}

/** True when the string is a well-formed doodle. Never throws. */
export function isValidDoodle(encoded: unknown): encoded is string {
  if (typeof encoded !== 'string' || encoded.length > 3 + DOODLE_CELLS * 2) return false;
  try {
    decodeDoodle(encoded);
    return true;
  } catch {
    return false;
  }
}

/** True when at least one pixel is drawn (blank doodles aren't worth storing). */
export function doodleHasInk(cells: readonly number[]): boolean {
  return cells.some((cell) => cell !== BLANK);
}

export function emptyDoodle(): number[] {
  return new Array<number>(DOODLE_CELLS).fill(BLANK);
}
