/**
 * Mapping niveau de palier (1-8) → chemin de l'image du badge correspondant.
 * Source : backend `PerformanceTier` (Éphèbe → Olympien).
 */
const BADGE_BY_LEVEL: Record<number, string> = {
  1: '/images/badges/ephebe-grec.webp',
  2: '/images/badges/argonaute.webp',
  3: '/images/badges/hoplite-grec.webp',
  4: '/images/badges/myrmidon-grec.webp',
  5: '/images/badges/spartiate.webp',
  6: '/images/badges/heros-grec.webp',
  7: '/images/badges/dieu.webp',
  8: '/images/badges/olympien-grec.webp',
};

export function tierBadgeUrl(level: number | null | undefined): string {
  const lvl = Math.max(1, Math.min(8, Number(level) || 1));
  return BADGE_BY_LEVEL[lvl];
}
