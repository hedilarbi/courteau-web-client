import {
  isDiscountOfferType,
  offerReplacesRegularDiscounts,
  promoCodeExcludesSmartOffer,
} from "@/domain/cart/discountExclusivityPolicy";
import {
  competesWithStandardDiscount,
  shouldShowOfferSwitcher,
} from "@/domain/gamification/offerSwitcherPolicy";
import { smartOfferReplacesOtherDiscounts } from "@/utils/smartOfferHandlers";

const DISCOUNTS = [
  "discount_order",
  "discount_category",
  "discount_product",
  "bonus_basket",
  "split_discount",
  "tiered_discount",
  "free_delivery",
];
const GIFTS = [
  "free_item",
  "buy_one_get_one",
  "mystery_gift",
  "loyalty_points",
];

describe("discountExclusivityPolicy", () => {
  test("une offre rabais (livraison offerte comprise) retire la remise 1re commande / Club", () => {
    for (const offerType of DISCOUNTS) {
      expect(isDiscountOfferType(offerType)).toBe(true);
      expect(offerReplacesRegularDiscounts(offerType)).toBe(true);
      expect(smartOfferReplacesOtherDiscounts({ offerType })).toBe(true);
    }
  });

  test("une offre cadeau ou le cashback différé laisse la remise 1re commande / Club", () => {
    for (const offerType of [...GIFTS, "deferred_cashback"]) {
      expect(offerReplacesRegularDiscounts(offerType)).toBe(false);
      expect(smartOfferReplacesOtherDiscounts({ offerType })).toBe(false);
    }
  });

  test("le code promo écarte toute offre, cadeau compris (un seul avantage au choix)", () => {
    for (const offerType of [...GIFTS, ...DISCOUNTS, "deferred_cashback"]) {
      expect(promoCodeExcludesSmartOffer({ offerType })).toBe(true);
    }
    expect(
      promoCodeExcludesSmartOffer({
        offerType: "free_item",
        isSmartClientOffer: true,
      }),
    ).toBe(true);
  });

  test("aucune offre : rien à écarter", () => {
    expect(promoCodeExcludesSmartOffer(null)).toBe(false);
    expect(isDiscountOfferType(undefined)).toBe(false);
  });
});

describe("sélecteur d'offres : le Club / la 1re commande ne s'opposent qu'à une offre rabais", () => {
  const standard = { sourceType: "subscription" };

  test("offre cadeau seule : pas de choix à faire, elle s'ajoute au Club", () => {
    const giftOffer = { _id: "o1", offerType: "free_item" };
    expect(competesWithStandardDiscount([giftOffer])).toBe(false);
    expect(
      shouldShowOfferSwitcher({
        offers: [giftOffer],
        standardDiscountOption: standard,
      }),
    ).toBe(false);
  });

  test("offre rabais seule : choix entre l'offre et le Club", () => {
    const discountOffer = { _id: "o2", offerType: "discount_order" };
    expect(competesWithStandardDiscount([discountOffer])).toBe(true);
    expect(
      shouldShowOfferSwitcher({
        offers: [discountOffer],
        standardDiscountOption: standard,
      }),
    ).toBe(true);
  });

  test("plusieurs offres : choix de l'offre de la commande", () => {
    const offers = [
      { _id: "o1", offerType: "free_item" },
      { _id: "o3", offerType: "mystery_gift" },
    ];
    expect(
      shouldShowOfferSwitcher({ offers, standardDiscountOption: null }),
    ).toBe(true);
  });
});
