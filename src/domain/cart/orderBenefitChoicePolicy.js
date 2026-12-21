// @ts-check
import { isDiscountOfferType } from "./discountExclusivityPolicy";

// Miroir de l'app (courteaux-client) et du serveur, ADR 0016 : UN avantage au choix par commande
// (offre perso, offre globale, roue, tirage, code promo), choisi dans le panier. Anniversaire, Club,
// points et bundles se cumulent ; un article gratuit au choix retire le −20 % 1re commande.

/** Offres personnalisées qui donnent un article gratuit. */
export const GIFT_OFFER_TYPES = Object.freeze([
  "free_item",
  "buy_one_get_one",
  "mystery_gift",
]);

/** Drapeaux des lignes offertes par un avantage au choix. */
export const CHOSEN_FREE_ITEM_FLAGS = Object.freeze([
  "isSmartOfferFreeItem",
  "isGamificationFreeItem",
  "isGlobalOfferFreeItem",
]);

export const BENEFIT_CHOICE_KINDS = Object.freeze({
  PERSONALIZED: "personalized",
  WHEEL: "wheel",
  RAFFLE: "raffle",
  GLOBAL: "global",
  FIRST_ORDER: "first_order",
  NONE: "none",
});

export const BENEFIT_TYPES = Object.freeze({
  GIFT: "gift",
  DISCOUNT: "discount",
  PERK: "perk",
});

const FIRST_ORDER_KEY = BENEFIT_CHOICE_KINDS.FIRST_ORDER;
const NONE_KEY = BENEFIT_CHOICE_KINDS.NONE;

/**
 * @typedef {{ key: string, kind: string, benefitType: string | null, offer: Record<string, any> | null, globalOffer: Record<string, any> | null, unlocked?: boolean, progress?: Record<string, any> | null }} BenefitChoice
 */

/**
 * @param {unknown} offerType
 * @returns {boolean}
 */
export function isGiftOfferType(offerType) {
  return GIFT_OFFER_TYPES.includes(String(offerType || ""));
}

/**
 * @param {Record<string, any> | null | undefined} line
 * @returns {boolean}
 */
export function isChosenFreeItemLine(line) {
  return (
    Boolean(line) &&
    CHOSEN_FREE_ITEM_FLAGS.some((flag) => Boolean(line?.[flag]))
  );
}

/**
 * @param {unknown} basketItems
 * @returns {boolean}
 */
export function hasChosenFreeItemLine(basketItems) {
  return Array.isArray(basketItems) && basketItems.some(isChosenFreeItemLine);
}

/**
 * @param {unknown} value
 * @returns {string}
 */
function readId(value) {
  const candidate =
    /** @type {{ _id?: unknown, id?: unknown } | null | undefined} */ (value);
  return String(candidate?._id || candidate?.id || "").trim();
}

/**
 * @param {Record<string, any> | null | undefined} offer
 * @returns {string}
 */
export function offerChoiceKey(offer) {
  return `offer:${readId(offer)}`;
}

/**
 * @param {Record<string, any> | null | undefined} globalOffer
 * @returns {string}
 */
export function globalChoiceKey(globalOffer) {
  return `global:${readId(globalOffer)}`;
}

/**
 * @param {Record<string, any>} offer
 * @returns {string}
 */
function resolveOfferKind(offer) {
  if (offer.gamificationSource === "wheel") return BENEFIT_CHOICE_KINDS.WHEEL;
  if (offer.gamificationSource === "raffle") return BENEFIT_CHOICE_KINDS.RAFFLE;
  return BENEFIT_CHOICE_KINDS.PERSONALIZED;
}

/**
 * @param {unknown} offerType
 * @returns {string}
 */
export function resolveBenefitType(offerType) {
  if (isGiftOfferType(offerType)) return BENEFIT_TYPES.GIFT;
  if (isDiscountOfferType(offerType)) return BENEFIT_TYPES.DISCOUNT;
  return BENEFIT_TYPES.PERK;
}

/**
 * Liste les avantages que le client peut choisir pour ce panier.
 * @param {{
 *   availableOffers?: Array<Record<string, any>>,
 *   eligibleGlobalOffer?: Record<string, any> | null,
 *   firstOrderEligible?: boolean,
 * }} input
 * @returns {BenefitChoice[]}
 */
export function buildBenefitChoices(input) {
  const offers = Array.isArray(input.availableOffers)
    ? input.availableOffers
    : [];
  /** @type {BenefitChoice[]} */
  const choices = offers
    .filter((offer) => Boolean(readId(offer)))
    .map((offer) => ({
      key: offerChoiceKey(offer),
      kind: resolveOfferKind(offer),
      benefitType: resolveBenefitType(offer.offerType),
      offer,
      globalOffer: null,
    }));
  if (input.eligibleGlobalOffer && readId(input.eligibleGlobalOffer)) {
    choices.push({
      key: globalChoiceKey(input.eligibleGlobalOffer),
      kind: BENEFIT_CHOICE_KINDS.GLOBAL,
      benefitType: BENEFIT_TYPES.GIFT,
      offer: null,
      globalOffer: input.eligibleGlobalOffer,
    });
  }
  const fallbackKind = input.firstOrderEligible
    ? BENEFIT_CHOICE_KINDS.FIRST_ORDER
    : BENEFIT_CHOICE_KINDS.NONE;
  choices.push({
    key: input.firstOrderEligible ? FIRST_ORDER_KEY : NONE_KEY,
    kind: fallbackKind,
    benefitType: input.firstOrderEligible ? BENEFIT_TYPES.DISCOUNT : null,
    offer: null,
    globalOffer: null,
  });
  return choices;
}

/**
 * Avantage déjà présent dans le panier, d'après ses lignes offertes et l'offre active.
 * @param {{
 *   basketItems?: Array<Record<string, any>>,
 *   smartOffer?: Record<string, any> | null,
 *   smartOfferManuallyDisabled?: boolean,
 * }} input
 * @returns {string | null}
 */
function readAppliedChoiceKey(input) {
  const items = Array.isArray(input.basketItems) ? input.basketItems : [];
  const gamificationLine = items.find((line) => line?.isGamificationFreeItem);
  if (gamificationLine)
    return `offer:${String(gamificationLine.gamificationOfferId || "")}`;
  const globalLine = items.find((line) => line?.isGlobalOfferFreeItem);
  if (globalLine) return `global:${String(globalLine.globalOfferId || "")}`;
  if (input.smartOffer && !input.smartOfferManuallyDisabled)
    return offerChoiceKey(input.smartOffer);
  return null;
}

/**
 * Choix en cours : celui du client s'il est encore proposé, sinon l'avantage déjà au panier,
 * sinon la remise 1re commande (ou aucun avantage).
 * @param {{
 *   choices: BenefitChoice[],
 *   explicitKey?: string | null,
 *   basketItems?: Array<Record<string, any>>,
 *   smartOffer?: Record<string, any> | null,
 *   smartOfferManuallyDisabled?: boolean,
 * }} input
 * @returns {BenefitChoice}
 */
export function resolveCurrentBenefitChoice(input) {
  const choices = input.choices;
  const fallback = /** @type {BenefitChoice} */ (choices[choices.length - 1]);
  const pickable = choices.filter((choice) => choice.unlocked !== false);
  const byKey = (/** @type {string | null | undefined} */ key) =>
    key ? pickable.find((choice) => choice.key === key) || null : null;
  const applied = byKey(readAppliedChoiceKey(input));
  if (applied && applied.kind !== BENEFIT_CHOICE_KINDS.PERSONALIZED)
    return applied;
  return byKey(input.explicitKey) || applied || fallback;
}

/**
 * Le gain de roue / tirage choisi doit-il être ajouté au panier comme article offert ?
 * @param {BenefitChoice | null | undefined} choice
 * @returns {boolean}
 */
export function isGamificationGiftChoice(choice) {
  if (!choice?.offer) return false;
  const isGame =
    choice.kind === BENEFIT_CHOICE_KINDS.WHEEL ||
    choice.kind === BENEFIT_CHOICE_KINDS.RAFFLE;
  return isGame && choice.offer.offerType === "free_item";
}

/**
 * La ligne offerte appartient-elle à l'avantage choisi ?
 * @param {Record<string, any>} line
 * @param {BenefitChoice} choice
 * @returns {boolean}
 */
function lineBelongsToChoice(line, choice) {
  if (line.isGamificationFreeItem)
    return choice.key === `offer:${String(line.gamificationOfferId || "")}`;
  if (line.isGlobalOfferFreeItem)
    return choice.kind === BENEFIT_CHOICE_KINDS.GLOBAL;
  const giftOfferId = String(line.smartOfferGiftOfferId || "");
  if (!choice.offer) return false;
  return !giftOfferId || choice.key === `offer:${giftOfferId}`;
}

/**
 * Ce qu'il faut faire au panier pour passer à un autre avantage.
 * @param {{ choice: BenefitChoice, basketItems?: Array<Record<string, any>> }} input
 * @returns {{ lineUidsToRemove: string[], activateOffer: Record<string, any> | null, addGamificationGift: boolean }}
 */
export function planBenefitSwitch(input) {
  const items = Array.isArray(input.basketItems) ? input.basketItems : [];
  const { choice } = input;
  const lineUidsToRemove = items
    .filter(
      (line) =>
        isChosenFreeItemLine(line) && !lineBelongsToChoice(line, choice),
    )
    .map((line) => String(line.uid || ""))
    .filter(Boolean);
  const giftAlreadyInCart = items.some(
    (line) => line?.isGamificationFreeItem && lineBelongsToChoice(line, choice),
  );
  const isMainOffer =
    Boolean(choice.offer) && !isGamificationGiftChoice(choice);
  return {
    lineUidsToRemove,
    activateOffer: isMainOffer ? choice.offer : null,
    addGamificationGift: isGamificationGiftChoice(choice) && !giftAlreadyInCart,
  };
}

/**
 * Ce choix fait-il perdre la remise 1re commande ? (article gratuit ou rabais au choix)
 * @param {BenefitChoice | null | undefined} choice
 * @param {boolean} firstOrderEligible
 * @returns {boolean}
 */
export function choiceRemovesFirstOrderDiscount(choice, firstOrderEligible) {
  if (!firstOrderEligible || !choice) return false;
  return choice.benefitType === BENEFIT_TYPES.GIFT ||
    choice.benefitType === BENEFIT_TYPES.DISCOUNT
    ? choice.kind !== BENEFIT_CHOICE_KINDS.FIRST_ORDER
    : false;
}

/**
 * Avantages devenus admissibles depuis la dernière évaluation du panier (hors choix en cours).
 * @param {{ previousKeys: string[], choices: BenefitChoice[], currentKey: string }} input
 * @returns {BenefitChoice[]}
 */
export function findNewlyAvailableChoices(input) {
  const known = new Set(input.previousKeys);
  return input.choices.filter(
    (choice) =>
      choice.unlocked !== false &&
      !known.has(choice.key) &&
      choice.key !== input.currentKey &&
      choice.kind !== BENEFIT_CHOICE_KINDS.FIRST_ORDER &&
      choice.kind !== BENEFIT_CHOICE_KINDS.NONE,
  );
}
