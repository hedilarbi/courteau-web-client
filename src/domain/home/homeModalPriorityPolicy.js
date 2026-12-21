// @ts-check

export const STARTUP_MODAL_PRIORITY = Object.freeze([
  "bo_launch_modal",
  "email_verification",
  "global_offer",
  "personalized_offer",
  "date_of_birth",
  "raffle_winner",
]);

export const MAX_STARTUP_MODALS = 2;
export const CAP_EXEMPT_MODAL_TYPES = new Set(["raffle_winner"]);

/** @param {string} type */
export function isCapExemptModal(type) {
  return CAP_EXEMPT_MODAL_TYPES.has(type);
}

/**
 * Resolves the next startup modal allowed to open without overlapping or exceeding session cap.
 * @param {{
 *   eligibleTypes?: Iterable<string>,
 *   dismissedTypes?: Iterable<string>,
 *   shownCount?: number,
 * }} [input]
 * @returns {string | null}
 */
export function resolveNextStartupModal(input = {}) {
  const eligible = new Set(input.eligibleTypes || []);
  const dismissed = new Set(input.dismissedTypes || []);
  const shownCount = Math.max(0, Number(input.shownCount) || 0);

  for (const modalType of STARTUP_MODAL_PRIORITY) {
    if (!eligible.has(modalType) || dismissed.has(modalType)) continue;
    if (isCapExemptModal(modalType) || shownCount < MAX_STARTUP_MODALS) {
      return modalType;
    }
  }
  return null;
}
