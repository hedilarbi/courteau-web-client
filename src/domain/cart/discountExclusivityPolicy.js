// @ts-check

// Miroir de lecourteau-server/src/domain/orders/discountExclusivityPolicy.js : un seul rabais par
// commande. Le choix d'un seul avantage (offre, offre globale, roue, tirage, code promo) relève de
// orderBenefitChoicePolicy.js (ADR 0016 du serveur).

/** Offres qui réduisent le prix payé : elles occupent l'unique place de rabais. */
export const DISCOUNT_OFFER_TYPES = Object.freeze([
  "discount_order",
  "discount_category",
  "discount_product",
  "bonus_basket",
  "split_discount",
  "tiered_discount",
  // Décision produit : la livraison offerte compte comme le rabais de la commande.
  "free_delivery",
]);

/**
 * @param {unknown} offerType
 * @returns {boolean}
 */
export function isDiscountOfferType(offerType) {
  return DISCOUNT_OFFER_TYPES.includes(String(offerType || ""));
}

/**
 * Une offre rabais retire la remise 1re commande et le rabais Club.
 * @param {unknown} offerType
 * @returns {boolean}
 */
export function offerReplacesRegularDiscounts(offerType) {
  return isDiscountOfferType(offerType);
}

/**
 * Le code promo écarte-t-il cette offre de la commande ? Oui pour toute offre : un seul avantage
 * au choix par commande (ADR 0016), cadeau compris.
 * @param {Record<string, any> | null | undefined} smartOffer
 * @returns {boolean}
 */
export function promoCodeExcludesSmartOffer(smartOffer) {
  return Boolean(smartOffer);
}
