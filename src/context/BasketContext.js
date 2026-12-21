// BasketContext.js
import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useReducer,
} from "react";

import { sendGTMEvent } from "@next/third-parties/google";
import { v4 as uuidv4 } from "uuid";

// ---------- State ----------
const initialState = {
  items: [],
  offers: [],
  rewards: [],
  size: 0,
  subtotal: 0,
  suggestionsCompleted: false,
  missingGiftWarningDismissedOfferId: null,
  autoGiftAnnouncedOfferId: null,
  autoGiftOptedOutOfferId: null,
};

// small helper to keep money stable (optional)
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

function resolveRemovedGiftFlags(state, removed, isAutoRevert) {
  if (!removed?.isSmartOfferFreeItem || !removed?.smartOfferGiftOfferId) {
    return {
      missingGiftWarningDismissedOfferId:
        state.missingGiftWarningDismissedOfferId,
      autoGiftAnnouncedOfferId: state.autoGiftAnnouncedOfferId,
      autoGiftOptedOutOfferId: state.autoGiftOptedOutOfferId,
    };
  }
  const offerId = String(removed.smartOfferGiftOfferId);
  if (isAutoRevert === true) {
    return {
      missingGiftWarningDismissedOfferId:
        state.missingGiftWarningDismissedOfferId,
      autoGiftAnnouncedOfferId: null,
      autoGiftOptedOutOfferId: state.autoGiftOptedOutOfferId,
    };
  }
  return {
    missingGiftWarningDismissedOfferId: offerId,
    autoGiftAnnouncedOfferId: state.autoGiftAnnouncedOfferId,
    autoGiftOptedOutOfferId: offerId,
  };
}

// ---------- Reducer ----------
function basketReducer(state, action) {
  switch (action.type) {
    case "addToBasket": {
      const added = { ...action.payload, uid: uuidv4() };
      return {
        ...state,
        items: [...state.items, added],
        size: state.size + 1,
        subtotal: round2(state.subtotal + (action.payload?.price || 0)),
      };
    }

    // delete first item by product id
    case "deleteFromBasket": {
      const idx = state.items.findIndex((it) => it.id === action.payload.id);
      if (idx < 0) return state;
      const removed = state.items[idx];
      const itemPrice = removed?.price || 0;
      const items = [...state.items];
      items.splice(idx, 1);
      const nextSize = Math.max(0, state.size - 1);
      const giftFlags = resolveRemovedGiftFlags(
        state,
        removed,
        action.payload?.isAutoRevert === true,
      );
      return {
        ...state,
        items,
        size: nextSize,
        subtotal: round2(Math.max(0, state.subtotal - itemPrice)),
        suggestionsCompleted:
          nextSize === 0 ? false : state.suggestionsCompleted,
        missingGiftWarningDismissedOfferId:
          nextSize === 0 ? null : giftFlags.missingGiftWarningDismissedOfferId,
        autoGiftAnnouncedOfferId:
          nextSize === 0 ? null : giftFlags.autoGiftAnnouncedOfferId,
        autoGiftOptedOutOfferId:
          nextSize === 0 ? null : giftFlags.autoGiftOptedOutOfferId,
      };
    }

    // remove by unique uid
    case "removeFromBasket": {
      const targetUid =
        typeof action.payload === "object"
          ? action.payload?.uid
          : action.payload;
      const isAutoRevert =
        typeof action.payload === "object" &&
        action.payload?.isAutoRevert === true;
      const idx = state.items.findIndex((it) => it.uid === targetUid);

      if (idx < 0) return state;
      const removed = state.items[idx];
      const itemPrice = removed?.price || 0;
      const items = [...state.items];
      items.splice(idx, 1);
      const nextSize = Math.max(0, state.size - 1);
      const giftFlags = resolveRemovedGiftFlags(state, removed, isAutoRevert);
      return {
        ...state,
        items,
        size: nextSize,
        subtotal: round2(Math.max(0, state.subtotal - itemPrice)),
        suggestionsCompleted:
          nextSize === 0 ? false : state.suggestionsCompleted,
        missingGiftWarningDismissedOfferId:
          nextSize === 0 ? null : giftFlags.missingGiftWarningDismissedOfferId,
        autoGiftAnnouncedOfferId:
          nextSize === 0 ? null : giftFlags.autoGiftAnnouncedOfferId,
        autoGiftOptedOutOfferId:
          nextSize === 0 ? null : giftFlags.autoGiftOptedOutOfferId,
      };
    }

    case "addOfferToBasket": {
      const added = { ...action.payload, uid: uuidv4() };
      return {
        ...state,
        offers: [...state.offers, added],
        size: state.size + 1,
        subtotal: round2(state.subtotal + (action.payload?.price || 0)),
      };
    }

    case "removeOfferFromBasket": {
      const idx = state.offers.findIndex((it) => it.uid === action.payload);
      if (idx < 0) return state;
      const itemPrice = state.offers[idx]?.price || 0;
      const offers = [...state.offers];
      offers.splice(idx, 1);
      const nextSize = Math.max(0, state.size - 1);
      return {
        ...state,
        offers,
        size: nextSize,
        subtotal: round2(Math.max(0, state.subtotal - itemPrice)),
        suggestionsCompleted:
          nextSize === 0 ? false : state.suggestionsCompleted,
        missingGiftWarningDismissedOfferId:
          nextSize === 0 ? null : state.missingGiftWarningDismissedOfferId,
        autoGiftAnnouncedOfferId:
          nextSize === 0 ? null : state.autoGiftAnnouncedOfferId,
        autoGiftOptedOutOfferId:
          nextSize === 0 ? null : state.autoGiftOptedOutOfferId,
      };
    }

    case "addRewardToBasket": {
      const added = { ...action.payload, uid: uuidv4() };
      const extraPrice = Number(action.payload?.extraPrice) || 0;
      return {
        ...state,
        rewards: [...state.rewards, added],
        size: state.size + 1,
        subtotal: round2(state.subtotal + extraPrice),
      };
    }

    case "removeRewardFromBasket": {
      const rewardIdentity =
        typeof action.payload === "object"
          ? action.payload?.uid || action.payload?._id || action.payload?.id
          : action.payload;
      const idx = state.rewards.findIndex(
        (it) =>
          it.uid === rewardIdentity ||
          it._id === rewardIdentity ||
          it.id === rewardIdentity,
      );
      if (idx < 0) return state;
      const extraPrice = Number(state.rewards[idx]?.extraPrice) || 0;
      const rewards = [...state.rewards];
      rewards.splice(idx, 1);
      const nextSize = Math.max(0, state.size - 1);
      return {
        ...state,
        rewards,
        size: nextSize,
        subtotal: round2(Math.max(0, state.subtotal - extraPrice)),
        suggestionsCompleted:
          nextSize === 0 ? false : state.suggestionsCompleted,
        missingGiftWarningDismissedOfferId:
          nextSize === 0 ? null : state.missingGiftWarningDismissedOfferId,
        autoGiftAnnouncedOfferId:
          nextSize === 0 ? null : state.autoGiftAnnouncedOfferId,
        autoGiftOptedOutOfferId:
          nextSize === 0 ? null : state.autoGiftOptedOutOfferId,
      };
    }

    case "updateItemInBasket": {
      const idx = state.items.findIndex((it) => it.uid === action.payload.uid);
      if (idx < 0) return state;
      const old = state.items[idx];
      const items = [...state.items];
      items[idx] = {
        ...old,
        customization: action.payload.customization,
        price: action.payload.price,
        basePrice: action.payload.basePrice ?? old.basePrice,
        originalPrice: action.payload.originalPrice ?? old.originalPrice,
        subscriptionFreeItemExtraPrice:
          action.payload.subscriptionFreeItemExtraPrice ??
          old.subscriptionFreeItemExtraPrice,
        birthdayFreeItemExtraPrice:
          action.payload.birthdayFreeItemExtraPrice ??
          old.birthdayFreeItemExtraPrice,
        smartOfferFreeItemExtraPrice:
          action.payload.smartOfferFreeItemExtraPrice ??
          old.smartOfferFreeItemExtraPrice,
        category: action.payload.category ?? old.category,
        categoryName: action.payload.categoryName ?? old.categoryName,
        categorySlug: action.payload.categorySlug ?? old.categorySlug,
        promoLocked: action.payload.promoLocked ?? old.promoLocked,
        isSubscriptionFreeItem:
          action.payload.isSubscriptionFreeItem ?? old.isSubscriptionFreeItem,
        isBirthdayFreeItem:
          action.payload.isBirthdayFreeItem ?? old.isBirthdayFreeItem,
        isSmartOfferFreeItem:
          action.payload.isSmartOfferFreeItem ?? old.isSmartOfferFreeItem,
        isBundleItem: action.payload.isBundleItem ?? old.isBundleItem,
        userBundleId: action.payload.userBundleId ?? old.userBundleId,
        isGlobalOfferFreeItem:
          action.payload.isGlobalOfferFreeItem ?? old.isGlobalOfferFreeItem,
        globalOfferId: action.payload.globalOfferId ?? old.globalOfferId,
        isGamificationFreeItem:
          action.payload.isGamificationFreeItem ?? old.isGamificationFreeItem,
        gamificationOfferId:
          action.payload.gamificationOfferId ?? old.gamificationOfferId,
        gamificationSource:
          action.payload.gamificationSource ?? old.gamificationSource,
        lockedSize: action.payload.lockedSize ?? old.lockedSize,
        size: action.payload.size,
        comment: action.payload.comment,
      };
      const subtotal = round2(
        state.subtotal - (old?.price || 0) + (action.payload?.price || 0),
      );
      return { ...state, items, subtotal };
    }

    case "updateOfferInBasket": {
      const idx = state.offers.findIndex((it) => it.uid === action.payload.uid);
      if (idx < 0) return state;
      const old = state.offers[idx];
      const offers = [...state.offers];
      offers[idx] = {
        ...old,
        customization: action.payload.customizations ?? old.customization,
        customizations: action.payload.customizations,
        price: action.payload.price,
        comment: action.payload.comment,
        // Offre à choix : les articles choisis peuvent changer à la modification.
        items: Array.isArray(action.payload.items)
          ? action.payload.items
          : old.items,
      };
      const subtotal = round2(
        state.subtotal - (old?.price || 0) + (action.payload?.price || 0),
      );
      return { ...state, offers, subtotal };
    }

    // Cadeau d'offre gardé au prix normal quand le client désactive l'offre (prix normal =
    // basePrice + suppléments) ; la taille est mémorisée : changer de taille invalide le cadeau.
    case "convertSmartOfferGiftToPaid": {
      const idx = state.items.findIndex((it) => it.uid === action.payload);
      if (idx < 0 || !state.items[idx].isSmartOfferFreeItem) return state;
      const old = state.items[idx];
      const paidPrice = round2(
        (Number(old.basePrice) || 0) + (Number(old.price) || 0),
      );
      const items = [...state.items];
      items[idx] = {
        ...old,
        price: paidPrice,
        isSmartOfferFreeItem: false,
        wasSmartOfferGift: true,
        smartOfferGiftSize: String(old.size?.size ?? old.size ?? "")
          .trim()
          .toLowerCase(),
      };
      return {
        ...state,
        items,
        subtotal: round2(state.subtotal - (old.price || 0) + paidPrice),
      };
    }

    case "restoreSmartOfferGift": {
      const idx = state.items.findIndex((it) => it.uid === action.payload);
      if (idx < 0 || !state.items[idx].wasSmartOfferGift) return state;
      const old = state.items[idx];
      const giftPrice = round2(
        Math.max(0, (Number(old.price) || 0) - (Number(old.basePrice) || 0)),
      );
      const items = [...state.items];
      items[idx] = {
        ...old,
        price: giftPrice,
        isSmartOfferFreeItem: true,
        wasSmartOfferGift: false,
      };
      return {
        ...state,
        items,
        subtotal: round2(state.subtotal - (old.price || 0) + giftPrice),
      };
    }

    case "markCartSuggestionsCompleted":
      return { ...state, suggestionsCompleted: true };

    case "dismissMissingGiftWarningForOffer":
      return {
        ...state,
        missingGiftWarningDismissedOfferId: action.payload
          ? String(action.payload)
          : null,
      };

    case "markAutoGiftAnnouncedForOffer":
      return {
        ...state,
        autoGiftAnnouncedOfferId: action.payload
          ? String(action.payload)
          : null,
      };

    case "clearAutoGiftOptOutForOffer": {
      const targetId = action.payload ? String(action.payload) : null;
      return {
        ...state,
        autoGiftOptedOutOfferId:
          !targetId || state.autoGiftOptedOutOfferId === targetId
            ? null
            : state.autoGiftOptedOutOfferId,
        missingGiftWarningDismissedOfferId:
          !targetId || state.missingGiftWarningDismissedOfferId === targetId
            ? null
            : state.missingGiftWarningDismissedOfferId,
      };
    }

    case "applyBundleCreditToItem": {
      const { uid, userBundleId } = action.payload || {};
      const idx = state.items.findIndex((it) => it.uid === uid);
      if (idx < 0 || !userBundleId) return state;
      const old = state.items[idx];
      if (old.isBundleItem) return state;
      const extras = (old.customization || []).reduce(
        (s, c) => s + Number(c?.price || 0),
        0,
      );
      const nextPrice = round2(Math.max(0, extras));
      const inferredBase = round2(
        Math.max(0, (Number(old.price) || 0) - extras),
      );
      const items = [...state.items];
      items[idx] = {
        ...old,
        basePrice: round2(old.basePrice ?? inferredBase),
        price: nextPrice,
        isBundleItem: true,
        userBundleId: String(userBundleId),
      };
      return {
        ...state,
        items,
        subtotal: round2(
          Math.max(0, state.subtotal - (old.price || 0) + nextPrice),
        ),
      };
    }

    case "removeBundleCreditFromItem": {
      const uid =
        typeof action.payload === "object"
          ? action.payload?.uid
          : action.payload;
      const idx = state.items.findIndex((it) => it.uid === uid);
      if (idx < 0) return state;
      const old = state.items[idx];
      if (!old.isBundleItem) return state;
      const extras = (old.customization || []).reduce(
        (s, c) => s + Number(c?.price || 0),
        0,
      );
      const restoredPrice = round2(Number(old.basePrice || 0) + extras);
      const items = [...state.items];
      items[idx] = {
        ...old,
        price: restoredPrice,
        isBundleItem: false,
        userBundleId: null,
      };
      return {
        ...state,
        items,
        subtotal: round2(
          Math.max(0, state.subtotal - (old.price || 0) + restoredPrice),
        ),
      };
    }

    case "removeAllGlobalOfferGifts": {
      const kept = state.items.filter((it) => !it?.isGlobalOfferFreeItem);
      if (kept.length === state.items.length) return state;
      const removedList = state.items.filter((it) => it?.isGlobalOfferFreeItem);
      const removedPrice = removedList.reduce(
        (s, it) => s + Number(it?.price || 0),
        0,
      );
      const nextSize = Math.max(0, state.size - removedList.length);
      return {
        ...state,
        items: kept,
        size: nextSize,
        subtotal: round2(Math.max(0, state.subtotal - removedPrice)),
      };
    }

    case "clearBasket":
      return { ...initialState };

    default:
      return state;
  }
}

// ---------- Context ----------
const BasketContext = createContext(null);

export function BasketProvider({ children }) {
  const [state, dispatch] = useReducer(basketReducer, initialState);

  // ---- actions (same names as your slice) ----
  const addToBasket = useCallback((payload) => {
    dispatch({ type: "addToBasket", payload });
    const price = Number(payload.price) || 0;
    sendGTMEvent({ ecommerce: null });
    sendGTMEvent({
      event: "add_to_cart",
      ecommerce: {
        currency: "CAD",
        value: price,
        items: [
          {
            item_id: String(payload.id),
            item_name: payload.name,
            price,
            quantity: 1,
            ...(payload.categoryName
              ? { item_category: payload.categoryName }
              : {}),
          },
        ],
      },
    });
  }, []);
  const deleteFromBasket = useCallback(
    (payload) => dispatch({ type: "deleteFromBasket", payload }),
    [],
  );
  const removeFromBasket = useCallback(
    (payload) => dispatch({ type: "removeFromBasket", payload }),
    [],
  );
  const addOfferToBasket = useCallback((payload) => {
    dispatch({ type: "addOfferToBasket", payload });
    const price = Number(payload.price) || 0;
    sendGTMEvent({ ecommerce: null });
    sendGTMEvent({
      event: "add_to_cart",
      ecommerce: {
        currency: "CAD",
        value: price,
        items: [
          {
            item_id: String(payload.id),
            item_name: payload.name,
            price,
            quantity: 1,
          },
        ],
      },
    });
  }, []);
  const removeOfferFromBasket = useCallback(
    (payload) => dispatch({ type: "removeOfferFromBasket", payload }),
    [],
  );
  const addRewardToBasket = useCallback((payload) => {
    dispatch({ type: "addRewardToBasket", payload });
    const price = Number(payload.extraPrice) || 0;
    sendGTMEvent({ ecommerce: null });
    sendGTMEvent({
      event: "add_to_cart",
      ecommerce: {
        currency: "CAD",
        value: price,
        items: [
          {
            item_id: String(payload._id || payload.id),
            item_name: payload.name,
            price,
            quantity: 1,
          },
        ],
      },
    });
  }, []);
  const removeRewardFromBasket = useCallback(
    (payload) => dispatch({ type: "removeRewardFromBasket", payload }),
    [],
  );
  const updateItemInBasket = useCallback(
    (payload) => dispatch({ type: "updateItemInBasket", payload }),
    [],
  );
  const updateOfferInBasket = useCallback(
    (payload) => dispatch({ type: "updateOfferInBasket", payload }),
    [],
  );
  const clearBasket = useCallback(() => dispatch({ type: "clearBasket" }), []);
  const convertSmartOfferGiftToPaid = useCallback(
    (uid) => dispatch({ type: "convertSmartOfferGiftToPaid", payload: uid }),
    [],
  );
  const restoreSmartOfferGift = useCallback(
    (uid) => dispatch({ type: "restoreSmartOfferGift", payload: uid }),
    [],
  );
  const applyBundleCreditToItem = useCallback(
    (payload) => dispatch({ type: "applyBundleCreditToItem", payload }),
    [],
  );
  const removeBundleCreditFromItem = useCallback(
    (uid) => dispatch({ type: "removeBundleCreditFromItem", payload: uid }),
    [],
  );
  const removeAllGlobalOfferGifts = useCallback(
    () => dispatch({ type: "removeAllGlobalOfferGifts" }),
    [],
  );
  const markCartSuggestionsCompleted = useCallback(
    () => dispatch({ type: "markCartSuggestionsCompleted" }),
    [],
  );
  const dismissMissingGiftWarningForOffer = useCallback(
    (offerId) =>
      dispatch({ type: "dismissMissingGiftWarningForOffer", payload: offerId }),
    [],
  );
  const markAutoGiftAnnouncedForOffer = useCallback(
    (offerId) =>
      dispatch({ type: "markAutoGiftAnnouncedForOffer", payload: offerId }),
    [],
  );
  const clearAutoGiftOptOutForOffer = useCallback(
    (offerId) =>
      dispatch({ type: "clearAutoGiftOptOutForOffer", payload: offerId }),
    [],
  );

  const value = useMemo(
    () => ({
      state,
      // actions
      addToBasket,
      deleteFromBasket,
      removeFromBasket,
      addOfferToBasket,
      removeOfferFromBasket,
      addRewardToBasket,
      removeRewardFromBasket,
      updateItemInBasket,
      updateOfferInBasket,
      clearBasket,
      convertSmartOfferGiftToPaid,
      restoreSmartOfferGift,
      applyBundleCreditToItem,
      removeBundleCreditFromItem,
      removeAllGlobalOfferGifts,
      markCartSuggestionsCompleted,
      dismissMissingGiftWarningForOffer,
      markAutoGiftAnnouncedForOffer,
      clearAutoGiftOptOutForOffer,
    }),
    [
      state,
      addToBasket,
      deleteFromBasket,
      removeFromBasket,
      addOfferToBasket,
      removeOfferFromBasket,
      addRewardToBasket,
      removeRewardFromBasket,
      updateItemInBasket,
      updateOfferInBasket,
      clearBasket,
      convertSmartOfferGiftToPaid,
      restoreSmartOfferGift,
      applyBundleCreditToItem,
      removeBundleCreditFromItem,
      removeAllGlobalOfferGifts,
      markCartSuggestionsCompleted,
      dismissMissingGiftWarningForOffer,
      markAutoGiftAnnouncedForOffer,
      clearAutoGiftOptOutForOffer,
    ],
  );

  return (
    <BasketContext.Provider value={value}>{children}</BasketContext.Provider>
  );
}

// ---------- Hooks (selector equivalents) ----------
export function useBasket() {
  const ctx = useContext(BasketContext);
  if (!ctx) throw new Error("useBasket must be used within a BasketProvider");
  return ctx;
}

// exact analogs to your selectors:
export function useSelectBasket() {
  return useBasket().state;
}
export function useSelectBasketItems() {
  return useBasket().state.items;
}
export function useSelectBasketOffers() {
  return useBasket().state.offers;
}
export function useSelectBasketRewards() {
  return useBasket().state.rewards;
}
export function useSelectBasketItemCount() {
  return useBasket().state.size;
}
export function useSelectBasketTotal() {
  return useBasket().state.subtotal;
}
export function useSelectBasketItemWithUID(uid) {
  const items = useSelectBasketItems();
  return useMemo(() => items.filter((it) => it.uid === uid), [items, uid]);
}
export function useSelectBasketItemsWithID(itemId) {
  const items = useSelectBasketItems();
  return useMemo(
    () => items.filter((it) => it.id === itemId).length,
    [items, itemId],
  );
}
export function useSelectBasketOfferWithUID(uid) {
  const offers = useSelectBasketOffers();
  return useMemo(() => offers.filter((it) => it.uid === uid), [offers, uid]);
}
export function useSelectBasketOffersWithID(itemId) {
  const offers = useSelectBasketOffers();
  return useMemo(
    () => offers.filter((it) => it.id === itemId),
    [offers, itemId],
  );
}
export function useSelectCartSuggestionsCompleted() {
  return Boolean(useBasket().state.suggestionsCompleted);
}
export function useSelectMissingGiftWarningDismissedOfferId() {
  return useBasket().state.missingGiftWarningDismissedOfferId || null;
}
export function useSelectAutoGiftAnnouncedOfferId() {
  return useBasket().state.autoGiftAnnouncedOfferId || null;
}
export function useSelectAutoGiftOptedOutOfferId() {
  return useBasket().state.autoGiftOptedOutOfferId || null;
}
