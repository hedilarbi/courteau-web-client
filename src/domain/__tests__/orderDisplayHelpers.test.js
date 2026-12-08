import {
  formatOrderDate,
  formatOrderPrice,
  getOrderStatusLabel,
  getOrderStatusTextClass,
  getPaymentMethodLabel,
} from "@/domain/order/orderDisplayHelpers";

describe("orderDisplayHelpers", () => {
  test("maps all backend payment methods cleanly", () => {
    expect(getPaymentMethodLabel("card")).toBe("Paiement en ligne");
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
});
