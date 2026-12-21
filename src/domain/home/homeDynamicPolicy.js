// @ts-check

const RESTAURANT_TIMEZONE = "America/Toronto";

/** @type {Record<string, number>} */
const WEEKDAY_SHORT_MAP = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

/** @type {Record<string, (targetId: string) => string>} */
const SLIDE_LINK_RESOLVERS = {
  menu: () => "/menu",
  offers: () => "/menu/offres",
  bundles: () => "/bundles",
  wheel: () => "/gamification",
  subscription: () => "/abonnement",
  menu_item: (targetId) =>
    targetId ? `/menu/articles/${encodeURIComponent(targetId)}` : "/menu",
  offer: (targetId) =>
    targetId ? `/menu/offres/${encodeURIComponent(targetId)}` : "/menu/offres",
  category: (targetId) =>
    targetId ? `/menu/${encodeURIComponent(targetId)}` : "/menu",
};

/**
 * Resolves destination URL for a back-office Home slide, or null when non-clickable.
 * @param {Record<string, any> | null | undefined} slide
 * @returns {string | null}
 */
export function resolveHomeSlideHref(slide) {
  const linkType = String(slide?.linkType || "none");
  if (linkType === "none") return null;
  const resolver = SLIDE_LINK_RESOLVERS[linkType];
  return resolver ? resolver(String(slide?.targetId || "").trim()) : null;
}

/**
 * Filters enabled BO slider slides with valid image URLs sorted by ascending `order`.
 * @param {unknown} homeSlides
 * @returns {Array<Record<string, any>>}
 */
export function normalizeActiveHomeSlides(homeSlides) {
  if (!Array.isArray(homeSlides)) return [];
  return homeSlides
    .filter(
      (slide) =>
        slide &&
        slide.enabled !== false &&
        typeof slide.image === "string" &&
        slide.image.trim(),
    )
    .slice()
    .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0));
}

/** @param {Date} [date] */
function resolveTorontoWeekday(date) {
  const target = date instanceof Date ? date : new Date();
  try {
    const shortName = new Intl.DateTimeFormat("en-US", {
      timeZone: RESTAURANT_TIMEZONE,
      weekday: "short",
    }).format(target);
    const mapped = WEEKDAY_SHORT_MAP[shortName];
    if (typeof mapped === "number") return mapped;
  } catch {
    // Fallback to host local day when timezone lookup fails.
  }
  return target.getDay();
}

/**
 * Extracts active menu items explicitly scheduled (`availableDays` non-empty) for today's weekday.
 * @param {unknown} items
 * @param {Date} [now]
 * @returns {Array<Record<string, any>>}
 */
export function extractDailyScheduledItems(items, now) {
  if (!Array.isArray(items)) return [];
  const today = resolveTorontoWeekday(now);
  return items.filter((item) => {
    if (!item || item.isActive === false) return false;
    const days = item.availableDays;
    return Array.isArray(days) && days.length > 0 && days.includes(today);
  });
}
