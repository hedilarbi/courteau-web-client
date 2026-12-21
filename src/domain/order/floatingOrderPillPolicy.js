// @ts-check

import { isActiveCustomerOrderStatus } from "./liveOrderTracking";

const PICKUP_ORDER_TYPES = new Set([
  "pick up",
  "pickup",
  "ramassage",
  "emporter",
]);

/**
 * Checks whether an active order should appear in the floating order pill.
 * Décision produit : la puce de suivi est réservée à la livraison ; une commande à emporter
 * n'en a jamais.
 *
 * @param {Record<string, any> | null | undefined} order
 * @returns {boolean}
 */
export function isOrderEligibleForFloatingPill(order) {
  if (!order || !isActiveCustomerOrderStatus(order.status, order.type)) {
    return false;
  }
  const normalizedType = String(order.type || "")
    .toLowerCase()
    .trim();
  return !PICKUP_ORDER_TYPES.has(normalizedType);
}
