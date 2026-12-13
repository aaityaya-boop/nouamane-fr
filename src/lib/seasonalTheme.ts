/**
 * ONE SWITCH for the whole "Les Fêtes NAY 2026" look (intro, snow, ornaments, red banner,
 * /noel page, ribbons on product cards, winter backdrops).
 *
 *   true  → the event design shows while the event is scheduled/running (or with ?ny=preview)
 *   false → the standard NAY website, exactly as before the event
 *
 * Holiday PRICES are separate: they are controlled in Admin → "Les Fêtes NAY" and restore
 * themselves automatically after 31/12/2026 23:59:59 GMT.
 * Full removal guide: docs/FETES_NAY_2026_EVENT.md
 */
export const SEASONAL_DESIGN_ENABLED = true;
