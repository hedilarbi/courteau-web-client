// @ts-check

/**
 * @typedef {{
 *   id: string,
 *   name: string,
 *   slug: string,
 *   image: string,
 *   description: string,
 *   price: number,
 *   categoryId: string,
 *   categoryName: string,
 *   categorySlug: string,
 * }} SuggestionItem
 */

/**
 * @typedef {{
 *   id: string,
 *   name: string,
 *   slug: string,
 *   image: string,
 *   items: SuggestionItem[],
 * }} SuggestionCategory
 */

/**
 * @typedef {{
 *   enabled: boolean,
 *   categoryIds: string[],
 *   categories: SuggestionCategory[],
 * }} CartSuggestionsConfig
 */

/**
 * Resolves a single basket entry quantity safely.
 * @param {Record<string, any>} item
 * @returns {number}
 */
function resolveBasketItemQuantity(item) {
  const rawQty = item.qty !== undefined ? item.qty : item.quantity;
  const parsed = Number(rawQty);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

/**
 * Counts how many units of a given menu item are currently in the basket.
 * @param {unknown} basketItems
 * @param {string | number} menuItemId
 * @returns {number}
 */
export function countItemInBasket(basketItems, menuItemId) {
  const targetId = String(menuItemId || "").trim();
  if (!targetId || !Array.isArray(basketItems)) return 0;

  return basketItems.reduce((total, entry) => {
    if (!entry || typeof entry !== "object") return total;
    const item = /** @type {Record<string, any>} */ (entry);
    const nestedId =
      item.item && typeof item.item === "object" ? item.item._id : "";
    const itemId = String(
      item.id || item._id || item.menuItemId || nestedId || "",
    ).trim();
    return itemId === targetId
      ? total + resolveBasketItemQuantity(item)
      : total;
  }, 0);
}

/**
 * Safely casts an unknown value to a plain object record or null.
 * @param {unknown} value
 * @returns {Record<string, any> | null}
 */
function asRecord(value) {
  return value && typeof value === "object"
    ? /** @type {Record<string, any>} */ (value)
    : null;
}

/**
 * Safely coerces an unknown value to string.
 * @param {unknown} value
 * @returns {string}
 */
function readText(value) {
  return value === undefined || value === null ? "" : String(value);
}

/**
 * Extracts a trimmed entity ID (`id` or `_id`) from a record.
 * @param {Record<string, any>} record
 * @returns {string}
 */
function readEntityId(record) {
  return (readText(record.id) || readText(record._id)).trim();
}

/**
 * Resolves a finite non-negative price for a suggestion item.
 * @param {Record<string, any>} rawItem
 * @returns {number}
 */
function resolveSuggestionPrice(rawItem) {
  const candidates = [Number(rawItem.price), Number(rawItem.startingPrice)];
  const matched = candidates.find((val) => Number.isFinite(val) && val >= 0);
  return matched !== undefined ? Number(matched.toFixed(2)) : 0;
}

/**
 * Normalizes a raw suggestion item DTO or returns null when invalid.
 * @param {unknown} rawEntry
 * @param {string} fallbackCategoryName
 * @returns {SuggestionItem | null}
 */
function normalizeSuggestionItem(rawEntry, fallbackCategoryName) {
  const rawItem = asRecord(rawEntry);
  if (!rawItem) return null;
  const id = readEntityId(rawItem);
  if (!id) return null;

  return {
    id,
    name: readText(rawItem.name),
    slug: readText(rawItem.slug),
    image: readText(rawItem.image),
    description: readText(rawItem.description),
    price: resolveSuggestionPrice(rawItem),
    categoryId: readText(rawItem.categoryId),
    categoryName: readText(rawItem.categoryName) || fallbackCategoryName,
    categorySlug: readText(rawItem.categorySlug),
  };
}

/**
 * Normalizes a raw suggestion category DTO or drops empty/invalid categories.
 * @param {unknown} rawEntry
 * @returns {SuggestionCategory | null}
 */
function normalizeSuggestionCategory(rawEntry) {
  const rawCategory = asRecord(rawEntry);
  if (!rawCategory) return null;
  const id = readEntityId(rawCategory);
  if (!id) return null;

  const name = readText(rawCategory.name);
  const rawItems = Array.isArray(rawCategory.items) ? rawCategory.items : [];
  /** @type {SuggestionItem[]} */
  const items = rawItems.flatMap((entry) => {
    const normalized = normalizeSuggestionItem(entry, name);
    return normalized ? [normalized] : [];
  });
  if (items.length === 0) return null;

  return {
    id,
    name,
    slug: readText(rawCategory.slug),
    image: readText(rawCategory.image),
    items,
  };
}

/** @param {unknown} rawData @returns {Record<string, any>} */
function unwrapSuggestionsPayload(rawData) {
  if (!rawData || typeof rawData !== "object") return {};
  const rec = /** @type {Record<string, any>} */ (rawData);
  const nested = rec.data;
  return nested && typeof nested === "object"
    ? /** @type {Record<string, any>} */ (nested)
    : rec;
}

/**
 * Normalizes the `/api/settings/cart-suggestions` payload into a strict config DTO.
 * @param {unknown} rawData
 * @returns {CartSuggestionsConfig}
 */
export function normalizeCartSuggestionsPayload(rawData) {
  const safe = unwrapSuggestionsPayload(rawData);
  const rawCategories = Array.isArray(safe.categories) ? safe.categories : [];
  /** @type {SuggestionCategory[]} */
  const categories = [];
  for (const rawCategory of rawCategories) {
    const normalized = normalizeSuggestionCategory(rawCategory);
    if (normalized) categories.push(normalized);
  }
  const rawIds = Array.isArray(safe.categoryIds) ? safe.categoryIds : [];

  return {
    enabled: safe.enabled === true,
    categoryIds: rawIds
      .map((entry) => String(entry || "").trim())
      .filter(Boolean),
    categories,
  };
}

/**
 * Returns true if at least one suggestion category contains an item.
 * @param {unknown} categories
 * @returns {boolean}
 */
export function hasAvailableSuggestionItems(categories) {
  if (!Array.isArray(categories) || categories.length === 0) return false;
  return categories.some(
    (category) =>
      Boolean(category) &&
      Array.isArray(category.items) &&
      category.items.length > 0,
  );
}

/**
 * Determines whether clicking checkout should open the cart suggestions modal.
 * @param {{
 *   skipSuggestionsCheck?: boolean,
 *   suggestionsCompleted?: boolean,
 *   suggestionsConfig?: { enabled?: boolean, categories?: Array<{ items?: unknown[] }> } | null,
 * }} [options]
 * @returns {boolean}
 */
export function shouldOpenCartSuggestions(options = {}) {
  const {
    skipSuggestionsCheck = false,
    suggestionsCompleted = false,
    suggestionsConfig = null,
  } = options;
  if (skipSuggestionsCheck === true || suggestionsCompleted === true) {
    return false;
  }
  if (!suggestionsConfig || suggestionsConfig.enabled !== true) {
    return false;
  }
  return hasAvailableSuggestionItems(suggestionsConfig.categories);
}

/**
 * Resolves the active category ID, falling back to the first category or empty string.
 * @param {unknown} categories
 * @param {string | null | undefined} activeCategoryId
 * @returns {string}
 */
export function resolveSelectedSuggestionCategoryId(
  categories,
  activeCategoryId,
) {
  if (!Array.isArray(categories) || categories.length === 0) return "";
  const target = String(activeCategoryId || "");
  const matched = categories.find((cat) => cat && cat.id === target);
  if (matched && matched.id) return String(matched.id);
  const first = categories[0];
  return first && first.id ? String(first.id) : "";
}

/**
 * Returns the suggestion items belonging to the currently resolved active category.
 * @param {SuggestionCategory[] | unknown} categories
 * @param {string | null | undefined} activeCategoryId
 * @returns {SuggestionItem[]}
 */
export function getVisibleSuggestionItems(categories, activeCategoryId) {
  if (!Array.isArray(categories) || categories.length === 0) return [];
  const selectedId = resolveSelectedSuggestionCategoryId(
    categories,
    activeCategoryId,
  );
  if (!selectedId) return [];
  const category = categories.find((cat) => cat && cat.id === selectedId);
  return category && Array.isArray(category.items) ? category.items : [];
}

/**
 * Interleaves items across all suggestion categories in round-robin order without duplicates.
 * @param {SuggestionCategory[] | unknown} categories
 * @returns {SuggestionItem[]}
 */
export function getMixedSuggestionItems(categories) {
  if (!Array.isArray(categories) || categories.length === 0) return [];
  const lists = categories
    .map((cat) => (cat && Array.isArray(cat.items) ? cat.items : []))
    .filter((list) => list.length > 0);
  const maxLen = Math.max(0, ...lists.map((list) => list.length));
  /** @type {Set<string>} */
  const seen = new Set();
  /** @type {SuggestionItem[]} */
  const mixed = [];

  for (let i = 0; i < maxLen; i += 1) {
    for (const list of lists) {
      const item = list[i];
      if (!item || !item.id || seen.has(item.id)) continue;
      seen.add(item.id);
      mixed.push(item);
    }
  }
  return mixed;
}
