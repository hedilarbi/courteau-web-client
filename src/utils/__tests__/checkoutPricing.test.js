import { DEFAULT_CHECKOUT_TIP_PERCENT } from "@/components/TipsBlock";
import {
  calculateTipAmount,
  getOrderedBasketItems,
  sumSmartOfferGifts,
} from "@/utils/checkoutPricing";

const pizza = { uid: "1", id: "pizza", price: 20.5 };
const giftWithExtra = { uid: "2", id: "frites", price: 2.5, isSmartOfferFreeItem: true };

// Un code promo qui écarte l'offre (offre rabais) retire son cadeau de la commande.
test("offre écartée par le code promo : son cadeau sort de la commande", () => {
  expect(getOrderedBasketItems({ basketItems: [pizza, giftWithExtra], excludeSmartOfferGifts: true })).toEqual([pizza]);
  expect(sumSmartOfferGifts([pizza, giftWithExtra])).toBe(2.5);
});

// Un seul rabais, les cadeaux se cumulent : sans code ou avec une offre cadeau, le cadeau reste.
test("offre cadeau (avec ou sans code promo) : le cadeau reste dans la commande", () => {
  expect(getOrderedBasketItems({ basketItems: [pizza, giftWithExtra], excludeSmartOfferGifts: false })).toEqual([
    pizza,
    giftWithExtra,
  ]);
});

test("pourboire : un montant libre négatif ou invalide vaut 0", () => {
  expect(calculateTipAmount({ selectedTip: "other", customTip: -4, discountedSubtotal: 30 })).toBe(0);
  expect(calculateTipAmount({ selectedTip: "other", customTip: "abc", discountedSubtotal: 30 })).toBe(0);
  expect(calculateTipAmount({ selectedTip: null, customTip: 5, discountedSubtotal: 30 })).toBe(0);
});

test("pourboire par défaut : 13 % du sous-total remisé", () => {
  expect(DEFAULT_CHECKOUT_TIP_PERCENT).toBe(13);
  expect(
    calculateTipAmount({
      selectedTip: DEFAULT_CHECKOUT_TIP_PERCENT,
      customTip: 0,
      discountedSubtotal: 20,
    })
  ).toBe(2.6);
});
