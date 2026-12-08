import {
  buildAutoAddedGiftBasketPayload,
  evaluateAutoGiftSyncAction,
  isGiftOfferEligibleForAutoAdd,
} from "../cart/autoGiftPolicy";

const CHURROS_ITEM = {
  _id: "gift-churros",
  name: "Churros",
  image: "https://example.com/churros.jpg",
  category: { _id: "cat-desserts", name: "Desserts", slug: "desserts" },
  prices: [
    { size: "Régulier", price: 5.99 },
    { size: "Grand", price: 8.99 },
  ],
};

const POUTINE_ITEM = {
  _id: "trigger-poutine",
  name: "Poutine",
  image: "https://example.com/poutine.jpg",
  category: { _id: "cat-poutines", name: "Poutines", slug: "poutines" },
  prices: [
    { size: "Moyenne", price: 11.99 },
    { size: "Grande", price: 15.99 },
  ],
};

const PAID_CART_ITEM = {
  uid: "paid-1",
  id: "paid-item-1",
  name: "Burger",
  price: 12,
};

describe("autoGiftPolicy", () => {
  test("never auto-adds to an empty cart and adds free_item without threshold once paid item exists", () => {
    const smartOffer = {
      _id: "offer-free-no-threshold",
      offerType: "free_item",
      bonusThreshold: 0,
      freeItems: [{ item: CHURROS_ITEM, size: "Régulier" }],
    };

    expect(
      evaluateAutoGiftSyncAction({
        smartOffer,
        smartOfferActivated: true,
        basketItems: [],
        basketSubtotal: 0,
      }),
    ).toEqual({ type: "noop" });

    const qualified = evaluateAutoGiftSyncAction({
      smartOffer,
      smartOfferActivated: true,
      basketItems: [PAID_CART_ITEM],
      basketSubtotal: 12,
    });
    expect(qualified.type).toBe("add");
    expect(qualified.offerId).toBe("offer-free-no-threshold");
    expect(qualified.shouldAnnounce).toBe(true);
    expect(qualified.hasMultipleChoices).toBe(false);
    expect(qualified.payload).toMatchObject({
      id: "gift-churros",
      name: "Churros",
      price: 0,
      basePrice: 5.99,
      size: "Régulier",
      lockedSize: "Régulier",
      isSmartOfferFreeItem: true,
      autoAddedSmartOfferGift: true,
      smartOfferGiftOfferId: "offer-free-no-threshold",
    });
  });

  test("waits for threshold and auto-reverts when subtotal drops below threshold", () => {
    const smartOffer = {
      _id: "offer-free-threshold",
      offerType: "free_item",
      bonusThreshold: 20,
      freeItem: CHURROS_ITEM,
      giftItemSize: "Grand",
    };

    expect(
      evaluateAutoGiftSyncAction({
        smartOffer,
        smartOfferActivated: true,
        basketItems: [PAID_CART_ITEM],
        basketSubtotal: 12,
      }),
    ).toEqual({ type: "noop" });

    const qualified = evaluateAutoGiftSyncAction({
      smartOffer,
      smartOfferActivated: true,
      basketItems: [PAID_CART_ITEM, { uid: "paid-2", id: "paid-2", price: 9 }],
      basketSubtotal: 21,
    });
    expect(qualified.type).toBe("add");
    expect(qualified.payload.size).toBe("Grand");
    expect(qualified.payload.basePrice).toBe(8.99);

    const autoAddedGift = {
      uid: "auto-gift-uid",
      ...buildAutoAddedGiftBasketPayload(smartOffer),
    };
    expect(
      evaluateAutoGiftSyncAction({
        smartOffer,
        smartOfferActivated: true,
        basketItems: [PAID_CART_ITEM, autoAddedGift],
        basketSubtotal: 12,
      }),
    ).toEqual({ type: "remove", uid: "auto-gift-uid" });
  });

  test("supports configured mystery_gift and skips unpopulated mystery_gift", () => {
    const unpopulatedOffer = {
      _id: "offer-mystery-empty",
      offerType: "mystery_gift",
      mysteryThreshold: 15,
      freeItems: [],
    };
    expect(
      isGiftOfferEligibleForAutoAdd({
        smartOffer: unpopulatedOffer,
        smartOfferActivated: true,
        basketItems: [PAID_CART_ITEM],
        basketSubtotal: 25,
      }),
    ).toBe(false);

    const populatedOffer = {
      _id: "offer-mystery-multi",
      offerType: "mystery_gift",
      mysteryThreshold: 15,
      freeItems: [
        { item: CHURROS_ITEM, size: "Régulier" },
        { item: POUTINE_ITEM, size: "Moyenne" },
      ],
    };
    const multiChoiceResult = evaluateAutoGiftSyncAction({
      smartOffer: populatedOffer,
      smartOfferActivated: true,
      basketItems: [PAID_CART_ITEM],
      basketSubtotal: 18,
    });
    expect(multiChoiceResult).toEqual({
      type: "prompt_choose",
      offerId: "offer-mystery-multi",
      choiceCount: 2,
      shouldAnnounce: true,
      hasMultipleChoices: true,
    });
    expect(
      evaluateAutoGiftSyncAction({
        smartOffer: populatedOffer,
        smartOfferActivated: true,
        basketItems: [PAID_CART_ITEM],
        basketSubtotal: 18,
        announcedOfferId: "offer-mystery-multi",
      }),
    ).toEqual({ type: "noop" });

    const singleChoiceOffer = {
      ...populatedOffer,
      _id: "offer-mystery-single",
      freeItems: [{ item: CHURROS_ITEM, size: "Régulier" }],
    };
    const singleResult = evaluateAutoGiftSyncAction({
      smartOffer: singleChoiceOffer,
      smartOfferActivated: true,
      basketItems: [PAID_CART_ITEM],
      basketSubtotal: 18,
    });
    expect(singleResult.type).toBe("add");
    expect(singleResult.hasMultipleChoices).toBe(false);
    expect(singleResult.payload.id).toBe("gift-churros");
  });

  test("enforces paid trigger item and size for buy_one_get_one and removes when trigger is gone", () => {
    const bogoOffer = {
      _id: "offer-bogo",
      offerType: "buy_one_get_one",
      triggerItem: POUTINE_ITEM,
      triggerItemSize: "Moyenne",
      freeItems: [{ item: POUTINE_ITEM, size: "Moyenne" }],
    };

    const freeTriggerCandidate = {
      uid: "sub-free",
      id: "trigger-poutine",
      size: "Moyenne",
      price: 0,
      isSubscriptionFreeItem: true,
    };
    expect(
      evaluateAutoGiftSyncAction({
        smartOffer: bogoOffer,
        smartOfferActivated: true,
        basketItems: [freeTriggerCandidate],
        basketSubtotal: 12,
      }),
    ).toEqual({ type: "noop" });

    const matchingTrigger = {
      uid: "paid-moyenne",
      id: "trigger-poutine",
      size: "Moyenne",
      price: 11.99,
    };
    const added = evaluateAutoGiftSyncAction({
      smartOffer: bogoOffer,
      smartOfferActivated: true,
      basketItems: [matchingTrigger],
      basketSubtotal: 11.99,
    });
    expect(added.type).toBe("add");

    const autoAddedGift = {
      uid: "bogo-gift-uid",
      ...added.payload,
    };
    expect(
      evaluateAutoGiftSyncAction({
        smartOffer: bogoOffer,
        smartOfferActivated: true,
        basketItems: [PAID_CART_ITEM, autoAddedGift],
        basketSubtotal: 12,
      }),
    ).toEqual({ type: "remove", uid: "bogo-gift-uid" });
  });

  test("respects optedOutOfferId, announcedOfferId, and existing smart-offer gifts", () => {
    const smartOffer = {
      _id: "offer-1",
      offerType: "free_item",
      bonusThreshold: 0,
      freeItems: [{ item: CHURROS_ITEM, size: "Régulier" }],
    };

    expect(
      evaluateAutoGiftSyncAction({
        smartOffer,
        smartOfferActivated: true,
        basketItems: [PAID_CART_ITEM],
        basketSubtotal: 12,
        optedOutOfferId: "offer-1",
      }),
    ).toEqual({ type: "noop" });

    const alreadyAnnounced = evaluateAutoGiftSyncAction({
      smartOffer,
      smartOfferActivated: true,
      basketItems: [PAID_CART_ITEM],
      basketSubtotal: 12,
      announcedOfferId: "offer-1",
    });
    expect(alreadyAnnounced.type).toBe("add");
    expect(alreadyAnnounced.shouldAnnounce).toBe(false);

    expect(
      evaluateAutoGiftSyncAction({
        smartOffer,
        smartOfferActivated: true,
        basketItems: [
          PAID_CART_ITEM,
          {
            uid: "manual-gift",
            id: "gift-churros",
            isSmartOfferFreeItem: true,
          },
        ],
        basketSubtotal: 12,
      }),
    ).toEqual({ type: "noop" });
  });
});
