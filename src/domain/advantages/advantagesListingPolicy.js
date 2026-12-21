// @ts-check

import { filterDisplayableRaffles } from "../gamification/raffleDetailPolicy";

/** @param {Record<string, any>} [reward] */
const isUnusedReward = (reward = {}) =>
  Boolean(reward) && reward.status !== "used" && reward.status !== "expired";

/** @param {Record<string, any>} [bundle] */
const countRemainingBundleCredits = (bundle = {}) => {
  if (!Array.isArray(bundle.remainingItems)) {
    return Number(bundle.totalRemaining || 0);
  }
  return bundle.remainingItems.reduce(
    (sum, item) => sum + Math.max(0, Number(item?.remaining || 0)),
    0,
  );
};

/** @param {Record<string, any>} [wheel] */
const countWheelAvailableSpins = (wheel = {}) => {
  const bonusRaw =
    wheel.availableBonusSpins ?? wheel.userState?.availableBonusSpins ?? 0;
  const bonus = Math.max(0, Number(bonusRaw));
  const periodic =
    wheel.canSpin === true || wheel.userState?.canSpin === true ? 1 : 0;
  return bonus + periodic;
};

/**
 * Counts remaining available wheel spins for a list of public wheels.
 * @param {Array<Record<string, any>>} wheels
 * @param {boolean} isLoggedIn
 */
const countAvailableSpins = (wheels, isLoggedIn) => {
  if (!isLoggedIn || !Array.isArray(wheels)) return 0;
  return wheels.reduce((acc, w) => acc + countWheelAvailableSpins(w), 0);
};

/** @param {unknown} list */
const toArray = (list) => (Array.isArray(list) ? list : []);

/** @param {Record<string, any> | null} user */
const resolveUserPoints = (user) =>
  Math.max(0, Math.round(Number(user?.fidelity_points || 0)));

/** @param {Record<string, any> | null} user */
const resolveIsLoggedIn = (user) => Boolean(user?._id || user?.id);

/** @param {Record<string, any> | null | undefined} smartOffer */
const resolveSmartOffer = (smartOffer) => (smartOffer?._id ? smartOffer : null);

/**
 * @param {Record<string, any> | null} user
 * @param {Record<string, any> | null} subscription
 */
const resolveClubActive = (user, subscription) =>
  Boolean(
    subscription?.status === "active" ||
    subscription?.isActive === true ||
    user?.subscriptionStatus === "active",
  );

/**
 * Builds the normalized summary used by `/avantages` on Web.
 * @param {{
 *   user?: Record<string, any> | null,
 *   smartOffer?: Record<string, any> | null,
 *   rewards?: Array<Record<string, any>>,
 *   raffles?: Array<Record<string, any>>,
 *   wheels?: Array<Record<string, any>>,
 *   bundles?: Array<Record<string, any>>,
 *   subscription?: Record<string, any> | null,
 * }} input
 */
export function buildAdvantagesSummary(input = {}) {
  const user = input.user || null;
  const isLoggedIn = resolveIsLoggedIn(user);
  const wheels = toArray(input.wheels).filter(Boolean);
  const activeRaffles = filterDisplayableRaffles(input.raffles);
  const activeRewards = toArray(input.rewards).filter(isUnusedReward);
  const activeBundles = toArray(input.bundles).filter(
    (b) => countRemainingBundleCredits(b) > 0,
  );
  const smartOffer = resolveSmartOffer(input.smartOffer);

  return {
    isLoggedIn,
    points: resolveUserPoints(user),
    smartOffer,
    wheels,
    availableSpinsCount: countAvailableSpins(wheels, isLoggedIn),
    activeRaffles,
    activeRewards,
    activeBundles,
    isClubActive: resolveClubActive(user, input.subscription || null),
    totalHighlightsCount:
      activeRewards.length +
      activeRaffles.length +
      activeBundles.length +
      (smartOffer ? 1 : 0),
  };
}
