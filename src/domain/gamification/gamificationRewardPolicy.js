// @ts-check

/** @param {Array<Record<string, any>>} offers @param {unknown} targetId */
function findOfferById(offers, targetId) {
  if (!targetId) return null;
  const targetStr = String(targetId);
  return offers.find((offer) => String(offer?._id) === targetStr) || null;
}

/** @param {Record<string, any> | null | undefined} offer */
const isStandaloneGameGift = (offer) =>
  Boolean(offer?.gamificationSource) && offer?.offerType === "free_item";

/** @param {Array<Record<string, any>>} offers @param {unknown} offerId */
const findDiscountOfferById = (offers, offerId) => {
  const match = findOfferById(offers, offerId);
  return match && !isStandaloneGameGift(match) ? match : null;
};

/**
 * Resolves which active offer should be selected for checkout based on user preference.
 * Preserves any manually selected offer if still eligible; otherwise uses defaultOffer or first eligible.
 * @param {{ offers?: Array<Record<string, any>>, preferredOfferId?: string | null, fallbackOffer?: Record<string, any> | null }} [input]
 * @returns {Record<string, any> | null}
 */
export function resolveSelectedOffer(input = {}) {
  const offers = Array.isArray(input.offers) ? input.offers : [];
  const fallback = isStandaloneGameGift(input.fallbackOffer)
    ? null
    : input.fallbackOffer || null;
  if (offers.length === 0) return fallback;
  const discountCandidates = offers.filter(
    (offer) => !isStandaloneGameGift(offer),
  );
  return (
    findDiscountOfferById(offers, input.preferredOfferId) ||
    findDiscountOfferById(offers, fallback?._id) ||
    discountCandidates[0] ||
    fallback
  );
}

/**
 * Returns source category for an offer: "wheel" | "raffle" | "personalized".
 * @param {Record<string, any> | null | undefined} offer
 * @returns {"wheel" | "raffle" | "personalized"}
 */
export function getOfferSourceType(offer) {
  if (offer?.gamificationSource === "wheel") return "wheel";
  if (offer?.gamificationSource === "raffle") return "raffle";
  return "personalized";
}

/** @param {string} text @param {number} closeIndex */
function findBalancedOpenParen(text, closeIndex) {
  let depth = 0;
  for (let idx = closeIndex; idx >= 0; idx -= 1) {
    if (text[idx] === ")") depth += 1;
    if (text[idx] === "(") depth -= 1;
    if (depth === 0) return idx;
  }
  return -1;
}

/** @param {string} text @param {number} openIndex */
function findBalancedCloseParen(text, openIndex) {
  let depth = 0;
  for (let idx = openIndex; idx < text.length; idx += 1) {
    if (text[idx] === "(") depth += 1;
    if (text[idx] === ")") depth -= 1;
    if (depth === 0) return idx;
  }
  return -1;
}

/** @param {string} text */
function stripTrailingLabelGroup(text) {
  const match = text.match(/\)(\.)?$/);
  if (!match) return text;
  const dot = match[1] || "";
  const openIdx = findBalancedOpenParen(text, text.length - dot.length - 1);
  if (openIdx <= 0) return text;
  const before = text.slice(0, openIdx).trimEnd();
  return before ? `${before}${dot}` : text;
}

/** @param {string} text */
function stripFreeItemLabelGroup(text) {
  const marker = "article gratuit (";
  const markerIdx = text.toLowerCase().indexOf(marker);
  if (markerIdx === -1) return text;
  const openIdx = markerIdx + marker.length - 1;
  const closeIdx = findBalancedCloseParen(text, openIdx);
  if (closeIdx === -1) return text;
  const after = text.slice(closeIdx + 1);
  if (!/^\s*dans votre panier\.?$/i.test(after)) return text;
  return `${text.slice(0, openIdx).trimEnd()} ${after.trimStart()}`;
}

/**
 * Removes legacy parenthesized prize/slice labels (including nested parens) from reward copy.
 * @param {unknown} rawText
 * @returns {string}
 */
export function stripRewardLabelSuffix(rawText) {
  if (typeof rawText !== "string") return "";
  const trimmed = rawText.trim();
  if (!trimmed) return "";
  return stripTrailingLabelGroup(stripFreeItemLabelGroup(trimmed))
    .replace(/\s{2,}/g, " ")
    .trim();
}

/**
 * Removes customer-facing tax-exclusivity mentions (HT / H.T. / hors taxes) from copy.
 * @param {unknown} rawText
 * @returns {string}
 */
export function stripTaxMention(rawText) {
  if (typeof rawText !== "string") return "";
  return rawText
    .replace(/\s*\b(?:H\.?T\.?|hors\s+taxes?)(?=$|[\s).,!?:;])/gi, "")
    .replace(/\(\s*\)/g, "")
    .replace(/\s+([).,])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/** @type {Record<string, (o: Record<string, any>) => string>} */
const SHORT_LABEL_FORMATTERS = {
  discount_order: (o) => `-${Number(o.discountValue) || 0}%`,
  discount_category: (o) => `-${Number(o.discountValue) || 0}%`,
  discount_product: (o) => `-${Number(o.discountValue) || 0}%`,
  bonus_basket: (o) => `-${(Number(o.discountValue) || 0).toFixed(2)} $`,
  free_delivery: () => "Livraison offerte",
  free_item: (o) =>
    stripRewardLabelSuffix(
      stripTaxMention(o.freeItem?.name || o.notificationTitle),
    ) || "Article offert",
};

/** @param {Record<string, any> | null | undefined} offer */
export function formatOfferShortLabel(offer) {
  if (!offer) return "";
  const formatter = SHORT_LABEL_FORMATTERS[String(offer.offerType || "")];
  return formatter
    ? formatter(offer)
    : stripRewardLabelSuffix(stripTaxMention(offer.notificationTitle)) ||
        "Offre Courteau";
}

/**
 * Returns remaining validity structured info for an active reward, or null if not active.
 * @param {{ status?: string, validUntil?: string | Date | null, now?: Date }} input
 * @returns {{ unit: "days" | "hours" | "minutes", value: number } | null}
 */
export function formatRewardExpiryLabel({
  status,
  validUntil,
  now = new Date(),
}) {
  if (status !== "active" || !validUntil) return null;
  const diffMs = new Date(validUntil).getTime() - now.getTime();
  if (!Number.isFinite(diffMs) || diffMs <= 0) return null;

  const totalMinutes = Math.ceil(diffMs / 60000);
  if (totalMinutes < 60) return { unit: "minutes", value: totalMinutes };
  const totalHours = Math.ceil(totalMinutes / 60);
  if (totalHours < 24) return { unit: "hours", value: totalHours };
  return { unit: "days", value: Math.ceil(totalHours / 24) };
}

/**
 * Raffle wins have their own dedicated one-time celebration modal on Home.
 * @param {Record<string, any> | null | undefined} offer
 */
export function shouldAutoOpenSmartOfferModal(offer) {
  return Boolean(offer) && offer?.gamificationSource !== "raffle";
}

/**
 * Duration passes stay selectable across consecutive orders until expiry.
 * @param {Record<string, any> | null | undefined} offer
 */
export function shouldClearSmartOfferAfterOrder(offer) {
  return offer?.usageMode !== "unlimited_during_validity";
}
