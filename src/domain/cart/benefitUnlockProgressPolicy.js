// @ts-check
import {
  BENEFIT_CHOICE_KINDS,
  BENEFIT_TYPES,
  globalChoiceKey,
} from "./orderBenefitChoicePolicy";

// Avancement vers les avantages à seuil (ADR 0016 du serveur) : miroir de courteaux-client.
// Un avantage dont le seuil n'est pas atteint reste visible avec sa progression mais ne peut pas être actif.

/** @param {unknown} value */
const toAmount = (value) => Math.max(0, Number(value) || 0);
/** @param {number} value */
const roundMoney = (value) => Math.round(value * 100) / 100;

/**
 * @param {unknown} subtotal
 * @param {unknown} clubDiscountPercent
 * @returns {number}
 */
function mysteryGiftThresholdBase(subtotal, clubDiscountPercent) {
  const percent = Math.min(100, toAmount(clubDiscountPercent));
  return roundMoney(toAmount(subtotal) * (1 - percent / 100));
}

/**
 * Seuil (sous-total du panier) qui débloque l'offre ; 0 = aucun seuil.
 * @param {Record<string, any> | null | undefined} offer
 * @returns {number}
 */
export function resolveOfferThreshold(offer) {
  if (!offer) return 0;
  if (offer.offerType === "mystery_gift")
    return toAmount(offer.mysteryThreshold) || toAmount(offer.bonusThreshold);
  if (offer.offerType === "deferred_cashback")
    return toAmount(offer.deferredThreshold) || toAmount(offer.bonusThreshold);
  if (offer.offerType === "tiered_discount") {
    const tiers = Array.isArray(offer.tieredDiscounts)
      ? offer.tieredDiscounts
      : [];
    const thresholds = tiers
      .map((tier) => toAmount(tier?.threshold))
      .filter((value) => value > 0);
    return thresholds.length > 0
      ? Math.min(...thresholds)
      : toAmount(offer.bonusThreshold);
  }
  return toAmount(offer.bonusThreshold);
}

/**
 * @param {unknown} threshold
 * @param {unknown} current
 * @returns {{ unlocked: boolean, threshold: number, current: number, remaining: number, percent: number }}
 */
export function buildUnlockProgress(threshold, current) {
  const target = toAmount(threshold);
  const reached = toAmount(current);
  if (target <= 0) {
    return {
      unlocked: true,
      threshold: 0,
      current: reached,
      remaining: 0,
      percent: 100,
    };
  }
  const unlocked = reached >= target;
  return {
    unlocked,
    threshold: target,
    current: roundMoney(reached),
    remaining: unlocked ? 0 : roundMoney(target - reached),
    percent: Math.min(100, Math.round((reached / target) * 100)),
  };
}

/**
 * @param {Record<string, any>} offer
 * @param {{ subTotal?: number, clubDiscountPercent?: number, firstOrderEligible?: boolean }} context
 * @returns {number}
 */
function resolveProgressCurrent(offer, context) {
  if (offer.offerType === "mystery_gift") {
    return mysteryGiftThresholdBase(
      context.subTotal,
      context.clubDiscountPercent,
    );
  }
  if (offer.offerType === "deferred_cashback") {
    const subtotal = toAmount(context.subTotal);
    if (context.firstOrderEligible) return roundMoney(subtotal * 0.8);
    const clubPercent = Math.min(100, toAmount(context.clubDiscountPercent));
    if (clubPercent > 0) return roundMoney(subtotal * (1 - clubPercent / 100));
    return subtotal;
  }
  return toAmount(context.subTotal);
}

/**
 * Ajoute à chaque avantage son avancement, et l'offre pour tous pas encore atteinte.
 * @param {Array<Record<string, any>>} choices résultat de buildBenefitChoices
 * @param {{
 *   subTotal?: number,
 *   clubDiscountPercent?: number,
 *   firstOrderEligible?: boolean,
 *   globalProgress?: { offer: Record<string, any>, threshold: number, current: number } | null,
 * }} [context]
 * @returns {Array<Record<string, any>>}
 */
export function attachUnlockProgress(choices, context = {}) {
  /** @type {Array<Record<string, any>>} */
  const withProgress = choices.map((choice) => {
    if (!choice.offer) return { ...choice, unlocked: true, progress: null };
    const current = resolveProgressCurrent(choice.offer, context);
    const progress = buildUnlockProgress(
      resolveOfferThreshold(choice.offer),
      current,
    );
    return {
      ...choice,
      unlocked: progress.unlocked,
      progress: progress.threshold > 0 ? progress : null,
    };
  });
  const globalProgress = context.globalProgress;
  const hasGlobal = withProgress.some(
    (choice) => choice.kind === BENEFIT_CHOICE_KINDS.GLOBAL,
  );
  if (hasGlobal || !globalProgress?.offer || withProgress.length === 0)
    return withProgress;
  const globalUnlock = buildUnlockProgress(
    globalProgress.threshold,
    globalProgress.current,
  );
  if (globalUnlock.unlocked) return withProgress;
  const lockedGlobal = {
    key: globalChoiceKey(globalProgress.offer),
    kind: BENEFIT_CHOICE_KINDS.GLOBAL,
    benefitType: BENEFIT_TYPES.GIFT,
    offer: null,
    globalOffer: globalProgress.offer,
    unlocked: false,
    progress: globalUnlock,
  };
  const fallback = /** @type {Record<string, any>} */ (
    withProgress[withProgress.length - 1]
  );
  return [...withProgress.slice(0, -1), lockedGlobal, fallback];
}

/**
 * Avantage verrouillé le plus proche de son seuil.
 * @param {Array<Record<string, any>>} choices
 * @returns {Record<string, any> | null}
 */
export function findClosestLockedChoice(choices) {
  const locked = choices.filter(
    (choice) => choice.unlocked === false && choice.progress,
  );
  locked.sort((a, b) => a.progress.remaining - b.progress.remaining);
  return locked[0] || null;
}
