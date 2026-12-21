import { calculateDiscountedSubtotal } from "@/utils/checkoutPricing";

describe("prix : la remise 1re commande disparaît avec un article gratuit au choix", () => {
  const paid = { id: "pizza", price: 20, basePrice: 20 };

  test("gain de roue ou offre globale au panier : pas de −20 %", () => {
    const wheelLine = {
      id: "frites",
      price: 0,
      basePrice: 5,
      isGamificationFreeItem: true,
    };
    const globalLine = {
      id: "frites",
      price: 0,
      basePrice: 5,
      isGlobalOfferFreeItem: true,
    };
    for (const giftLine of [wheelLine, globalLine]) {
      expect(
        calculateDiscountedSubtotal({
          subTotal: 20,
          firstOrderDiscountAllowed: true,
          basketItems: [paid, giftLine],
        }),
      ).toBe(20);
    }
    expect(
      calculateDiscountedSubtotal({
        subTotal: 20,
        firstOrderDiscountAllowed: true,
        basketItems: [paid],
      }),
    ).toBe(16);
  });

  test("abonné avec un gain de roue : le −15 % Club reste", () => {
    const wheelLine = {
      id: "frites",
      price: 0,
      basePrice: 5,
      isGamificationFreeItem: true,
    };
    expect(
      calculateDiscountedSubtotal({
        subTotal: 20,
        firstOrderDiscountAllowed: true,
        subscriptionActive: true,
        basketItems: [paid, wheelLine],
      }),
    ).toBe(17);
  });

  test("article Club ou cadeau d'anniversaire : le −20 % reste", () => {
    const clubLine = {
      id: "mozza",
      price: 0,
      basePrice: 6,
      isSubscriptionFreeItem: true,
    };
    expect(
      calculateDiscountedSubtotal({
        subTotal: 20,
        firstOrderDiscountAllowed: true,
        basketItems: [paid, clubLine],
      }),
    ).toBe(16);
  });
});
