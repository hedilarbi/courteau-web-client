// @ts-check

export const AUTO_GIFT_OFFER_TYPES = Object.freeze([
  "free_item",
  "buy_one_get_one",
  "mystery_gift",
]);

/** @param {unknown} value @returns {Record<string, any> | null} */
function asRecord(value) {
  return value && typeof value === "object"
    ? /** @type {Record<string, any>} */ (value)
    : null;
}

/** @param {unknown} value @returns {string} */
function readId(value) {
  const rec = asRecord(value);
  if (rec) return String(rec._id || rec.id || "").trim();
  return value ? String(value).trim() : "";
}

/** @param {unknown} value @returns {string} */
function normalizeSizeKey(value) {
  const rec = asRecord(value);
  const raw = rec ? rec.size : value;
  return String(raw || "")
    .trim()
    .toLowerCase();
}

/** Counts non-gift entries so gifts are never auto-added to an empty cart. @param {Record<string, any>} opts */
function countNonGiftEntries(opts) {
  const items = Array.isArray(opts.basketItems) ? opts.basketItems : [];
  const offers = Array.isArray(opts.basketOffers) ? opts.basketOffers : [];
  const rewards = Array.isArray(opts.basketRewards) ? opts.basketRewards : [];
  const paidItems = items.filter((it) => it && !it.isSmartOfferFreeItem).length;
  return paidItems + offers.length + rewards.length;
}

/** @param {unknown} entry */
function parsePopulatedOption(entry) {
  const raw = asRecord(entry);
  const item = raw ? asRecord(raw.item) : null;
  if (!item || !item.name) return null;
  const id = readId(item);
  if (!id) return null;
  return { item, id, size: String(raw?.size || "").trim() };
}

/**
 * Resolves populated gift choices (`freeItems` first, falling back to `freeItem`).
 * @param {Record<string, any> | null | undefined} smartOffer
 */
export function resolvePopulatedGiftOptions(smartOffer) {
  if (!smartOffer) return [];
  const rawList = Array.isArray(smartOffer.freeItems)
    ? smartOffer.freeItems
    : [];
  const fromList = rawList
    .map(parsePopulatedOption)
    .filter((entry) => entry !== null);
  if (fromList.length > 0) return fromList;
  const singleItem = asRecord(smartOffer.freeItem);
  if (!singleItem) return [];
  const fallback = parsePopulatedOption({
    item: singleItem,
    size: smartOffer.giftItemSize,
  });
  return fallback ? [fallback] : [];
}

const FREE_BENEFIT_FLAGS = [
  "isSmartOfferFreeItem",
  "isSubscriptionFreeItem",
  "isBirthdayFreeItem",
  "isBundleItem",
  "isGlobalOfferFreeItem",
  "isGamificationFreeItem",
];

/**
 * Checks whether a single basket item is a paid BOGO trigger match.
 * @param {unknown} entry
 * @param {string} triggerId
 * @param {string} expectedSize
 * @returns {boolean}
 */
function isPaidTriggerMatch(entry, triggerId, expectedSize) {
  const item = asRecord(entry);
  if (!item || FREE_BENEFIT_FLAGS.some((flag) => Boolean(item[flag]))) {
    return false;
  }
  const itemId = readId(item.id || item.item || item._id);
  if (itemId !== triggerId) return false;
  return !expectedSize || normalizeSizeKey(item.size) === expectedSize;
}

/**
 * Checks whether a paid BOGO trigger item is currently in the basket.
 * @param {unknown} basketItems
 * @param {Record<string, any>} smartOffer
 * @returns {boolean}
 */
function hasPaidBogoTrigger(basketItems, smartOffer) {
  const triggerId = readId(smartOffer.triggerItem);
  if (!triggerId || !Array.isArray(basketItems)) return false;
  const expectedSize = normalizeSizeKey(smartOffer.triggerItemSize);
  return basketItems.some((entry) =>
    isPaidTriggerMatch(entry, triggerId, expectedSize),
  );
}

/**
 * Resolves minimum subtotal threshold required for a gift offer.
 * @param {Record<string, any>} smartOffer
 * @returns {number}
 */
function resolveGiftThreshold(smartOffer) {
  if (smartOffer.offerType === "mystery_gift") {
    return Math.max(
      0,
      Number(smartOffer.mysteryThreshold || smartOffer.bonusThreshold) || 0,
    );
  }
  return Math.max(0, Number(smartOffer.bonusThreshold) || 0);
}

/**
 * Verifies base eligibility before checking thresholds and BOGO triggers.
 * @param {Record<string, any>} opts
 * @returns {boolean}
 */
function hasBaseGiftEligibility(opts) {
  const offer = opts.smartOffer;
  if (!opts.smartOfferActivated || !offer) return false;
  if (!AUTO_GIFT_OFFER_TYPES.includes(String(offer.offerType || ""))) {
    return false;
  }
  return (
    countNonGiftEntries(opts) > 0 &&
    resolvePopulatedGiftOptions(offer).length > 0
  );
}

/**
 * Determines whether an active gift offer currently qualifies for auto-add.
 * @param {Record<string, any>} [params]
 * @returns {boolean}
 */
export function isGiftOfferEligibleForAutoAdd(params) {
  const opts = params || {};
  if (!hasBaseGiftEligibility(opts)) return false;
  const offer = /** @type {Record<string, any>} */ (opts.smartOffer);
  if ((Number(opts.basketSubtotal) || 0) < resolveGiftThreshold(offer)) {
    return false;
  }
  if (offer.offerType === "buy_one_get_one") {
    return hasPaidBogoTrigger(opts.basketItems, offer);
  }
  return true;
}

/**
 * Finds the matching price entry and canonical size on a populated menu item.
 * @param {Record<string, any>} item
 * @param {string} preferredSize
 */
function resolveCanonicalPriceAndSize(item, preferredSize) {
  const prices = Array.isArray(item.prices) ? item.prices : [];
  const preferredKey = normalizeSizeKey(preferredSize);
  const matched = preferredKey
    ? prices.find((entry) => normalizeSizeKey(entry?.size) === preferredKey)
    : prices[0];
  const fallback = matched || prices[0] || null;
  const size = String(fallback?.size || preferredSize || "").trim();
  const basePrice = Math.max(0, Number(fallback?.price) || 0);
  return { size, basePrice };
}

/**
 * Builds category fields safely from a populated or unpopulated category field.
 * @param {unknown} rawCategory
 */
function readCategoryFields(rawCategory) {
  const cat = asRecord(rawCategory);
  return {
    category: readId(rawCategory) || null,
    categoryName: String(cat?.name || ""),
    categorySlug: String(cat?.slug || ""),
  };
}

/**
 * Builds the zero-priced basket item payload for auto-adding a smart offer gift.
 * @param {Record<string, any> | null | undefined} smartOffer
 */
export function buildAutoAddedGiftBasketPayload(smartOffer) {
  const first = resolvePopulatedGiftOptions(smartOffer)[0];
  if (!first || !smartOffer) return null;

  const { item, id, size: optionSize } = first;
  const { size, basePrice } = resolveCanonicalPriceAndSize(item, optionSize);
  const categoryFields = readCategoryFields(item.category);

  return {
    id,
    name: String(item.name || ""),
    image: String(item.image || ""),
    price: 0,
    basePrice,
    originalPrice: basePrice,
    subscriptionFreeItemExtraPrice: 0,
    birthdayFreeItemExtraPrice: 0,
    smartOfferFreeItemExtraPrice: 0,
    ...categoryFields,
    promoLocked: Boolean(item.promo_locked),
    size,
    lockedSize: optionSize || size || null,
    customization: [],
    comment: "",
    isSubscriptionFreeItem: false,
    isBirthdayFreeItem: false,
    isSmartOfferFreeItem: true,
    autoAddedSmartOfferGift: true,
    smartOfferGiftOfferId: readId(smartOffer._id),
  };
}

/**
 * Finds the auto-added gift UID when eligibility is lost, or returns null.
 * @param {Record<string, any>[]} items
 * @returns {{ type: "remove", uid: string } | { type: "noop" }}
 */
function buildAutoRevertAction(items) {
  const autoGift = items.find((item) =>
    Boolean(item?.isSmartOfferFreeItem && item?.autoAddedSmartOfferGift),
  );
  return autoGift?.uid
    ? { type: "remove", uid: String(autoGift.uid) }
    : { type: "noop" };
}

/**
 * Chooses between prompting selection (multiple gifts) or auto-adding (single gift).
 * @param {Record<string, any>} opts
 * @param {string} offerId
 */
function buildEligibleGiftAction(opts, offerId) {
  const options = resolvePopulatedGiftOptions(opts.smartOffer);
  if (options.length === 0) return { type: "noop" };
  if (options.length > 1) {
    return opts.announcedOfferId === offerId
      ? { type: "noop" }
      : {
          type: "prompt_choose",
          offerId,
          choiceCount: options.length,
          shouldAnnounce: true,
          hasMultipleChoices: true,
        };
  }
  const payload = buildAutoAddedGiftBasketPayload(opts.smartOffer);
  if (!payload) return { type: "noop" };
  return {
    type: "add",
    offerId,
    payload,
    shouldAnnounce: opts.announcedOfferId !== offerId,
    hasMultipleChoices: false,
  };
}

/**
 * Decides whether the basket needs an automatic gift addition, prompt, removal, or no change.
 * @param {Record<string, any>} [params]
 */
export function evaluateAutoGiftSyncAction(params) {
  const opts = params || {};
  const items = Array.isArray(opts.basketItems) ? opts.basketItems : [];
  if (!isGiftOfferEligibleForAutoAdd(opts)) return buildAutoRevertAction(items);

  const hasAnyGift = items.some((item) => Boolean(item?.isSmartOfferFreeItem));
  const offerId = readId(opts.smartOffer?._id);
  if (hasAnyGift || !offerId || opts.optedOutOfferId === offerId) {
    return { type: "noop" };
  }
  return buildEligibleGiftAction(opts, offerId);
}
