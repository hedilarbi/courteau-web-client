// @ts-check

/**
 * Extracts a menu item reference from a single freeItems entry.
 * @param {Record<string, any> | null | undefined} entry
 * @returns {{ item: Record<string, any>, size: string } | null}
 */
function toGiftEntry(entry) {
  const item = entry?.item;
  if (!item || typeof item !== "object" || !item._id) return null;
  return { item, size: String(entry.size || "").trim() };
}

/**
 * Resolves the primary menu item entry attached to a Wheel/Raffle free_item offer.
 * @param {Record<string, any> | null | undefined} offer
 * @returns {{ item: Record<string, any>, size: string } | null}
 */
function resolveGiftMenuEntry(offer) {
  if (!offer || typeof offer !== "object") return null;
  if (Array.isArray(offer.freeItems)) {
    for (const entry of offer.freeItems) {
      const resolved = toGiftEntry(entry);
      if (resolved) return resolved;
    }
  }
  return toGiftEntry({ item: offer.freeItem, size: offer.giftItemSize });
}

/**
 * Picks size label and base price from a menu item's prices array.
 * @param {Record<string, any>} item
 * @param {string} preferredSize
 * @returns {{ basePrice: number, sizeLabel: string }}
 */
function resolveGiftPricing(item, preferredSize) {
  const prices = Array.isArray(item.prices) ? item.prices : [];
  const lower = preferredSize.toLowerCase();
  const matched =
    (lower
      ? prices.find(
          (row) =>
            String(row?.size || "")
              .trim()
              .toLowerCase() === lower,
        )
      : null) || prices[0];
  const basePrice = Number(matched?.price ?? item.price) || 0;
  const sizeLabel = String(matched?.size || preferredSize || "Standard");
  return { basePrice, sizeLabel };
}

/**
 * Checks whether an offer is a standalone Wheel or Raffle free_item reward.
 * @param {Record<string, any> | null | undefined} offer
 * @returns {boolean}
 */
export function isGamificationFreeItemVoucher(offer) {
  return Boolean(
    offer?._id &&
    offer?.gamificationSource &&
    offer?.offerType === "free_item" &&
    resolveGiftMenuEntry(offer),
  );
}

/**
 * Checks whether a given Wheel/Raffle free item reward is already in the basket.
 * @param {Array<Record<string, any>> | null | undefined} basketItems
 * @param {Record<string, any> | null | undefined} offer
 * @returns {boolean}
 */
export function isGamificationGiftInBasket(basketItems, offer) {
  const offerId = String(offer?._id || "").trim();
  if (!offerId || !Array.isArray(basketItems)) return false;
  return basketItems.some(
    (item) =>
      Boolean(item?.isGamificationFreeItem) &&
      String(item?.gamificationOfferId || "").trim() === offerId,
  );
}

/**
 * Returns Wheel/Raffle free_item rewards that can still be added to the basket.
 * @param {{ availableOffers?: Array<Record<string, any>>, basketItems?: Array<Record<string, any>> }} [input]
 * @returns {Array<Record<string, any>>}
 */
export function findPromptableGamificationGifts(input = {}) {
  const available = Array.isArray(input?.availableOffers)
    ? input.availableOffers
    : [];
  const basketItems = Array.isArray(input?.basketItems)
    ? input.basketItems
    : [];
  return available.filter(
    (offer) =>
      isGamificationFreeItemVoucher(offer) &&
      !isGamificationGiftInBasket(basketItems, offer),
  );
}

/**
 * Builds the $0 basket item payload for a standalone Wheel/Raffle free item.
 * Keeps `isSmartOfferFreeItem: false` so active percentage/amount discounts remain unaffected.
 * @param {Record<string, any>} offer
 * @returns {Record<string, any> | null}
 */
export function buildGamificationGiftBasketItem(offer) {
  const entry = resolveGiftMenuEntry(offer);
  if (!entry || !offer?._id) return null;
  const { basePrice, sizeLabel } = resolveGiftPricing(entry.item, entry.size);

  return {
    id: String(entry.item._id),
    name: String(entry.item.name || "Cadeau gagné"),
    image: entry.item.image || "",
    size: { size: sizeLabel, price: basePrice },
    price: 0,
    basePrice,
    originalPrice: basePrice,
    customization: [],
    comment: "",
    isSmartOfferFreeItem: false,
    isGamificationFreeItem: true,
    gamificationOfferId: String(offer._id),
    gamificationSource: String(offer.gamificationSource || "wheel"),
  };
}
