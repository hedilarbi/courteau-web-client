"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSmartOffer } from "@/context/SmartOfferContext";
import { buildGamificationGiftBasketItem } from "@/domain/gamification/cartGamificationGiftPolicy";
import {
  buildBenefitChoices,
  findNewlyAvailableChoices,
  planBenefitSwitch,
  resolveCurrentBenefitChoice,
} from "@/domain/cart/orderBenefitChoicePolicy";
import {
  attachUnlockProgress,
  findClosestLockedChoice,
} from "@/domain/cart/benefitUnlockProgressPolicy";

/**
 * Un seul avantage au choix par commande (ADR 0016 du serveur) : le client le choisit dans le
 * panier. À chaque mise à jour du panier, un avantage devenu admissible ouvre la fenêtre de choix.
 * @param {{
 *   user: Record<string, any> | null,
 *   basketItems: Array<Record<string, any>>,
 *   addToBasket: (line: Record<string, any>) => void,
 *   removeFromBasket: (payload: { uid: string, isAutoRevert?: boolean }) => void,
 *   clearAutoGiftOptOutForOffer?: (offerId: string | null) => void,
 *   eligibleGlobalOffer?: Record<string, any> | null,
 *   globalProgress?: { offer: Record<string, any>, threshold: number, current: number } | null,
 *   subTotal?: number,
 *   clubDiscountPercent?: number,
 *   isReady?: boolean,
 * }} params
 */
export function useWebCartBenefitChoice({
  user,
  basketItems,
  addToBasket,
  removeFromBasket,
  clearAutoGiftOptOutForOffer = null,
  eligibleGlobalOffer = null,
  globalProgress = null,
  subTotal = 0,
  clubDiscountPercent = 0,
  isReady = true,
}) {
  const {
    availableOffers,
    smartOffer,
    smartOfferManuallyDisabled,
    chosenBenefitKey,
    chooseBenefit,
    selectSmartOffer,
    activateSmartOffer,
    deactivateSmartOffer,
  } = useSmartOffer();
  const [modalVisible, setModalVisible] = useState(false);
  const [newChoice, setNewChoice] = useState(null);
  const knownKeysRef = useRef(null);
  const firstOrderEligible =
    Boolean(user?._id) && !user?.firstOrderDiscountApplied;
  const items = useMemo(
    () => (Array.isArray(basketItems) ? basketItems : []),
    [basketItems],
  );

  const choices = useMemo(
    () =>
      attachUnlockProgress(
        buildBenefitChoices({
          availableOffers: availableOffers || [],
          eligibleGlobalOffer,
          firstOrderEligible,
        }),
        { subTotal, clubDiscountPercent, firstOrderEligible, globalProgress },
      ),
    [
      availableOffers,
      eligibleGlobalOffer,
      firstOrderEligible,
      subTotal,
      clubDiscountPercent,
      globalProgress,
    ],
  );
  const unlockedKeys = choices
    .filter((choice) => choice.unlocked !== false)
    .map((choice) => choice.key)
    .join("|");
  const current = resolveCurrentBenefitChoice({
    choices,
    explicitKey: chosenBenefitKey,
    basketItems: items,
    smartOffer,
    smartOfferManuallyDisabled,
  });

  // Panier vidé (commande passée ou panier abandonné) : le prochain panier repart sans choix.
  useEffect(() => {
    if (items.length === 0 && chosenBenefitKey) chooseBenefit(null);
  }, [items.length, chosenBenefitKey, chooseBenefit]);

  useEffect(() => {
    if (!isReady) return;
    const keys = unlockedKeys.split("|");
    if (knownKeysRef.current === null) {
      knownKeysRef.current = keys;
      return;
    }
    const unlockedChoices = choices.filter((choice) => choice.unlocked !== false);
    const fresh = findNewlyAvailableChoices({
      previousKeys: knownKeysRef.current,
      choices: unlockedChoices,
      currentKey: current.key,
    });
    knownKeysRef.current = keys;
    if (fresh.length === 0) return;
    setNewChoice(fresh[0]);
    setModalVisible(true);
  }, [isReady, unlockedKeys, choices, current.key]);

  const selectChoice = useCallback(
    (choice) => {
      if (choice?.unlocked === false) return;
      const plan = planBenefitSwitch({ choice, basketItems: items });
      plan.lineUidsToRemove.forEach((uid) =>
        removeFromBasket({ uid, isAutoRevert: true }),
      );
      if (plan.activateOffer) {
        const offerId = plan.activateOffer._id || plan.activateOffer.id;
        if (offerId && typeof clearAutoGiftOptOutForOffer === "function") {
          clearAutoGiftOptOutForOffer(String(offerId));
        }
        activateSmartOffer();
        selectSmartOffer(plan.activateOffer);
      } else {
        deactivateSmartOffer();
      }
      if (plan.addGamificationGift) {
        const giftLine = buildGamificationGiftBasketItem(choice.offer);
        if (giftLine) addToBasket(giftLine);
      }
      chooseBenefit(choice.key);
      setNewChoice(null);
      setModalVisible(false);
    },
    [
      items,
      removeFromBasket,
      addToBasket,
      clearAutoGiftOptOutForOffer,
      activateSmartOffer,
      selectSmartOffer,
      deactivateSmartOffer,
      chooseBenefit,
    ],
  );

  const closeModal = useCallback(() => {
    setNewChoice(null);
    setModalVisible(false);
  }, []);
  const openModal = useCallback(() => setModalVisible(true), []);

  return {
    choices,
    current,
    nextLockedChoice: findClosestLockedChoice(choices),
    firstOrderEligible,
    newChoice,
    modalVisible,
    openModal,
    closeModal,
    selectChoice,
  };
}
