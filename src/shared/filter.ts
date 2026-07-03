/** Note safety filter. Runs client-side for instant feedback and server-side as the
 * actual gate (the client is untrusted). Blocks contact info, links, and hostile
 * language; errs toward allowing warm, ordinary text. */

import { NOTE_MAX_LENGTH } from './catalog';

export type FilterVerdict =
  | { ok: true; cleaned: string }
  | { ok: false; reason: FilterReason; message: string };

export type FilterReason = 'empty' | 'length' | 'link' | 'contact' | 'language';

const LINK_PATTERNS: readonly RegExp[] = [
  /https?:\/\//i,
  /\bwww\.[^\s]/i,
  /\b[a-z0-9-]+\.(com|net|org|io|gg|ly|me|co|app|xyz|info|biz|tv|cc)\b/i,
  /\bdiscord\.?gg\b/i,
  /\bbit\.?ly\b/i,
];

const CONTACT_PATTERNS: readonly RegExp[] = [
  /\b[\w.+-]+@[\w-]+\.[a-z]{2,}\b/i, // email
  /(?<!\d)(\+?\d[\d\s().-]{7,}\d)(?!\d)/, // phone-shaped digit runs
  /\b(telegram|whatsapp|signal|snapchat|kik)\b\s*[:@]?/i,
];

/** Deliberately short: unmistakably hostile terms and slurs only. Matched on
 * word boundaries after leetspeak normalization, so "class" or "assess" pass. */
const BLOCKED_WORDS: readonly string[] = [
  'fuck', 'fucking', 'fucker', 'shit', 'bitch', 'cunt', 'asshole', 'dick', 'cock',
  'pussy', 'whore', 'slut', 'faggot', 'fag', 'nigger', 'nigga', 'retard', 'retarded',
  'rape', 'nazi', 'kys', 'kill yourself',
];

const LEET_MAP: Record<string, string> = {
  '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', '$': 's', '!': 'i',
};

function normalizeForWordCheck(text: string): string {
  let out = text.toLowerCase();
  out = out.replace(/[0134578@$!]/g, (ch) => LEET_MAP[ch] ?? ch);
  out = out.replace(/(.)\1{2,}/g, '$1'); // collapse looong runs ("fuuuuck" → "fuck"); doubles stay
  return out;
}

function containsBlockedWord(text: string): boolean {
  const normalized = normalizeForWordCheck(text);
  return BLOCKED_WORDS.some((word) =>
    new RegExp(`(^|[^a-z])${word.replace(/ /g, '[^a-z]+')}([^a-z]|$)`).test(normalized)
  );
}

/** Clean up whitespace and control characters without judging content. */
export function tidyNote(raw: string): string {
  return raw
    // eslint-disable-next-line no-control-regex -- stripping control chars is the point
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200D\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function checkNote(raw: string): FilterVerdict {
  const cleaned = tidyNote(raw);
  if (cleaned.length === 0) {
    return { ok: false, reason: 'empty', message: 'Write a little something first.' };
  }
  if (cleaned.length > NOTE_MAX_LENGTH) {
    return {
      ok: false,
      reason: 'length',
      message: `Keep it under ${NOTE_MAX_LENGTH} characters — it's a gift tag, not a letter.`,
    };
  }
  // contact first: an email would otherwise trip the bare-domain link pattern
  if (CONTACT_PATTERNS.some((p) => p.test(cleaned))) {
    return {
      ok: false,
      reason: 'contact',
      message: 'No contact details — parcels stay between strangers.',
    };
  }
  if (LINK_PATTERNS.some((p) => p.test(cleaned))) {
    return { ok: false, reason: 'link', message: 'Links can’t ride along in parcels.' };
  }
  if (containsBlockedWord(cleaned)) {
    return { ok: false, reason: 'language', message: 'Keep it kind — this is a gift.' };
  }
  return { ok: true, cleaned };
}
