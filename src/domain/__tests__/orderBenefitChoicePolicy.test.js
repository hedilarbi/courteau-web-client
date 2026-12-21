import {
  BENEFIT_CHOICE_KINDS,
  BENEFIT_TYPES,
  buildBenefitChoices,
  choiceRemovesFirstOrderDiscount,
  findNewlyAvailableChoices,
  hasChosenFreeItemLine,
  isGamificationGiftChoice,
  isGiftOfferType,
  planBenefitSwitch,
  resolveCurrentBenefitChoice,
} from "../cart/orderBenefitChoicePolicy";

const persoDiscount = {
  _id: "perso",
  offerType: "discount_order",
  discountValue: 15,
};
const wheelGift = {
  _id: "wheel",
  offerType: "free_item",
  gamificationSource: "wheel",
  freeItems: [{ item: { _id: "frites", name: "Frites" }, size: "petite" }],
};
const raffleDiscount = {
  _id: "raffle",
  offerType: "bonus_basket",
  discountValue: 5,
  gamificationSource: "raffle",
};
const globalOffer = { _id: "global", name: "Frites dès 25 $" };

const choicesFor = (overrides = {}) =>
  buildBenefitChoices({
    availableOffers: [persoDiscount, wheelGift, raffleDiscount],
    eligibleGlobalOffer: globalOffer,
    firstOrderEligible: false,
    ...overrides,
  });

describe("orderBenefitChoicePolicy : un seul avantage au choix (ADR 0016)", () => {
  test("liste offre perso, roue, tirage, offre globale et l'option sans avantage", () => {
    const choices = choicesFor();
    expect(
      choices.map((choice) => [choice.key, choice.kind, choice.benefitType]),
    ).toEqual([
      [
        "offer:perso",
        BENEFIT_CHOICE_KINDS.PERSONALIZED,
        BENEFIT_TYPES.DISCOUNT,
      ],
      ["offer:wheel", BENEFIT_CHOICE_KINDS.WHEEL, BENEFIT_TYPES.GIFT],
      ["offer:raffle", BENEFIT_CHOICE_KINDS.RAFFLE, BENEFIT_TYPES.DISCOUNT],
      ["global:global", BENEFIT_CHOICE_KINDS.GLOBAL, BENEFIT_TYPES.GIFT],
      ["none", BENEFIT_CHOICE_KINDS.NONE, null],
    ]);
  });

  test("un client 1re commande voit le −20 % comme choix par défaut", () => {
    const choices = choicesFor({
      firstOrderEligible: true,
      eligibleGlobalOffer: null,
    });
    expect(choices[choices.length - 1].kind).toBe(
      BENEFIT_CHOICE_KINDS.FIRST_ORDER,
    );
    expect(resolveCurrentBenefitChoice({ choices, basketItems: [] }).key).toBe(
      "first_order",
    );
  });

  test("le choix en cours suit la ligne offerte au panier, puis le choix du client, puis l'offre active", () => {
    const choices = choicesFor();
    const wheelLine = {
      uid: "l1",
      isGamificationFreeItem: true,
      gamificationOfferId: "wheel",
    };
    expect(
      resolveCurrentBenefitChoice({
        choices,
        basketItems: [wheelLine],
        explicitKey: "none",
      }).key,
    ).toBe("offer:wheel");
    expect(
      resolveCurrentBenefitChoice({
        choices,
        basketItems: [],
        explicitKey: "global:global",
      }).key,
    ).toBe("global:global");
    expect(
      resolveCurrentBenefitChoice({
        choices,
        basketItems: [],
        smartOffer: persoDiscount,
      }).key,
    ).toBe("offer:perso");
    expect(
      resolveCurrentBenefitChoice({
        choices,
        smartOffer: persoDiscount,
        smartOfferManuallyDisabled: true,
      }).key,
    ).toBe("none");
  });

  test("passer au gain de roue retire les autres articles offerts et ajoute le cadeau", () => {
    const choices = choicesFor();
    const basketItems = [
      { uid: "paid" },
      {
        uid: "global-line",
        isGlobalOfferFreeItem: true,
        globalOfferId: "global",
      },
      {
        uid: "perso-gift",
        isSmartOfferFreeItem: true,
        smartOfferGiftOfferId: "perso",
      },
      { uid: "club", isSubscriptionFreeItem: true },
      { uid: "birthday", isBirthdayFreeItem: true },
      { uid: "bundle", isBundleItem: true },
    ];
    const wheelChoice = choices.find((choice) => choice.key === "offer:wheel");
    expect(isGamificationGiftChoice(wheelChoice)).toBe(true);
    expect(planBenefitSwitch({ choice: wheelChoice, basketItems })).toEqual({
      lineUidsToRemove: ["global-line", "perso-gift"],
      activateOffer: null,
      addGamificationGift: true,
    });
  });

  test("passer à une offre rabais l'active et retire les cadeaux de roue / offre globale", () => {
    const choices = choicesFor();
    const basketItems = [
      {
        uid: "wheel-line",
        isGamificationFreeItem: true,
        gamificationOfferId: "wheel",
      },
      { uid: "global-line", isGlobalOfferFreeItem: true },
    ];
    const plan = planBenefitSwitch({
      choice: choices.find((c) => c.key === "offer:raffle"),
      basketItems,
    });
    expect(plan.lineUidsToRemove).toEqual(["wheel-line", "global-line"]);
    expect(plan.activateOffer).toBe(raffleDiscount);
    expect(plan.addGamificationGift).toBe(false);
  });

  test("garder le même gain de roue ne le rajoute pas", () => {
    const choices = choicesFor();
    const basketItems = [
      {
        uid: "wheel-line",
        isGamificationFreeItem: true,
        gamificationOfferId: "wheel",
      },
    ];
    const plan = planBenefitSwitch({
      choice: choices.find((c) => c.key === "offer:wheel"),
      basketItems,
    });
    expect(plan).toEqual({
      lineUidsToRemove: [],
      activateOffer: null,
      addGamificationGift: false,
    });
  });

  test("un article gratuit ou un rabais au choix fait perdre la remise 1re commande, pas un bonus", () => {
    const choices = buildBenefitChoices({
      availableOffers: [
        wheelGift,
        persoDiscount,
        { _id: "pts", offerType: "loyalty_points" },
      ],
      firstOrderEligible: true,
    });
    const byKey = (key) => choices.find((choice) => choice.key === key);
    expect(choiceRemovesFirstOrderDiscount(byKey("offer:wheel"), true)).toBe(
      true,
    );
    expect(choiceRemovesFirstOrderDiscount(byKey("offer:perso"), true)).toBe(
      true,
    );
    expect(choiceRemovesFirstOrderDiscount(byKey("offer:pts"), true)).toBe(
      false,
    );
    expect(choiceRemovesFirstOrderDiscount(byKey("first_order"), true)).toBe(
      false,
    );
    expect(choiceRemovesFirstOrderDiscount(byKey("offer:wheel"), false)).toBe(
      false,
    );
  });

  test("un avantage devenu admissible est signalé une fois, hors choix en cours", () => {
    const before = choicesFor({ eligibleGlobalOffer: null });
    const after = choicesFor();
    const fresh = findNewlyAvailableChoices({
      previousKeys: before.map((choice) => choice.key),
      choices: after,
      currentKey: "offer:perso",
    });
    expect(fresh.map((choice) => choice.key)).toEqual(["global:global"]);
    expect(
      findNewlyAvailableChoices({
        previousKeys: after.map((c) => c.key),
        choices: after,
        currentKey: "none",
      }),
    ).toEqual([]);
  });

  test("seules les lignes offertes au choix comptent (pas Club, anniversaire ni bundle)", () => {
    expect(
      hasChosenFreeItemLine([
        { isSubscriptionFreeItem: true },
        { isBirthdayFreeItem: true },
        { isBundleItem: true },
      ]),
    ).toBe(false);
    expect(hasChosenFreeItemLine([{ isGlobalOfferFreeItem: true }])).toBe(true);
    expect(isGiftOfferType("mystery_gift")).toBe(true);
    expect(isGiftOfferType("loyalty_points")).toBe(false);
  });
});
