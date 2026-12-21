import {
  ALWAYS_INCLUDED_PERK_KINDS,
  listUnusedAlwaysIncludedPerks,
} from "../cart/alwaysIncludedPerksPolicy";

const config = {
  freeItem: { menuItemId: "mozza", menuItemName: "Carrés mozza" },
  birthdayFreeItem: { menuItemId: "poutine", menuItemName: "Poutine" },
};

describe("alwaysIncludedPerksPolicy : rappels Club / anniversaire dans le panier", () => {
  test("abonné actif avec son article du mois et un anniversaire à réclamer : deux rappels", () => {
    const perks = listUnusedAlwaysIncludedPerks({
      user: {
        subscriptionFreeItemUsedCount: 0,
        birthdayBenefits: { canClaimFreeItem: true },
      },
      subscriptionConfig: config,
      basketItems: [],
      clubActive: true,
    });
    expect(perks).toEqual([
      {
        kind: ALWAYS_INCLUDED_PERK_KINDS.CLUB_ITEM,
        menuItemId: "mozza",
        name: "Carrés mozza",
      },
      {
        kind: ALWAYS_INCLUDED_PERK_KINDS.BIRTHDAY_ITEM,
        menuItemId: "poutine",
        name: "Poutine",
      },
    ]);
  });

  test("article déjà au panier, déjà utilisé ou Club inactif : pas de rappel", () => {
    const user = {
      subscriptionFreeItemUsedCount: 0,
      birthdayBenefits: { canClaimFreeItem: true },
    };
    expect(
      listUnusedAlwaysIncludedPerks({
        user,
        subscriptionConfig: config,
        basketItems: [
          { isSubscriptionFreeItem: true },
          { isBirthdayFreeItem: true },
        ],
        clubActive: true,
      }),
    ).toEqual([]);
    expect(
      listUnusedAlwaysIncludedPerks({
        user: { subscriptionFreeItemUsedCount: 1 },
        subscriptionConfig: config,
        basketItems: [],
        clubActive: true,
      }),
    ).toEqual([]);
    expect(
      listUnusedAlwaysIncludedPerks({
        user: {},
        subscriptionConfig: config,
        basketItems: [],
        clubActive: false,
      }),
    ).toEqual([]);
  });

  test("configuration absente : aucun rappel", () => {
    expect(
      listUnusedAlwaysIncludedPerks({
        user: {},
        subscriptionConfig: null,
        clubActive: true,
      }),
    ).toEqual([]);
  });
});
