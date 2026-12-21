import {
  isSameItemSize,
  resolveBundleCreditAfterEdit,
} from "../bundles/bundleCreditEditPolicy";
import {
  attachUnlockProgress,
  buildUnlockProgress,
} from "../cart/benefitUnlockProgressPolicy";
import {
  buildBenefitChoices,
  findNewlyAvailableChoices,
  resolveCurrentBenefitChoice,
} from "../cart/orderBenefitChoicePolicy";
import {
  computeCheckoutPricing,
  getOrderedBasketItems,
  sumSmartOfferGifts,
} from "@/utils/checkoutPricing";
import { calculatePromoDiscountAmountForPromo } from "@/utils/promoCodeHelpers";

describe("web bundle credit & benefit unlock regressions", () => {
  test("bundle credit survives customization edit when size object matches", () => {
    const line = {
      uid: "b1",
      isBundleItem: true,
      userBundleId: "ub-1",
      size: { size: "Grande", price: 21.15 },
      price: 0,
    };
    expect(isSameItemSize(line.size, { size: "grande", price: 21.15 })).toBe(
      true,
    );
    expect(
      resolveBundleCreditAfterEdit({
        basketItem: line,
        nextSize: { size: "Grande", price: 21.15 },
        extrasTotal: 2.5,
        fullPrice: 23.65,
      }),
    ).toEqual({ keepsBundleCredit: true, price: 2.5 });
    expect(
      resolveBundleCreditAfterEdit({
        basketItem: line,
        nextSize: { size: "Moyenne", price: 16.95 },
        extrasTotal: 2.5,
        fullPrice: 19.45,
      }),
    ).toEqual({ keepsBundleCredit: false, price: 19.45 });
  });

  test("web unlock progress locks threshold-gated offers and uses post-discount base for cashback & mystery", () => {
    const cashback = {
      _id: "cb",
      offerType: "deferred_cashback",
      deferredThreshold: 25,
    };
    const mystery = {
      _id: "my",
      offerType: "mystery_gift",
      mysteryThreshold: 25,
    };
    const globalNext = { _id: "gl", name: "Frites dès 30 $" };

    const choices = attachUnlockProgress(
      buildBenefitChoices({
        availableOffers: [cashback, mystery],
        firstOrderEligible: false,
      }),
      {
        subTotal: 26,
        clubDiscountPercent: 15,
        firstOrderEligible: false,
        globalProgress: { offer: globalNext, threshold: 30, current: 22.1 },
      },
    );
    const byKey = Object.fromEntries(choices.map((c) => [c.key, c]));

    expect(byKey["offer:cb"].unlocked).toBe(false);
    expect(byKey["offer:cb"].progress.current).toBe(22.1);
    expect(byKey["offer:my"].unlocked).toBe(false);
    expect(byKey["offer:my"].progress.current).toBe(22.1);
    expect(byKey["global:gl"].unlocked).toBe(false);
    expect(buildUnlockProgress(25, 25).unlocked).toBe(true);
    expect(
      resolveCurrentBenefitChoice({
        choices,
        explicitKey: "offer:cb",
        basketItems: [],
        smartOffer: cashback,
      }).key,
    ).toBe("none");
    expect(
      findNewlyAvailableChoices({
        previousKeys: ["none"],
        choices,
        currentKey: "none",
      }),
    ).toEqual([]);
  });

  test("promo exclusion removes ALL chosen free items while keeping birthday, club, and bundle items", () => {
    const items = [
      { uid: "paid", id: "p1", price: 20 },
      { uid: "smart", id: "s1", price: 1.5, isSmartOfferFreeItem: true },
      { uid: "wheel", id: "w1", price: 2, isGamificationFreeItem: true },
      { uid: "glob", id: "g1", price: 0, isGlobalOfferFreeItem: true },
      { uid: "bday", id: "bd1", price: 1, isBirthdayFreeItem: true },
      { uid: "sub", id: "sb1", price: 0.5, isSubscriptionFreeItem: true },
      { uid: "bnd", id: "bn1", price: 2.5, isBundleItem: true },
    ];

    expect(sumSmartOfferGifts(items)).toBe(3.5);
    expect(
      getOrderedBasketItems({
        basketItems: items,
        excludeSmartOfferGifts: true,
      }).map((line) => line.uid),
    ).toEqual(["paid", "bday", "sub", "bnd"]);
  });

  test("free_item promo code calculates exact item discount with basketItems", () => {
    const promo = {
      _id: "pr1",
      type: "free_item",
      freeItem: { _id: "frites", name: "Frites" },
    };
    const items = [
      { id: "poutine", price: 15, basePrice: 15 },
      { id: "frites", price: 4.85, basePrice: 4.85 },
    ];

    expect(calculatePromoDiscountAmountForPromo(promo, 19.85, items)).toBe(
      4.85,
    );
  });

  test("mystery_gift respects Club -15% threshold inside computeCheckoutPricing", () => {
    const mystery = {
      _id: "m1",
      offerType: "mystery_gift",
      mysteryThreshold: 25,
      bonusThreshold: 25,
    };
    const user = {
      _id: "u1",
      firstOrderDiscountApplied: false,
      subscriptionIsActive: true,
    };
    const result = computeCheckoutPricing({
      user,
      basketItems: [{ id: "p1", price: 26, basePrice: 26 }],
      subTotal: 26,
      smartOffer: mystery,
      smartOfferActivated: true,
    });

    expect(result.smartOfferAppliedToOrder).toBe(false);
    expect(result.discountedSubtotal).toBe(20.8);
  });
});
