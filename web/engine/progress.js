// The player's progress, as plain JSON (saved on the phone by js/storage.js).
// Pure functions only.
//   { v: 1, unlocked: 3, best: { "1": { stars: 3, ms: 41000 } }, settings: {...} }

import { SETTINGS_DEFAULTS, RULES } from './rules.js';

export function emptyProgress() {
  return { v: 1, unlocked: 1, best: {}, settings: { ...SETTINGS_DEFAULTS } };
}

/**
 * Clean up whatever was loaded from storage. Anything missing or broken falls
 * back to a fresh value, so a damaged save never stops the game from opening.
 */
export function cleanProgress(raw, levelCount) {
  const p = emptyProgress();
  if (!raw || typeof raw !== 'object') return p;
  if (Number.isInteger(raw.unlocked)) p.unlocked = Math.min(Math.max(raw.unlocked, 1), levelCount);
  if (raw.best && typeof raw.best === 'object') {
    for (const [k, v] of Object.entries(raw.best)) {
      const n = Number(k);
      if (!Number.isInteger(n) || n < 1 || n > levelCount || !v || typeof v !== 'object') continue;
      const stars = Number.isInteger(v.stars) ? Math.min(Math.max(v.stars, 0), RULES.starsMax) : 0;
      const ms = Number.isFinite(v.ms) && v.ms > 0 ? Math.round(v.ms) : null;
      p.best[n] = { stars, ms };
      if (n + 1 > p.unlocked) p.unlocked = Math.min(n + 1, levelCount);
    }
  }
  if (raw.settings && typeof raw.settings === 'object') {
    for (const k of Object.keys(SETTINGS_DEFAULTS)) {
      if (typeof raw.settings[k] === typeof SETTINGS_DEFAULTS[k]) p.settings[k] = raw.settings[k];
    }
  }
  return p;
}

/** R15: a win keeps the best stars and best time, and opens the next level. */
export function recordWin(progress, n, stars, ms, levelCount) {
  const old = progress.best[n];
  const best = {
    stars: Math.max(stars, old ? old.stars : 0),
    ms: old && old.ms ? Math.min(old.ms, ms) : ms,
  };
  return {
    ...progress,
    best: { ...progress.best, [n]: best },
    unlocked: Math.min(Math.max(progress.unlocked, n + 1), levelCount),
  };
}

/** R15: levels open in order; any opened level can be played again. */
export const isOpen = (progress, n) => n >= 1 && n <= progress.unlocked;

export const totalStars = (progress) => Object.values(progress.best).reduce((s, b) => s + b.stars, 0);

/** "1:05" style time. */
export function formatTime(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}
