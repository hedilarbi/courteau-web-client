import { shouldShowOfferSwitcher } from "@/domain/gamification/offerSwitcherPolicy";
import { findPromptableGamificationGifts } from "@/domain/gamification/cartGamificationGiftPolicy";
import { evaluateGlobalOffersClientSide } from "@/domain/globalOffers/globalOfferClientPolicy";
import {
  calculatePromoDiscountAmountForPromo,
  calculatePromoEligibleSubtotalForBasket,
  validatePromoCodeAgainstBasket,
} from "@/utils/promoCodeHelpers";
import {
  getSmartOfferConditionStatus,
  hasBuyOneGetOneTriggerInBasket,
  isSmartOfferAppliedToOrder,
} from "@/utils/smartOfferHandlers";

const CAT_POUTINE = { _id: "cat-poutines", name: "Poutines" };
const CAT_BOISSON = { _id: "cat-boissons", name: "Boissons" };
const PIZZA_OBJ = {
  id: "pizza-1",
  price: 18,
  basePrice: 18,
  category: { _id: "cat-pizzas", name: "Pizzas" },
  size: { _id: "s1", size: "Grande", price: 18 },
};
const POUTINE_OBJ = {
  id: "poutine-1",
  price: 12,
  basePrice: 12,
  category: CAT_POUTINE,
  size: { _id: "s2", size: "Petite", price: 12 },
};
const BOISSON_LOCKED = {
  id: "boisson-1",
  price: 3,
  basePrice: 3,
  category: CAT_BOISSON,
  promoLocked: true,
};
const FRITES_CATALOG = {
  _id: "frites-1",
  name: "Frites",
  prices: [{ size: "petite", price: 4.85 }],
};

describe("Web Exhaustive Synergy 1-by-1 (12 Smart Offers + Wheel/Raffle + 3 PromoCodes)", () => {
  test("Parité Web sur les 12 offerTypes dont discount_category objet, freeItems[].size objet et deferred_cashback", () => {
    expect(
      getSmartOfferConditionStatus({
        smartOffer: {
          offerType: "discount_category",
          discountValue: 25,
          targetCategory: CAT_POUTINE,
        },
        basketItems: [PIZZA_OBJ, POUTINE_OBJ],
        subTotal: 30,
      }).discountAmount,
    ).toBe(3);

    expect(
      getSmartOfferConditionStatus({
        smartOffer: {
          offerType: "discount_order",
          discountValue: 20,
          excludedCategories: [CAT_BOISSON],
        },
        basketItems: [PIZZA_OBJ, BOISSON_LOCKED],
        subTotal: 21,
      }).discountAmount,
    ).toBe(3.6);

    expect(
      getSmartOfferConditionStatus({
        smartOffer: {
          offerType: "bonus_basket",
          discountValue: 8,
          bonusThreshold: 20,
          excludedCategories: [CAT_POUTINE],
        },
        basketItems: [PIZZA_OBJ, POUTINE_OBJ],
        subTotal: 30,
      }).discountAmount,
    ).toBe(8);

    expect(
      getSmartOfferConditionStatus({
        smartOffer: {
          offerType: "discount_product",
          discountValue: 50,
          targetMenuItem: "pizza-1",
        },
        basketItems: [PIZZA_OBJ],
        subTotal: 18,
      }).discountAmount,
    ).toBe(9);

    expect(
      getSmartOfferConditionStatus({
        smartOffer: {
          offerType: "split_discount",
          discountSteps: [15, 25],
          currentStep: 1,
        },
        basketItems: [PIZZA_OBJ],
        subTotal: 18,
      }).discountAmount,
    ).toBe(4.5);

    expect(
      getSmartOfferConditionStatus({
        smartOffer: {
          offerType: "tiered_discount",
          tieredDiscounts: [
            { threshold: 25, discountValue: 15 },
            { threshold: 35, discountValue: 20 },
          ],
        },
        basketItems: [PIZZA_OBJ, PIZZA_OBJ],
        subTotal: 36,
      }).discountAmount,
    ).toBe(7.2);

    const freeGiftLine = {
      id: "frites-1",
      price: 0,
      isSmartOfferFreeItem: true,
      size: { _id: "fs1", size: "Petite", price: 4.85 },
    };
    expect(
      isSmartOfferAppliedToOrder({
        smartOffer: {
          offerType: "free_item",
          bonusThreshold: 15,
          freeItems: [{ item: FRITES_CATALOG, size: "petite" }],
        },
        basketItems: [PIZZA_OBJ, freeGiftLine],
        subTotal: 18,
      }),
    ).toBe(true);

    const bogo = {
      offerType: "buy_one_get_one",
      triggerItem: "pizza-1",
      triggerItemSize: "Grande",
      freeItems: [{ item: FRITES_CATALOG, size: "petite" }],
    };
    expect(
      hasBuyOneGetOneTriggerInBasket(
        [{ ...PIZZA_OBJ, isGamificationFreeItem: true }],
        bogo,
      ),
    ).toBe(false);
    expect(hasBuyOneGetOneTriggerInBasket([PIZZA_OBJ], bogo)).toBe(true);

    expect(
      shouldShowOfferSwitcher({
        offers: [{ _id: "cb-1", offerType: "deferred_cashback" }],
        standardDiscountOption: { kind: "subscription", percent: 15 },
      }),
    ).toBe(false);
  });

  test("Web Roue + Tirage free_item et les 3 types de PromoCode (percent, amount, free_item)", () => {
    const offers = [
      {
        _id: "w1",
        gamificationSource: "wheel",
        offerType: "free_item",
        freeItems: [{ item: FRITES_CATALOG, size: "petite" }],
      },
      {
        _id: "r1",
        gamificationSource: "raffle",
        offerType: "free_item",
        freeItems: [{ item: FRITES_CATALOG, size: "petite" }],
      },
    ];
    expect(
      findPromptableGamificationGifts({
        availableOffers: offers,
        basketItems: [PIZZA_OBJ],
      }).length,
    ).toBe(2);

    const gameGiftLine = {
      id: "frites-1",
      price: 0,
      basePrice: 4.85,
      isGamificationFreeItem: true,
      gamificationOfferId: "r1",
    };
    const promoFree = {
      type: "free_item",
      freeItem: { _id: "frites-1", name: "Frites" },
    };
    expect(
      validatePromoCodeAgainstBasket(promoFree, [PIZZA_OBJ, gameGiftLine])
        .isValid,
    ).toBe(false);

    const paidFrites = { id: "frites-1", price: 4.85, basePrice: 4.85 };
    expect(
      validatePromoCodeAgainstBasket(promoFree, [
        PIZZA_OBJ,
        gameGiftLine,
        paidFrites,
      ]).isValid,
    ).toBe(true);
    expect(
      calculatePromoDiscountAmountForPromo(promoFree, 22.85, [
        PIZZA_OBJ,
        gameGiftLine,
        paidFrites,
      ]),
    ).toBe(4.85);

    const promoPct = {
      type: "percent",
      percent: 30,
      excludedCategories: [CAT_BOISSON],
    };
    expect(
      calculatePromoEligibleSubtotalForBasket({
        basketItems: [PIZZA_OBJ, BOISSON_LOCKED, gameGiftLine],
        subTotal: 21,
        promoCode: promoPct,
      }),
    ).toBe(18);

    const globalRes = evaluateGlobalOffersClientSide({
      offers: [
        {
          _id: "g25",
          name: "Cadeau 25$",
          minOrderSubtotal: 25,
          isActive: true,
        },
      ],
      subtotalBeforeDiscountsHT: 30,
      subtotalAfterDiscountsHT: 21,
    });
    expect(globalRes.appliedOffer).toBeNull();
    expect(globalRes.calculationBreakdown.lostDueToDiscount).toBe(true);
  });
});
