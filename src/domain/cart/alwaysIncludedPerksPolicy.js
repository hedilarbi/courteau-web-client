// @ts-check

// Avantages toujours cumulables (ADR 0016 du serveur) : l'article Club du mois et le cadeau
// d'anniversaire s'ajoutent à l'avantage choisi. Le panier rappelle au client qu'il peut les
// utiliser tant qu'ils ne sont pas dans la commande.

export const ALWAYS_INCLUDED_PERK_KINDS = Object.freeze({
  CLUB_ITEM: "club_item",
  BIRTHDAY_ITEM: "birthday_item",
});

/**
 * @param {unknown} value
 * @returns {string}
 */
const readText = (value) => String(value || "").trim();

/**
 * @param {Record<string, any>} config
 * @param {Record<string, any> | null | undefined} user
 * @param {Array<Record<string, any>>} items
 */
function findUnusedClubItem(config, user, items) {
  const menuItemId = readText(config.freeItem?.menuItemId);
  if (!menuItemId) return null;
  if ((Number(user?.subscriptionFreeItemUsedCount) || 0) >= 1) return null;
  if (items.some((line) => line?.isSubscriptionFreeItem)) return null;
  return {
    kind: ALWAYS_INCLUDED_PERK_KINDS.CLUB_ITEM,
    menuItemId,
    name: readText(config.freeItem?.menuItemName),
  };
}

/**
 * @param {Record<string, any>} config
 * @param {Record<string, any> | null | undefined} user
 * @param {Array<Record<string, any>>} items
 */
function findUnusedBirthdayItem(config, user, items) {
  const menuItemId = readText(config.birthdayFreeItem?.menuItemId);
  if (!menuItemId || !user?.birthdayBenefits?.canClaimFreeItem) return null;
  if (items.some((line) => line?.isBirthdayFreeItem)) return null;
  return {
    kind: ALWAYS_INCLUDED_PERK_KINDS.BIRTHDAY_ITEM,
    menuItemId,
    name: readText(config.birthdayFreeItem?.menuItemName),
  };
}

/**
 * @param {{
 *   user?: Record<string, any> | null,
 *   subscriptionConfig?: Record<string, any> | null,
 *   basketItems?: Array<Record<string, any>>,
 *   clubActive?: boolean,
 * }} input
 * @returns {Array<{ kind: string, menuItemId: string, name: string }>}
 */
export function listUnusedAlwaysIncludedPerks(input) {
  const items = Array.isArray(input.basketItems) ? input.basketItems : [];
  const config = input.subscriptionConfig || {};
  return [
    input.clubActive ? findUnusedClubItem(config, input.user, items) : null,
    findUnusedBirthdayItem(config, input.user, items),
  ].filter((perk) => perk !== null);
}
