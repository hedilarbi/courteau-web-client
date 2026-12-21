import { getOfferSourceType } from "@/domain/gamification/gamificationRewardPolicy";

const OFFER_SOURCE_TITLES = {
  wheel: "Gain de roue",
  raffle: "Gain tirage",
  personalized: "Offre personnalisée",
};

const GIFT_SOURCE_BADGES = {
  wheel: "Cadeau roue",
  raffle: "Cadeau tirage",
  personalized: "Offre personnalisée",
};

const PAYMENT_METHOD_LABELS = {
  cash_at_counter: "Paiement au comptoir",
  cash: "Paiement en espèces",
  card: "Paiement en ligne",
  bundle_credit: "Crédit Bundle",
  subscription_free_item: "Article gratuit",
  referral_credit: "Crédit de parrainage",
  promo_code: "Code promo",
  birthday_free_item: "Cadeau d'anniversaire",
  reward: "Récompense fidélité",
  free_item: "Article gratuit",
  free_items: "Articles offerts",
};

const STATUS_TEXT_CLASSES = {
  Livrée: "text-green-700",
  Terminée: "text-green-700",
  Ramassé: "text-green-700",
  "En cours": "text-amber-700",
  "En Livraison": "text-amber-700",
  Annulé: "text-red-700",
};

/**
 * Normalise le libellé d'un statut de commande.
 * @param {string|null|undefined} status
 * @returns {string}
 */
export function getOrderStatusLabel(status) {
  if (!status) return "";
  return status === "Livreé" ? "Livrée" : String(status);
}

/**
 * Retourne une classe Tailwind à fort contraste (WCAG AA) pour le statut d'une commande.
 * @param {string|null|undefined} status
 * @returns {string}
 */
export function getOrderStatusTextClass(status) {
  const label = getOrderStatusLabel(status);
  return STATUS_TEXT_CLASSES[label] || "text-gray-700";
}

/**
 * Traduit le code de méthode de paiement en libellé lisible côté client.
 * @param {string|null|undefined} paymentMethod
 * @returns {string}
 */
export function getPaymentMethodLabel(paymentMethod) {
  const normalized = String(paymentMethod || "")
    .trim()
    .toLowerCase();
  return PAYMENT_METHOD_LABELS[normalized] || "Non disponible";
}

/**
 * Formate une date de commande au format français canadien.
 * @param {string|Date|null|undefined} dateValue
 * @returns {string}
 */
export function formatOrderDate(dateValue) {
  if (!dateValue) return "-";
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return "-";
  return parsed.toLocaleDateString("fr-CA");
}

/**
 * Formate un montant monétaire de commande avec deux décimales.
 * @param {number|string|null|undefined} amount
 * @returns {string}
 */
export function formatOrderPrice(amount) {
  const numeric = Number(amount);
  return Number.isFinite(numeric) ? numeric.toFixed(2) : "0.00";
}

const toNonNegativeNumber = (value) => {
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric > 0 ? numeric : 0;
};

/**
 * Calcule les taxes d'affichage (TPS 5 % / TVQ 9,975 %) sur la base nette après remise + livraison.
 * @param {Record<string, any> | null | undefined} order
 * @returns {{ tps: number, tvq: number, subTotalAfterDiscount: number }}
 */
export function computeOrderDisplayTaxes(order) {
  const hasDiscountedSubtotal =
    order?.sub_total_after_discount !== undefined &&
    order?.sub_total_after_discount !== null;
  const subTotalAfterDiscount = toNonNegativeNumber(
    hasDiscountedSubtotal ? order.sub_total_after_discount : order?.sub_total,
  );
  const deliveryFee =
    order?.type === "delivery" ? toNonNegativeNumber(order?.delivery_fee) : 0;
  const taxableBase = subTotalAfterDiscount + deliveryFee;
  return {
    tps: Math.round(taxableBase * 0.05 * 100) / 100,
    tvq: Math.round(taxableBase * 0.09975 * 100) / 100,
    subTotalAfterDiscount,
  };
}

/**
 * Retourne le libellé de section/résumé pour une offre ou un gain appliqué.
 * @param {Record<string, any> | null | undefined} offer
 * @returns {string}
 */
export function getOrderOfferLabel(offer) {
  return OFFER_SOURCE_TITLES[getOfferSourceType(offer)];
}

/** @param {Record<string, any> | null | undefined} item */
const resolveGamificationBadgeLabel = (item) =>
  item?.gamificationSource === "raffle" ? "Gain du tirage" : "Gain de la roue";

/**
 * Retourne le badge d'avantage à afficher sous une ligne d'article de commande.
 * @param {Record<string, any> | null | undefined} item
 * @param {Record<string, any> | null | undefined} offer
 * @returns {{ label: string, variant: "bundle" | "global_offer" | "smart_offer" } | null}
 */
export function getOrderItemBadge(item, offer) {
  if (item?.isBundleItem) return { label: "Crédit Bundle", variant: "bundle" };
  if (item?.isGlobalOfferFreeItem) {
    return { label: "Offre globale", variant: "global_offer" };
  }
  if (item?.isGamificationFreeItem) {
    return {
      label: resolveGamificationBadgeLabel(item),
      variant: "smart_offer",
    };
  }
  if (item?.isSmartOfferFreeItem) {
    return {
      label: GIFT_SOURCE_BADGES[getOfferSourceType(offer)],
      variant: "smart_offer",
    };
  }
  return null;
}
