const PAYMENT_METHOD_LABELS = {
  cash_at_counter: "Paiement au comptoir",
  cash: "Paiement en espèces",
  card: "Paiement en ligne",
  subscription_free_item: "Article gratuit",
  referral_credit: "Crédit de parrainage",
  promo_code: "Code promo",
  birthday_free_item: "Cadeau d'anniversaire",
  reward: "Récompense fidélité",
  free_item: "Article gratuit",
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
