// @ts-check

const GST_RATE = 0.05;
const QST_RATE = 0.09975;

/** @param {number} value */
const roundMoney = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
};

/** @param {unknown} value */
const readId = (value) => {
  if (typeof value === "string") return value.trim();
  if (value && typeof value === "object") {
    const obj = /** @type {Record<string, unknown>} */ (value);
    return String(obj._id || obj.id || "").trim();
  }
  return "";
};

/** @param {unknown} size */
const normalizeSize = (size) => {
  if (size && typeof size === "object") {
    const obj = /** @type {Record<string, unknown>} */ (size);
    return String(obj.size ?? "")
      .trim()
      .toLowerCase();
  }
  return String(size ?? "")
    .trim()
    .toLowerCase();
};

/**
 * Computes Quebec HT/GST/QST/TTC pricing breakdown for a bundle price HT.
 * @param {unknown} rawPriceHT
 */
export function computeBundlePricingTTC(rawPriceHT) {
  const subtotalHT = Math.max(0, roundMoney(Number(rawPriceHT || 0)));
  const tps = roundMoney(subtotalHT * GST_RATE);
  const tvq = roundMoney(subtotalHT * QST_RATE);
  const totalTTC = roundMoney(subtotalHT + tps + tvq);
  return { subtotalHT, tps, tvq, totalTTC };
}

/** @param {Record<string, any>} userBundle @param {number} [nowMs] */
function isWalletActive(userBundle, nowMs = Date.now()) {
  if (String(userBundle?.status || "") !== "active") return false;
  if (!userBundle?.expiresAt) return true;
  const expiresMs = new Date(userBundle.expiresAt).getTime();
  return !Number.isFinite(expiresMs) || expiresMs > nowMs;
}

/** @param {Record<string, any>} credit @param {Record<string, any>} basketItem */
function matchesCreditLine(credit, basketItem) {
  const creditItemId = readId(credit?.item);
  const itemId = readId(basketItem?.id || basketItem?.item);
  if (!creditItemId || creditItemId !== itemId) return false;
  const cSize = normalizeSize(credit?.size);
  return !cSize || cSize === normalizeSize(basketItem?.size);
}

/** @param {{ ub: Record<string, any>, item: Record<string, any>, usedMap: Record<string, number>, nowMs?: number }} ctx */
function findCreditInBundle({ ub, item, usedMap, nowMs }) {
  if (!isWalletActive(ub, nowMs)) return null;
  const credits = Array.isArray(ub.credits) ? ub.credits : [];
  for (const credit of credits) {
    const creditKey = `${readId(ub)}:${readId(credit)}`;
    const rem = Number(credit.remainingQuantity || 0);
    const remainingAfterBasket = rem - Number(usedMap[creditKey] || 0);
    if (remainingAfterBasket <= 0) continue;
    if (!matchesCreditLine(credit, item)) continue;
    return {
      userBundleId: readId(ub),
      creditId: readId(credit),
      creditKey,
      bundleName: String(ub.bundleSnapshot?.name || "Bundle"),
      remainingAfterBasket,
      credit,
    };
  }
  return null;
}

/**
 * Finds all matching active UserBundle credits for a paid basket item so the user can choose.
 * @param {{ userBundles?: Array<Record<string, any>>, basketItem?: Record<string, any>, usedCreditsMap?: Record<string, number>, nowMs?: number }} [input]
 */
export function findMatchingBundleCredits(input = {}) {
  const bundles = Array.isArray(input.userBundles) ? input.userBundles : [];
  const item = input.basketItem || {};
  const usedMap = input.usedCreditsMap || {};
  const nowMs = input.nowMs ?? Date.now();
  const matches = [];

  for (const ub of bundles) {
    const match = findCreditInBundle({ ub, item, usedMap, nowMs });
    if (match) matches.push(match);
  }
  return matches;
}

/**
 * Finds the first matching UserBundle credit for a paid basket item.
 * @param {{ userBundles?: Array<Record<string, any>>, basketItem?: Record<string, any>, usedCreditsMap?: Record<string, number>, nowMs?: number }} [input]
 */
export function findMatchingBundleCredit(input = {}) {
  return findMatchingBundleCredits(input)[0] || null;
}

/** @param {Record<string, any>} credit */
function readCreditQuantities(credit) {
  const rem = Math.max(0, Number(credit?.remainingQuantity || 0));
  const rawTotal = credit?.totalQuantity ?? credit?.initialQuantity ?? rem;
  const total = Math.max(rem, Number(rawTotal));
  return { rem, total };
}

/** @param {Record<string, any>} userBundle @param {number} remainingCredits @param {number} nowMs */
function resolveWalletStatus(userBundle, remainingCredits, nowMs) {
  const rawStatus = String(userBundle?.status || "active");
  if (rawStatus === "expired") return "expired";
  if (userBundle?.expiresAt) {
    const expiresMs = new Date(userBundle.expiresAt).getTime();
    if (Number.isFinite(expiresMs) && expiresMs <= nowMs) return "expired";
  }
  if (rawStatus === "exhausted" || remainingCredits <= 0) return "exhausted";
  return "active";
}

/**
 * Computes usage summary metrics and effective status for one UserBundle.
 * @param {Record<string, any>} userBundle
 * @param {number} [nowMs]
 */
export function summarizeUserBundle(userBundle, nowMs = Date.now()) {
  const credits = Array.isArray(userBundle?.credits) ? userBundle.credits : [];
  let totalCredits = 0;
  let remainingCredits = 0;
  for (const credit of credits) {
    const { rem, total } = readCreditQuantities(credit);
    totalCredits += total;
    remainingCredits += rem;
  }
  const usedCredits = Math.max(0, totalCredits - remainingCredits);
  const effectiveStatus = resolveWalletStatus(
    userBundle,
    remainingCredits,
    nowMs,
  );
  const usageHistory = Array.isArray(userBundle?.usageHistory)
    ? userBundle.usageHistory
    : [];
  return {
    effectiveStatus,
    totalCredits,
    remainingCredits,
    usedCredits,
    progressRatio: totalCredits > 0 ? usedCredits / totalCredits : 0,
    usageHistory,
  };
}

/**
 * Counts total remaining unused item credits across all active bundles.
 * @param {Array<Record<string, any>>} [userBundles]
 * @returns {number}
 */
export function countRemainingBundleItems(userBundles = []) {
  return (userBundles || []).reduce((sum, ub) => {
    if (!isWalletActive(ub)) return sum;
    const credits = /** @type {Array<Record<string, any>>} */ (
      ub?.credits || []
    );
    const rem = credits.reduce(
      (s, c) => s + Math.max(0, Number(c?.remainingQuantity || 0)),
      0,
    );
    return sum + rem;
  }, 0);
}
