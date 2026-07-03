/** The full content catalog: every box, wrap, ribbon, trinket, material, and reaction
 * in the game. Both sides import this — the client renders from it, the server
 * validates against it. Ids are stable; never reuse a retired id. */

export type Rarity = 'common' | 'uncommon' | 'rare';

export type Material = {
  id: string;
  name: string;
  emoji: string;
  /** Fill color for the Phaser sprite + UI chips. */
  color: string;
};

export type Box = {
  id: string;
  name: string;
  /** CSS color of the cardboard. */
  color: string;
  /** Streak tier required (0 = always available). */
  tier: number;
};

export type Wrap = {
  id: string;
  name: string;
  /** Base paper color. */
  color: string;
  /** Accent used by the pattern. */
  accent: string;
  /** Visual pattern the client knows how to draw. */
  pattern: 'plain' | 'stripe' | 'dot' | 'check' | 'leaf' | 'star' | 'wave' | 'seal';
  tier: number;
};

export type Ribbon = {
  id: string;
  name: string;
  color: string;
  tier: number;
};

export type Trinket = {
  id: string;
  name: string;
  emoji: string;
  rarity: Rarity;
  /** One warm sentence shown when it's found or received. */
  lore: string;
};

export type Reaction = {
  id: string;
  emoji: string;
  label: string;
};

export const MATERIALS: readonly Material[] = [
  { id: 'pinecone', name: 'Pinecone', emoji: '🌲', color: '#8a5a3b' },
  { id: 'acorn', name: 'Acorn', emoji: '🌰', color: '#a9744f' },
  { id: 'mint-paper', name: 'Mint paper', emoji: '📗', color: '#9fd8b4' },
  { id: 'ribbon-scrap', name: 'Ribbon scrap', emoji: '🎀', color: '#e08fa5' },
  { id: 'brass-button', name: 'Brass button', emoji: '🔘', color: '#c9a227' },
  { id: 'dried-daisy', name: 'Dried daisy', emoji: '🌼', color: '#f2e8b3' },
  { id: 'sea-glass', name: 'Sea glass', emoji: '🌊', color: '#7fc4bd' },
  { id: 'cinnamon', name: 'Cinnamon stick', emoji: '🪵', color: '#9c5a2d' },
  { id: 'snow-fern', name: 'Snow fern', emoji: '❄️', color: '#cfe6ef' },
  { id: 'maple-leaf', name: 'Maple leaf', emoji: '🍁', color: '#c96f33' },
  { id: 'lavender', name: 'Lavender', emoji: '💜', color: '#a58ec4' },
  { id: 'moon-thread', name: 'Moon thread', emoji: '🌙', color: '#d8d3e8' },
  { id: 'clover', name: 'Clover', emoji: '🍀', color: '#69a35c' },
  { id: 'feather', name: 'Feather', emoji: '🪶', color: '#b9c3cc' },
  { id: 'berry-ink', name: 'Berry ink', emoji: '🫐', color: '#6a5aa0' },
  { id: 'honey-wax', name: 'Honey wax', emoji: '🍯', color: '#e2a53f' },
  { id: 'star-anise', name: 'Star anise', emoji: '⭐', color: '#8c6d46' },
  { id: 'river-pebble', name: 'River pebble', emoji: '🪨', color: '#9aa0a6' },
  { id: 'birch-bark', name: 'Birch bark', emoji: '🤍', color: '#e8e2d6' },
  { id: 'wool-tuft', name: 'Wool tuft', emoji: '🐑', color: '#efe9df' },
] as const;

export const BOXES: readonly Box[] = [
  { id: 'kraft', name: 'Kraft box', color: '#b08968', tier: 0 },
  { id: 'shoebox', name: 'Shoebox', color: '#8d99ae', tier: 0 },
  { id: 'hatbox', name: 'Hatbox', color: '#b56576', tier: 0 },
  { id: 'crate', name: 'Little crate', color: '#7f5539', tier: 1 },
] as const;

export const WRAPS: readonly Wrap[] = [
  { id: 'plain-kraft', name: 'Plain kraft', color: '#c9a887', accent: '#b08968', pattern: 'plain', tier: 0 },
  { id: 'mint-stripe', name: 'Mint stripe', color: '#dff0e4', accent: '#8fc7a2', pattern: 'stripe', tier: 0 },
  { id: 'rose-dot', name: 'Rose dot', color: '#f7e4e6', accent: '#d98a9c', pattern: 'dot', tier: 0 },
  { id: 'sky-check', name: 'Sky check', color: '#e4eef7', accent: '#93b8d8', pattern: 'check', tier: 0 },
  { id: 'sage-leaf', name: 'Sage leaf', color: '#e9efdd', accent: '#8a9b6e', pattern: 'leaf', tier: 0 },
  { id: 'honey-wave', name: 'Honey wave', color: '#f9edd4', accent: '#dfae5c', pattern: 'wave', tier: 0 },
  { id: 'twine-buttons', name: 'Twine & buttons', color: '#e8dcc8', accent: '#7f5539', pattern: 'dot', tier: 1 },
  { id: 'gingham', name: 'Gingham picnic', color: '#f6e7e0', accent: '#c96f57', pattern: 'check', tier: 1 },
  { id: 'gilded', name: 'Gilded', color: '#f3e6c9', accent: '#c9a227', pattern: 'stripe', tier: 2 },
  { id: 'midnight-fox', name: 'Midnight fox', color: '#2b3a55', accent: '#e0955f', pattern: 'star', tier: 2 },
  { id: 'aurora', name: 'Aurora', color: '#243b4a', accent: '#7fd8c4', pattern: 'wave', tier: 3 },
  { id: 'constellation', name: 'Constellation', color: '#22223b', accent: '#f2cc8f', pattern: 'star', tier: 3 },
  { id: 'postmaster-seal', name: "Postmaster's seal", color: '#7f1d2d', accent: '#c9a227', pattern: 'seal', tier: 4 },
] as const;

export const RIBBONS: readonly Ribbon[] = [
  { id: 'twine', name: 'Twine', color: '#a98c67', tier: 0 },
  { id: 'red-satin', name: 'Red satin', color: '#c1443c', tier: 0 },
  { id: 'blue-cotton', name: 'Blue cotton', color: '#5c7fa3', tier: 0 },
  { id: 'sage-band', name: 'Sage band', color: '#8a9b6e', tier: 0 },
  { id: 'velvet-plum', name: 'Velvet plum', color: '#6d4967', tier: 1 },
  { id: 'rainbow-yarn', name: 'Rainbow yarn', color: '#d98a3d', tier: 1 },
  { id: 'gold-cord', name: 'Gold cord', color: '#c9a227', tier: 2 },
  { id: 'silver-thread', name: 'Silver thread', color: '#aeb8c2', tier: 3 },
] as const;

export const TRINKETS: readonly Trinket[] = [
  { id: 'tiny-acorn', name: 'Tiny acorn', emoji: '🌰', rarity: 'common', lore: 'Small now. Give it time.' },
  { id: 'smooth-pebble', name: 'Smooth pebble', emoji: '🪨', rarity: 'common', lore: 'A river worked on this for a hundred years.' },
  { id: 'paper-crane', name: 'Paper crane', emoji: '🕊️', rarity: 'common', lore: 'Folded slowly, on purpose.' },
  { id: 'lucky-button', name: 'Lucky button', emoji: '🔘', rarity: 'common', lore: 'Fell off something. Became something.' },
  { id: 'wax-seal', name: 'Wax seal', emoji: '🔏', rarity: 'common', lore: 'Pressed while the wax was still warm.' },
  { id: 'pressed-flower', name: 'Pressed flower', emoji: '🌸', rarity: 'common', lore: 'Spring, saved for later.' },
  { id: 'tiny-bell', name: 'Tiny bell', emoji: '🔔', rarity: 'common', lore: 'Rings only for good news.' },
  { id: 'clover-charm', name: 'Clover charm', emoji: '🍀', rarity: 'common', lore: 'Three leaves of luck and one of hope.' },
  { id: 'sea-glass-heart', name: 'Sea-glass heart', emoji: '💚', rarity: 'uncommon', lore: 'The ocean sands every edge soft.' },
  { id: 'brass-compass', name: 'Brass compass', emoji: '🧭', rarity: 'uncommon', lore: 'Points wherever you were headed anyway.' },
  { id: 'snow-globe', name: 'Mini snow globe', emoji: '🫙', rarity: 'uncommon', lore: 'A tiny storm you can hold.' },
  { id: 'honey-jar', name: 'Honey jar', emoji: '🍯', rarity: 'uncommon', lore: 'Sweetness keeps.' },
  { id: 'fox-charm', name: 'Fox charm', emoji: '🦊', rarity: 'uncommon', lore: 'Sly, but on your side.' },
  { id: 'moon-shard', name: 'Moon shard', emoji: '🌙', rarity: 'rare', lore: 'Fell off the crescent. The moon says keep it.' },
  { id: 'golden-pinecone', name: 'Golden pinecone', emoji: '🏆', rarity: 'rare', lore: 'The forest gives one of these a season.' },
] as const;

export const REACTIONS: readonly Reaction[] = [
  { id: 'loved', emoji: '❤️', label: 'Loved it' },
  { id: 'touched', emoji: '🥹', label: "I'm touched" },
  { id: 'smile', emoji: '😄', label: 'Made me smile' },
  { id: 'beautiful', emoji: '✨', label: "It's beautiful" },
  { id: 'thanks', emoji: '🤗', label: 'Thank you' },
] as const;

export type StreakTier = { tier: number; days: number; label: string };

/** Cosmetic unlock ladder. Tier 0 is the starter set. */
export const STREAK_TIERS: readonly StreakTier[] = [
  { tier: 1, days: 3, label: 'Twine & Buttons set' },
  { tier: 2, days: 7, label: 'Gilded set' },
  { tier: 3, days: 14, label: 'Aurora set' },
  { tier: 4, days: 30, label: "Postmaster's Seal" },
] as const;

export function tierForStreak(bestStreak: number): number {
  let tier = 0;
  for (const t of STREAK_TIERS) if (bestStreak >= t.days) tier = t.tier;
  return tier;
}

const byId = <T extends { id: string }>(items: readonly T[]) =>
  new Map(items.map((item) => [item.id, item]));

export const MATERIAL_BY_ID = byId(MATERIALS);
export const BOX_BY_ID = byId(BOXES);
export const WRAP_BY_ID = byId(WRAPS);
export const RIBBON_BY_ID = byId(RIBBONS);
export const TRINKET_BY_ID = byId(TRINKETS);
export const REACTION_BY_ID = byId(REACTIONS);

export const RARITY_WEIGHT: Record<Rarity, number> = {
  common: 78,
  uncommon: 19,
  rare: 3,
};

/** Hard caps applied server-side to any reported gather haul. */
export const GATHER_LIMITS = {
  maxPerMaterial: 15,
  maxTotal: 40,
} as const;

export const NOTE_MAX_LENGTH = 280;
export const SENDS_PER_DAY = 3;
