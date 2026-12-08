// @ts-check

export const DESSERT_CATEGORY_SLUG = "les-desserts";
const DESSERT_STORAGE_KEY = "courteau_dessert_upsell_dismissed";
const DESSERT_NAME_ALIASES = new Set([
  "les-desserts",
  "les desserts",
  "desserts",
  "dessert",
]);

let sessionDismissedInMemory = false;

/**
 * Normalizes a category slug or name for comparison.
 * @param {unknown} value
 * @returns {string}
 */
export function normalizeCategorySlug(value) {
  return String(value || "")
    .trim()
    .replace(/^\/+/, "")
    .toLowerCase();
}

/** @param {Record<string, any>} entry */
function extractEntryId(entry) {
  const sub = entry.item || {};
  return String(entry.id || entry._id || sub._id || "");
}

/** @param {Record<string, any>} entry */
function extractEntryCategoryObj(entry) {
  const sub = entry.item || {};
  const raw = entry.category || sub.category;
  return raw && typeof raw === "object" ? raw : null;
}

/** @param {Record<string, any>} entry */
function extractEntryCategoryId(entry) {
  const obj = extractEntryCategoryObj(entry);
  if (obj) return String(obj._id || "");
  const sub = entry.item || {};
  return String(entry.category || sub.category || "");
}

/** @param {Record<string, any>} entry */
function extractEntrySlug(entry) {
  const obj = extractEntryCategoryObj(entry);
  const sub = entry.item || {};
  return normalizeCategorySlug(
    entry.categorySlug || (obj ? obj.slug : "") || sub.categorySlug,
  );
}

/** @param {Record<string, any>} entry */
function extractEntryCategoryName(entry) {
  const obj = extractEntryCategoryObj(entry);
  const sub = entry.item || {};
  return normalizeCategorySlug(
    entry.categoryName || (obj ? obj.name : "") || sub.categoryName,
  );
}

/**
 * Checks whether a single basket or reward entry belongs to `/les-desserts`.
 * @param {Record<string, any> | null | undefined} entry
 * @param {string | null} [dessertCategoryId]
 * @param {Set<string>} [dessertItemIds]
 * @returns {boolean}
 */
export function isDessertEntry(
  entry,
  dessertCategoryId = null,
  dessertItemIds = new Set(),
) {
  if (!entry || typeof entry !== "object") return false;
  const itemId = extractEntryId(entry);
  if (itemId && dessertItemIds.has(itemId)) return true;
  if (
    dessertCategoryId &&
    extractEntryCategoryId(entry) === String(dessertCategoryId)
  ) {
    return true;
  }
  if (extractEntrySlug(entry) === DESSERT_CATEGORY_SLUG) return true;
  return DESSERT_NAME_ALIASES.has(extractEntryCategoryName(entry));
}

/**
 * Unwraps raw API response from `/menuItems/category/slug/les-desserts`.
 * @param {unknown} rawPayload
 * @returns {Record<string, any>[]}
 */
function unwrapCatalogList(rawPayload) {
  if (Array.isArray(rawPayload)) return rawPayload;
  if (!rawPayload || typeof rawPayload !== "object") return [];
  const record = /** @type {Record<string, any>} */ (rawPayload);
  const candidate = record.data || record.menuItems || record.menu_items;
  return Array.isArray(candidate) ? candidate : [];
}

/** @param {Record<string, any>[]} catalog */
function extractCatalogCategoryId(catalog) {
  const first = catalog[0];
  if (!first) return null;
  const item = first.menuItem || first;
  const cat = item.category;
  const id = cat && typeof cat === "object" ? cat._id : cat;
  return id ? String(id) : null;
}

/** @param {Record<string, any>[]} catalog */
function extractCatalogItemIds(catalog) {
  const ids = catalog
    .map((entry) => {
      const item = entry && entry.menuItem ? entry.menuItem : entry || {};
      return String(item._id || item.id || "");
    })
    .filter(Boolean);
  return new Set(ids);
}

/**
 * Determines whether the basket already contains at least one item from `/les-desserts`.
 * @param {{ items?: Record<string, any>[], rewards?: Record<string, any>[] } | null | undefined} basket
 * @param {unknown} [dessertCatalog]
 * @returns {boolean}
 */
export function hasDessertInBasket(basket, dessertCatalog = []) {
  const safeBasket = basket || {};
  const catalog = unwrapCatalogList(dessertCatalog);
  const categoryId = extractCatalogCategoryId(catalog);
  const itemIds = extractCatalogItemIds(catalog);
  const items = Array.isArray(safeBasket.items) ? safeBasket.items : [];
  const rewards = Array.isArray(safeBasket.rewards) ? safeBasket.rewards : [];
  return [...items, ...rewards].some((entry) =>
    isDessertEntry(entry, categoryId, itemIds),
  );
}

/**
 * Computes the lowest positive starting price for a menu item.
 * @param {Record<string, any>} item
 * @returns {number}
 */
function resolveStartingPrice(item) {
  const prices = Array.isArray(item.prices) ? item.prices : [];
  const validPrices = prices
    .map((entry) => Number(entry && entry.price))
    .filter((val) => Number.isFinite(val) && val > 0);
  if (validPrices.length > 0) return Math.min(...validPrices);
  const fallback = Number(item.price);
  return Number.isFinite(fallback) && fallback > 0 ? fallback : 0;
}

/** @param {Record<string, any>} entry */
function normalizeCatalogEntry(entry) {
  const safeEntry = entry || {};
  const item = safeEntry.menuItem ? safeEntry.menuItem : safeEntry;
  const available =
    safeEntry.availability ?? item.availability ?? item.is_available ?? true;
  return { item, available };
}

/** @param {{ item: Record<string, any>, available: unknown }} entry */
function isAvailableCatalogItem({ item, available }) {
  const id = item._id || item.id;
  return available !== false && Boolean(id) && Boolean(item.name);
}

/**
 * @param {{ item: Record<string, any> }} left
 * @param {{ item: Record<string, any> }} right
 */
function compareCatalogOrder(left, right) {
  const leftOrder = Number(left.item.order);
  const rightOrder = Number(right.item.order);
  const a = Number.isFinite(leftOrder) ? leftOrder : Infinity;
  const b = Number.isFinite(rightOrder) ? rightOrder : Infinity;
  return a - b;
}

/** @param {{ item: Record<string, any> }} wrapped */
function toSuggestedDessert({ item }) {
  const cat = item.category;
  const categoryName =
    cat && typeof cat === "object" && cat.name ? cat.name : "Les desserts";
  return {
    id: String(item._id || item.id),
    name: String(item.name || ""),
    slug: String(item.slug || ""),
    image: String(item.image || ""),
    description: String(item.description || ""),
    price: resolveStartingPrice(item),
    categoryName: String(categoryName),
  };
}

/**
 * Extracts and sorts mouth-watering dessert suggestions for the upsell modal.
 * @param {unknown} rawPayload
 * @param {number} [limit]
 * @returns {Array<{ id: string, name: string, slug: string, image: string, description: string, price: number, categoryName: string }>}
 */
export function extractSuggestedDesserts(rawPayload, limit = 4) {
  return unwrapCatalogList(rawPayload)
    .map(normalizeCatalogEntry)
    .filter(isAvailableCatalogItem)
    .sort(compareCatalogOrder)
    .slice(0, Math.max(1, limit))
    .map(toSuggestedDessert);
}

/**
 * Returns true if the user already dismissed the dessert modal during the current session.
 * @param {{ getItem?: (key: string) => string | null } | null} [storage]
 * @returns {boolean}
 */
export function isDessertModalDismissedForSession(storage = null) {
  if (sessionDismissedInMemory) return true;
  if (!storage || typeof storage.getItem !== "function") return false;
  try {
    return storage.getItem(DESSERT_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * Marks the dessert modal as dismissed for the current session.
 * @param {{ setItem?: (key: string, value: string) => void } | null} [storage]
 */
export function markDessertModalDismissedForSession(storage = null) {
  sessionDismissedInMemory = true;
  if (!storage || typeof storage.setItem !== "function") return;
  try {
    storage.setItem(DESSERT_STORAGE_KEY, "1");
  } catch {
    // Ignore storage quota or private mode errors.
  }
}

/**
 * Resets the session dismissal state (used in tests or on session reset).
 * @param {{ removeItem?: (key: string) => void } | null} [storage]
 */
export function resetDessertModalSession(storage = null) {
  sessionDismissedInMemory = false;
  if (!storage || typeof storage.removeItem !== "function") return;
  try {
    storage.removeItem(DESSERT_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}
