"use client";

import { useCallback, useEffect, useState } from "react";
import {
  useBasket,
  useSelectAutoGiftAnnouncedOfferId,
  useSelectAutoGiftOptedOutOfferId,
} from "@/context/BasketContext";
import { evaluateAutoGiftSyncAction } from "@/domain/cart/autoGiftPolicy";

export function useAutoAddSmartOfferGift({
  enabled = true,
  smartOffer,
  smartOfferActivated,
  basketItems,
  basketOffers,
  basketRewards,
  basketSubtotal,
  onCustomizeSingleGift,
  onChangeMultipleGifts,
}) {
  const { addToBasket, removeFromBasket, markAutoGiftAnnouncedForOffer } =
    useBasket();
  const announcedOfferId = useSelectAutoGiftAnnouncedOfferId();
  const optedOutOfferId = useSelectAutoGiftOptedOutOfferId();
  const [modalState, setModalState] = useState(null);

  useEffect(() => {
    if (!enabled) return;
    const action = evaluateAutoGiftSyncAction({
      smartOffer,
      smartOfferActivated,
      basketItems,
      basketOffers,
      basketRewards,
      basketSubtotal,
      announcedOfferId,
      optedOutOfferId,
    });

    if (action.type === "remove") {
      removeFromBasket({ uid: action.uid, isAutoRevert: true });
      setModalState(null);
      return;
    }

    if (action.type === "prompt_choose") {
      markAutoGiftAnnouncedForOffer(action.offerId);
      setModalState({
        mode: "choose",
        isMystery: smartOffer?.offerType === "mystery_gift",
        hasMultipleChoices: true,
        gift: null,
      });
      return;
    }

    if (action.type === "add") {
      addToBasket(action.payload);
      if (action.shouldAnnounce) {
        markAutoGiftAnnouncedForOffer(action.offerId);
        setModalState({
          mode: "added",
          isMystery: smartOffer?.offerType === "mystery_gift",
          hasMultipleChoices: false,
          gift: {
            id: action.payload.id,
            name: action.payload.name,
            size: action.payload.size,
            lockedSize: action.payload.lockedSize,
            image: action.payload.image,
          },
        });
      }
    }
  }, [
    enabled,
    smartOffer,
    smartOfferActivated,
    basketItems,
    basketOffers,
    basketRewards,
    basketSubtotal,
    announcedOfferId,
    optedOutOfferId,
    addToBasket,
    removeFromBasket,
    markAutoGiftAnnouncedForOffer,
  ]);

  const onClose = useCallback(() => setModalState(null), []);

  const onPrimaryAction = useCallback(() => {
    const current = modalState;
    setModalState(null);
    if (current?.mode === "choose" && onChangeMultipleGifts) {
      onChangeMultipleGifts();
    }
  }, [modalState, onChangeMultipleGifts]);

  const onSecondaryAction = useCallback(() => {
    const current = modalState;
    setModalState(null);
    if (!current || current.mode === "choose") return;
    const existingGift = (basketItems || []).find(
      (item) => item?.isSmartOfferFreeItem,
    );
    if (onCustomizeSingleGift) {
      onCustomizeSingleGift(existingGift || current.gift, current.gift);
    }
  }, [modalState, basketItems, onCustomizeSingleGift]);

  return {
    mode: modalState?.mode || "added",
    visible: Boolean(modalState),
    gift: modalState?.gift || null,
    hasMultipleChoices: Boolean(modalState?.hasMultipleChoices),
    isMystery: Boolean(modalState?.isMystery),
    onClose,
    onPrimaryAction,
    onSecondaryAction:
      modalState?.mode === "choose"
        ? onClose
        : onCustomizeSingleGift
          ? onSecondaryAction
          : null,
  };
}
