import { resolveSelectedOffer } from "@/domain/gamification/gamificationRewardPolicy";
import {
  buildStandardDiscountOption,
  filterSelectableDiscountOffers,
} from "@/domain/gamification/offerSwitcherPolicy";
import {
  buildGamificationGiftBasketItem,
  findPromptableGamificationGifts,
} from "@/domain/gamification/cartGamificationGiftPolicy";
import { getOrderItemBadge } from "@/domain/order/orderDisplayHelpers";
import {
  calculatePromoEligibleSubtotalForBasket,
  isAlreadyFreeBasketItem,
} from "@/utils/promoCodeHelpers";
import { hasBuyOneGetOneTriggerInBasket } from "@/utils/smartOfferHandlers";

describe("Web Synergy Mechanics (Domain Policies)", () => {
  test("buildStandardDiscountOption prefers -20% first order then -15% Club", () => {
    expect(
      buildStandardDiscountOption({
        user: { firstOrderDiscountApplied: false, subscriptionIsActive: true },
      }),
    ).toEqual(expect.objectContaining({ kind: "first_order", percent: 20 }));

    expect(
      buildStandardDiscountOption({
        user: { firstOrderDiscountApplied: true, subscriptionIsActive: true },
        subscriptionDiscountPercent: 15,
      }),
    ).toEqual(expect.objectContaining({ kind: "subscription", percent: 15 }));

    expect(
      buildStandardDiscountOption({
        user: { firstOrderDiscountApplied: true, subscriptionIsActive: false },
      }),
    ).toBeNull();
  });

  test("filterSelectableDiscountOffers excludes standalone Wheel/Raffle free_item vouchers", () => {
    const offers = [
      {
        _id: "raffle-free",
        gamificationSource: "raffle",
        offerType: "free_item",
      },
      {
        _id: "wheel-disc",
        gamificationSource: "wheel",
        offerType: "bonus_basket",
      },
      { _id: "perso-disc", offerType: "discount_order", discountValue: 25 },
    ];
    expect(filterSelectableDiscountOffers(offers).map((o) => o._id)).toEqual([
      "wheel-disc",
      "perso-disc",
    ]);
  });

  test("resolveSelectedOffer ignores standalone game free_item as default discount", () => {
    const raffleGift = {
      _id: "r1",
      gamificationSource: "raffle",
      offerType: "free_item",
    };
    const wheelDiscount = {
      _id: "w1",
      gamificationSource: "wheel",
      offerType: "bonus_basket",
    };

    expect(
      resolveSelectedOffer({ offers: [raffleGift], preferredOfferId: "r1" }),
    ).toBeNull();
    expect(
      resolveSelectedOffer({ offers: [raffleGift, wheelDiscount] })?._id,
    ).toBe("w1");
  });

  test("findPromptableGamificationGifts & buildGamificationGiftBasketItem set decoupled flags", () => {
    const raffleGift = {
      _id: "r-gift-1",
      gamificationSource: "raffle",
      offerType: "free_item",
      freeItem: {
        _id: "item-hotdog",
        name: "Hot-Dog",
        prices: [{ size: "Simple", price: 3.5 }],
      },
    };

    const promptable = findPromptableGamificationGifts({
      availableOffers: [raffleGift],
      basketItems: [{ id: "poutine-1", price: 18 }],
    });
    expect(promptable).toHaveLength(1);

    const payload = buildGamificationGiftBasketItem(promptable[0]);
    expect(payload).toEqual(
      expect.objectContaining({
        id: "item-hotdog",
        price: 0,
        isSmartOfferFreeItem: false,
        isGamificationFreeItem: true,
        gamificationOfferId: "r-gift-1",
        gamificationSource: "raffle",
      }),
    );

    const alreadyAdded = findPromptableGamificationGifts({
      availableOffers: [raffleGift],
      basketItems: [payload],
    });
    expect(alreadyAdded).toHaveLength(0);
    expect(getOrderItemBadge(payload, null)).toEqual({
      label: "Gain du tirage",
      variant: "smart_offer",
    });
  });

  test("gamification free items are excluded from promo subtotal and BOGO trigger matching", () => {
    const items = [
      { id: "poutine-1", price: 20, category: "cat-1" },
      {
        id: "poutine-1",
        price: 0,
        category: "cat-1",
        isGamificationFreeItem: true,
        gamificationOfferId: "r-gift-1",
      },
    ];
    expect(
      calculatePromoEligibleSubtotalForBasket({
        basketItems: items,
        basketOffers: [],
        promoCode: { _id: "p1" },
      }),
    ).toBe(20);
    expect(isAlreadyFreeBasketItem(items[1])).toBe(true);
    expect(
      hasBuyOneGetOneTriggerInBasket([items[1]], {
        offerType: "buy_one_get_one",
        triggerItem: { _id: "poutine-1" },
      }),
    ).toBe(false);
  });
});
