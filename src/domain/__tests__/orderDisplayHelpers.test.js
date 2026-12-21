import {
  computeOrderDisplayTaxes,
  formatOrderDate,
  formatOrderPrice,
  getOrderItemBadge,
  getOrderOfferLabel,
  getOrderStatusLabel,
  getOrderStatusTextClass,
  getPaymentMethodLabel,
} from "@/domain/order/orderDisplayHelpers";
import {
  formatBonusBasketBannerCopy,
  getOfferSourceHeading,
} from "@/utils/smartOfferDisplay";

describe("orderDisplayHelpers", () => {
  test("maps all backend payment methods cleanly", () => {
    expect(getPaymentMethodLabel("card")).toBe("Paiement en ligne");
    expect(getPaymentMethodLabel("bundle_credit")).toBe("Crédit Bundle");
    expect(getPaymentMethodLabel("free_items")).toBe("Articles offerts");
    expect(getPaymentMethodLabel("cash_at_counter")).toBe(
      "Paiement au comptoir",
    );
    expect(getPaymentMethodLabel("cash")).toBe("Paiement en espèces");
    expect(getPaymentMethodLabel("subscription_free_item")).toBe(
      "Article gratuit",
    );
    expect(getPaymentMethodLabel("referral_credit")).toBe(
      "Crédit de parrainage",
    );
    expect(getPaymentMethodLabel("promo_code")).toBe("Code promo");
    expect(getPaymentMethodLabel("birthday_free_item")).toBe(
      "Cadeau d'anniversaire",
    );
    expect(getPaymentMethodLabel("reward")).toBe("Récompense fidélité");
    expect(getPaymentMethodLabel("free_item")).toBe("Article gratuit");
    expect(getPaymentMethodLabel("")).toBe("Non disponible");
  });

  test("normalizes status labels and returns accessible high-contrast classes", () => {
    expect(getOrderStatusLabel("Livreé")).toBe("Livrée");
    expect(getOrderStatusLabel("En cours")).toBe("En cours");
    expect(getOrderStatusTextClass("Livreé")).toBe("text-green-700");
    expect(getOrderStatusTextClass("En cours")).toBe("text-amber-700");
    expect(getOrderStatusTextClass("Annulé")).toBe("text-red-700");
  });

  test("formats order date and price safely", () => {
    expect(formatOrderDate("2026-11-20T12:00:00.000Z")).toBe("2026-11-20");
    expect(formatOrderDate(null)).toBe("-");
    expect(formatOrderPrice(18.5)).toBe("18.50");
    expect(formatOrderPrice(undefined)).toBe("0.00");
  });

  test("computes TPS/TVQ on net discounted subtotal plus delivery fee when applicable", () => {
    expect(
      computeOrderDisplayTaxes({
        type: "pick up",
        sub_total: 20.44,
        sub_total_after_discount: 15.44,
        delivery_fee: 4.99,
      }),
    ).toEqual({
      tps: 0.77,
      tvq: 1.54,
      subTotalAfterDiscount: 15.44,
    });

    expect(
      computeOrderDisplayTaxes({
        type: "delivery",
        sub_total: 20.44,
        sub_total_after_discount: 15.44,
        delivery_fee: 4.99,
      }),
    ).toEqual({
      tps: 1.02,
      tvq: 2.04,
      subTotalAfterDiscount: 15.44,
    });

    expect(
      computeOrderDisplayTaxes({
        type: "pick up",
        sub_total: 0,
        sub_total_after_discount: 0,
      }),
    ).toEqual({
      tps: 0,
      tvq: 0,
      subTotalAfterDiscount: 0,
    });

    expect(
      computeOrderDisplayTaxes({
        type: "pick up",
        sub_total: 20,
      }),
    ).toEqual({
      tps: 1,
      tvq: 2,
      subTotalAfterDiscount: 20,
    });
  });

  test("resolves offer source labels and item benefit badges accurately", () => {
    const wheelOffer = { gamificationSource: "wheel" };
    const raffleOffer = { gamificationSource: "raffle" };
    const persoOffer = { offerType: "discount_order" };

    expect(getOrderOfferLabel(wheelOffer)).toBe("Gain de roue");
    expect(getOrderOfferLabel(raffleOffer)).toBe("Gain tirage");
    expect(getOrderOfferLabel(persoOffer)).toBe("Offre personnalisée");
    expect(getOfferSourceHeading(wheelOffer)).toBe("Gain de roue");
    expect(getOfferSourceHeading(raffleOffer)).toBe("Gain tirage");
    expect(getOfferSourceHeading(persoOffer)).toBe("Offre personnalisée");

    expect(getOrderItemBadge({ isBundleItem: true }, wheelOffer)).toEqual({
      label: "Crédit Bundle",
      variant: "bundle",
    });
    expect(
      getOrderItemBadge({ isGlobalOfferFreeItem: true }, wheelOffer),
    ).toEqual({
      label: "Offre globale",
      variant: "global_offer",
    });
    expect(
      getOrderItemBadge({ isSmartOfferFreeItem: true }, wheelOffer),
    ).toEqual({
      label: "Cadeau roue",
      variant: "smart_offer",
    });
    expect(
      getOrderItemBadge({ isSmartOfferFreeItem: true }, raffleOffer),
    ).toEqual({
      label: "Cadeau tirage",
      variant: "smart_offer",
    });
    expect(
      getOrderItemBadge({ isSmartOfferFreeItem: true }, persoOffer),
    ).toEqual({
      label: "Offre personnalisée",
      variant: "smart_offer",
    });
    expect(getOrderItemBadge({}, persoOffer)).toBeNull();
  });

  test("formats bonus_basket banner copy without false reached on 0$ bundle carts", () => {
    const noThresholdWheel = { discountValue: 5, bonusThreshold: 0 };
    const thresholdWheel = { discountValue: 5, bonusThreshold: 25 };

    expect(
      formatBonusBasketBannerCopy({
        smartOffer: noThresholdWheel,
        basketSubtotal: 0,
      }),
    ).toEqual({
      reached: false,
      text: "Ajoutez un article payant au panier pour appliquer votre rabais de 5$",
      showProgress: false,
    });

    expect(
      formatBonusBasketBannerCopy({
        smartOffer: noThresholdWheel,
        basketSubtotal: 20.44,
      }),
    ).toEqual({
      reached: true,
      text: "5$ de rabais actif · Crédit rabais appliqué sur votre commande",
      showProgress: false,
    });

    expect(
      formatBonusBasketBannerCopy({
        smartOffer: thresholdWheel,
        basketSubtotal: 30,
      }),
    ).toEqual({
      reached: true,
      text: "Seuil atteint — 5$ de rabais actif",
      showProgress: false,
    });

    expect(
      formatBonusBasketBannerCopy({
        smartOffer: thresholdWheel,
        basketSubtotal: 18,
      }),
    ).toEqual({
      reached: false,
      text: "Encore 7.00$ pour obtenir 5$ de rabais",
      showProgress: true,
    });
  });
});
