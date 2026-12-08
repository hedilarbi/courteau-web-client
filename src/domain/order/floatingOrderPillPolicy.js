// @ts-check

import { isActiveCustomerOrderStatus } from "./liveOrderTracking";

export const PICKUP_READY_PILL_TTL_MS = 30 * 60 * 1000;
const PICKUP_ORDER_TYPES = new Set([
  "pick up",
  "pickup",
  "ramassage",
  "emporter",
]);
const READY_ORDER_STATUSES = new Set(["prête", "prete"]);

/**
 * Resolves the timestamp (ms) when a pickup order became ready, falling back
 * to `pickupReadyAt` then `createdAt` for legacy orders without `readyAt`.
 * @param {Record<string, any>} order
 * @returns {number | null}
 */
function resolveReadyTimestampMs(order) {
  const candidates = [order.readyAt, order.pickupReadyAt, order.createdAt];
  for (const raw of candidates) {
    if (!raw) continue;
    const ms = new Date(raw).getTime();
    if (Number.isFinite(ms)) return ms;
  }
  return null;
}

/**
 * Checks whether an active order should appear in the floating order pill.
 * Pickup orders in `"Prête"` expire 30 minutes after becoming ready.
 * @param {Record<string, any> | null | undefined} order
 * @param {number} [nowMs]
 * @returns {boolean}
 */
export function isOrderEligibleForFloatingPill(order, nowMs = Date.now()) {
  if (!order || !isActiveCustomerOrderStatus(order.status, order.type)) {
    return false;
  }
  const normalizedType = String(order.type || "")
    .toLowerCase()
    .trim();
  const normalizedStatus = String(order.status || "")
    .toLowerCase()
    .trim();
  if (
    PICKUP_ORDER_TYPES.has(normalizedType) &&
    READY_ORDER_STATUSES.has(normalizedStatus)
  ) {
    const readyMs = resolveReadyTimestampMs(order);
    if (readyMs !== null && nowMs - readyMs >= PICKUP_READY_PILL_TTL_MS) {
      return false;
    }
  }
  return true;
}
