// @ts-check

/** @param {number} value */
const roundMoney = (value) => {
  const num = Number(value);
  return Number.isFinite(num) ? Math.round(num * 100) / 100 : 0;
};

/** @param {Record<string, any>} a @param {Record<string, any>} b */
const compareBestTierDesc = (a, b) => {
  const diffSub =
    Number(b.minOrderSubtotal || 0) - Number(a.minOrderSubtotal || 0);
  return diffSub !== 0
    ? diffSub
    : Number(b.priority || 0) - Number(a.priority || 0);
};

/** @param {Array<Record<string, any>>} offers @param {number} subtotal */
function pickBestOffer(offers, subtotal) {
  const reached = offers.filter(
    (o) => Number(o.minOrderSubtotal || 0) <= subtotal + 0.0001,
  );
  return reached.length
    ? [...reached].sort(compareBestTierDesc)[0] || null
    : null;
}

/** @param {Array<Record<string, any>>} offers @param {number} subtotal */
function pickNextOffer(offers, subtotal) {
  const upcoming = offers.filter(
    (o) => Number(o.minOrderSubtotal || 0) > subtotal + 0.0001,
  );
  return upcoming.length
    ? [...upcoming].sort(
        (a, b) =>
          Number(a.minOrderSubtotal || 0) - Number(b.minOrderSubtotal || 0),
      )[0] || null
    : null;
}

/** @param {Record<string, any> | null} applied @param {Record<string, any> | null} bestBefore */
function buildLostOfferInfo(applied, bestBefore) {
  if (!bestBefore) {
    return {
      lostDueToDiscount: false,
      lostOfferName: "",
      lostOfferThresholdHT: 0,
    };
  }
  const appliedMin = applied ? Number(applied.minOrderSubtotal || 0) : -1;
  const beforeMin = Number(bestBefore.minOrderSubtotal || 0);
  if (beforeMin <= appliedMin) {
    return {
      lostDueToDiscount: false,
      lostOfferName: "",
      lostOfferThresholdHT: 0,
    };
  }
  return {
    lostDueToDiscount: true,
    lostOfferName: String(bestBefore.name || ""),
    lostOfferThresholdHT: roundMoney(beforeMin),
  };
}

/**
 * Client-side deterministic mirror of post-discount HT threshold evaluation.
 * @param {{ offers?: Array<Record<string, any>>, subtotalBeforeDiscountsHT?: number, subtotalAfterDiscountsHT?: number }} [input]
 */
export function evaluateGlobalOffersClientSide(input = {}) {
  const eligibleOffers = (input.offers || []).filter(
    (o) => o && o.isActive !== false && !o.isUserLimitReached,
  );
  const beforeHT = Math.max(
    0,
    roundMoney(input.subtotalBeforeDiscountsHT ?? 0),
  );
  const afterHT = Math.max(0, roundMoney(input.subtotalAfterDiscountsHT ?? 0));
  const appliedOffer = pickBestOffer(eligibleOffers, afterHT);
  const bestBefore = pickBestOffer(eligibleOffers, beforeHT);
  const nextTierOffer = pickNextOffer(eligibleOffers, afterHT);
  const thresholdHT = appliedOffer
    ? Number(appliedOffer.minOrderSubtotal || 0)
    : 0;
  const nextThreshold = nextTierOffer
    ? Number(nextTierOffer.minOrderSubtotal || 0)
    : 0;

  return {
    appliedOffer,
    bestBeforeDiscountsOffer: bestBefore,
    nextTierOffer,
    eligibleOffers,
    calculationBreakdown: {
      subtotalBeforeDiscountsHT: beforeHT,
      discountsTotalHT: Math.max(0, roundMoney(beforeHT - afterHT)),
      eligibleSubtotalAfterDiscountsHT: afterHT,
      isThresholdMet: Boolean(appliedOffer),
      thresholdHT,
      remainingToUnlockHT: nextTierOffer
        ? Math.max(0, roundMoney(nextThreshold - afterHT))
        : 0,
      ...buildLostOfferInfo(appliedOffer, bestBefore),
    },
  };
}

/** @param {Record<string, any>} freeItem @param {string} preferredSize */
function resolveGiftSizeAndPrice(freeItem, preferredSize) {
  const prices = Array.isArray(freeItem?.prices) ? freeItem.prices : [];
  const fallbackSize = prices[0] ? String(prices[0].size || "") : "";
  const chosenSize = String(preferredSize || fallbackSize).trim();
  const targetNorm = chosenSize.toLowerCase();
  const matched =
    prices.find(
      (p) =>
        String(p.size || "")
          .trim()
          .toLowerCase() === targetNorm,
    ) || prices[0];
  return {
    chosenSize,
    basePrice: matched ? roundMoney(Number(matched.price || 0)) : 0,
  };
}

/** @param {Record<string, any>} offer */
function readRawFreeItemEntries(offer) {
  if (Array.isArray(offer.freeItems) && offer.freeItems.length > 0) {
    return offer.freeItems;
  }
  return offer.freeItem
    ? [{ item: offer.freeItem, size: offer.freeItemSize }]
    : [];
}

/** @param {Record<string, any>} entry */
function extractEntryItemDoc(entry) {
  const raw = entry?.item;
  if (raw && typeof raw === "object") {
    return { itemId: String(raw._id || "").trim(), itemDoc: raw };
  }
  return { itemId: String(raw || "").trim(), itemDoc: {} };
}

/** @param {Record<string, any>} entry @param {Record<string, any>} offer */
function toGiftChoice(entry, offer) {
  const { itemId, itemDoc } = extractEntryItemDoc(entry);
  if (!itemId) return null;
  const { chosenSize, basePrice } = resolveGiftSizeAndPrice(
    itemDoc,
    String(entry?.size ?? ""),
  );
  return {
    key: `${itemId}:${chosenSize.toLowerCase()}`,
    itemId,
    name: String(itemDoc.name || offer.name || "Cadeau offert"),
    image: String(itemDoc.image || ""),
    size: chosenSize,
    basePrice,
  };
}

/** @param {Record<string, any>} offer @returns {Array<{ key: string, itemId: string, name: string, image: string, size: string, basePrice: number }>} */
export function getGlobalOfferGiftChoices(offer = {}) {
  const seen = new Set();
  const choices = [];
  for (const entry of readRawFreeItemEntries(offer)) {
    const choice = toGiftChoice(entry, offer);
    if (choice && !seen.has(choice.key)) {
      seen.add(choice.key);
      choices.push(choice);
    }
  }
  return choices;
}

/** @param {Record<string, any> | null | undefined} giftLine @param {Record<string, any> | null | undefined} offer */
export function isGiftLineValidForOffer(giftLine, offer) {
  if (!giftLine || !offer) return false;
  if (String(giftLine.globalOfferId || "") !== String(offer._id || "")) {
    return false;
  }
  const lineId = String(giftLine.id || giftLine.item || "").trim();
  const lineSize = String(giftLine.size || "")
    .trim()
    .toLowerCase();
  return getGlobalOfferGiftChoices(offer).some(
    (choice) =>
      choice.itemId === lineId &&
      (!choice.size || choice.size.toLowerCase() === lineSize),
  );
}

/**
 * Builds the free basket line representing an unlocked global threshold gift.
 * @param {Record<string, any>} [offer]
 * @param {Record<string, any> | null} [selectedChoice]
 */
export function buildGlobalOfferBasketItem(offer = {}, selectedChoice = null) {
  const choices = getGlobalOfferGiftChoices(offer);
  const picked = selectedChoice || choices[0];
  if (picked) {
    return {
      id: picked.itemId,
      name: picked.name,
      image: picked.image,
      size: picked.size,
      price: 0,
      basePrice: picked.basePrice,
      originalPrice: picked.basePrice,
      customization: [],
      isGlobalOfferFreeItem: true,
      globalOfferId: String(offer._id || ""),
      comment: "",
    };
  }
  return {
    id: String(offer.freeItem || ""),
    name: String(offer.name || "Cadeau offert"),
    image: "",
    size: String(offer.freeItemSize || ""),
    price: 0,
    basePrice: 0,
    originalPrice: 0,
    customization: [],
    isGlobalOfferFreeItem: true,
    globalOfferId: String(offer._id || ""),
    comment: "",
  };
}

/** @param {Record<string, any> | null | undefined} evaluation */
const readEligibleSubtotalHT = (evaluation) => {
  const breakdown = evaluation?.calculationBreakdown;
  return Math.max(
    0,
    roundMoney(breakdown?.eligibleSubtotalAfterDiscountsHT ?? 0),
  );
};

/** @param {Record<string, any> | null | undefined} evaluation */
const readNextTierTargetHT = (evaluation) => {
  const nextOffer = evaluation && evaluation.nextTierOffer;
  return nextOffer
    ? Math.max(0, roundMoney(nextOffer.minOrderSubtotal || 0))
    : 0;
};

/** @param {number} currentHT @param {boolean} applied */
const buildSettledProgress = (currentHT, applied) => ({
  showProgress: false,
  currentHT,
  targetHT: 0,
  remainingHT: 0,
  progressRatio: applied ? 1 : 0,
  progressPercent: applied ? 100 : 0,
});

/**
 * Computes progress bar state for a global offer evaluation: shown only when threshold is not yet reached.
 * @param {Record<string, any> | null | undefined} evaluation
 */
export function computeGlobalOfferProgress(evaluation) {
  const currentHT = readEligibleSubtotalHT(evaluation);
  const applied = Boolean(evaluation && evaluation.appliedOffer);
  const targetHT = readNextTierTargetHT(evaluation);
  if (applied || targetHT <= 0) {
    return buildSettledProgress(currentHT, applied);
  }
  const progressRatio = Math.min(1, Math.max(0, currentHT / targetHT));
  return {
    showProgress: currentHT < targetHT,
    currentHT,
    targetHT,
    remainingHT: Math.max(0, roundMoney(targetHT - currentHT)),
    progressRatio,
    progressPercent: Math.round(progressRatio * 100),
  };
}
