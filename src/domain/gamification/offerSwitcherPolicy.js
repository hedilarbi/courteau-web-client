// @ts-check
import { offerReplacesRegularDiscounts } from "../cart/discountExclusivityPolicy";

/**
 * The 1st-order / Club discount only competes with discount offers: gift offers
 * (free item, mystery gift, points) and deferred cashback stack with it.
 * @param {unknown} offers
 * @returns {boolean}
 */
export function competesWithStandardDiscount(offers) {
  if (!Array.isArray(offers)) return false;
  return offers.some((offer) =>
    offerReplacesRegularDiscounts(offer?.offerType),
  );
}

/**
 * Determines whether the exclusive offer switcher should be displayed: to pick one
 * personalized offer among several, or a discount offer against the standard discount.
 * @param {{ offers?: Array<Record<string, any>>, standardDiscountOption?: Record<string, any> | null }} [input]
 * @returns {boolean}
 */
export function shouldShowOfferSwitcher(input = {}) {
  const offers = Array.isArray(input?.offers) ? input.offers : [];
  if (offers.length >= 2) return true;
  return (
    offers.length === 1 &&
    Boolean(input?.standardDiscountOption) &&
    competesWithStandardDiscount(offers)
  );
}

/**
 * Checks whether the user holds an active Club Courteau subscription.
 * @param {Record<string, any> | null | undefined} user
 * @returns {boolean}
 */
export function isUserClubActive(user) {
  if (!user) return false;
  if (user.subscriptionIsActive) return true;
  const status = String(user.subscriptionStatus || "").toLowerCase();
  if (status !== "active" && status !== "trialing") return false;
  if (!user.subscriptionCurrentPeriodEnd) return true;
  const end = new Date(user.subscriptionCurrentPeriodEnd).getTime();
  return !Number.isFinite(end) || end > Date.now();
}

/**
 * Excludes standalone Wheel/Raffle free-item vouchers from the discount switcher,
 * since a won free item coexists with an active discount instead of replacing it.
 * @param {Array<Record<string, any>> | null | undefined} offers
 * @returns {Array<Record<string, any>>}
 */
export function filterSelectableDiscountOffers(offers) {
  if (!Array.isArray(offers)) return [];
  return offers.filter(
    (offer) =>
      !(Boolean(offer?.gamificationSource) && offer?.offerType === "free_item"),
  );
}

/**
 * Builds the default automatic discount choice (First Order -20% or Club -15%)
 * shown alongside personalized / wheel / raffle discounts in the switcher modal.
 * @param {{ user?: Record<string, any> | null, subscriptionDiscountPercent?: number }} [input]
 * @returns {{ kind: string, percent: number, badge: string, title: string, subtitle: string } | null}
 */
export function buildStandardDiscountOption(input = {}) {
  const user = input?.user || null;
  if (!user) return null;
  const subPercent = Number(input?.subscriptionDiscountPercent) || 15;
  if (!user.firstOrderDiscountApplied) {
    return {
      kind: "first_order",
      percent: 20,
      badge: "1re commande",
      title: "−20 % sur votre 1re commande",
      subtitle: "Remise automatique de bienvenue",
    };
  }
  if (isUserClubActive(user)) {
    return {
      kind: "subscription",
      percent: subPercent,
      badge: "Club Courteau",
      title: `−${subPercent} % Abonnement Club`,
      subtitle: "Votre rabais membre permanent",
    };
  }
  return null;
}
