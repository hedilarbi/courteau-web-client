import {
  DESSERT_CATEGORY_SLUG,
  extractSuggestedDesserts,
  hasDessertInBasket,
  isDessertModalDismissedForSession,
  markDessertModalDismissedForSession,
  normalizeCategorySlug,
  resetDessertModalSession,
} from "../cart/dessertUpsellPolicy";

const DESSERT_CATALOG = [
  {
    _id: "dessert-1",
    name: "Churros au caramel",
    slug: "churros-caramel",
    image: "https://example.com/churros.jpg",
    order: 2,
    prices: [{ size: "Régulier", price: 5.99 }],
    category: {
      _id: "cat-desserts",
      name: "Les desserts",
      slug: "les-desserts",
    },
  },
  {
    _id: "dessert-2",
    name: "Poutine dessert",
    slug: "poutine-dessert",
    image: "https://example.com/poutine-dessert.jpg",
    order: 1,
    prices: [
      { size: "Grand", price: 9.49 },
      { size: "Petit", price: 6.49 },
    ],
    category: {
      _id: "cat-desserts",
      name: "Les desserts",
      slug: "les-desserts",
    },
  },
];

describe("dessertUpsellPolicy (courteau-web-client /les-desserts cart checkout modal)", () => {
  beforeEach(() => {
    resetDessertModalSession();
  });

  test("normalizes /les-desserts and detects absence or presence in basket", () => {
    expect(normalizeCategorySlug("/les-desserts")).toBe(DESSERT_CATEGORY_SLUG);
    expect(
      hasDessertInBasket(
        { items: [{ id: "p1", categorySlug: "nos-poutines-classiques" }] },
        DESSERT_CATALOG,
      ),
    ).toBe(false);
    expect(
      hasDessertInBasket(
        { items: [{ id: "d1", categorySlug: "/les-desserts" }] },
        DESSERT_CATALOG,
      ),
    ).toBe(true);
    expect(
      hasDessertInBasket(
        { items: [{ id: "dessert-1", category: "cat-desserts" }] },
        DESSERT_CATALOG,
      ),
    ).toBe(true);
  });

  test("extracts sorted dessert suggestions with starting price and tracks session dismissal", () => {
    const suggestions = extractSuggestedDesserts(DESSERT_CATALOG, 4);
    expect(suggestions.map((item) => item.id)).toEqual([
      "dessert-2",
      "dessert-1",
    ]);
    expect(suggestions[0]?.price).toBe(6.49);

    expect(isDessertModalDismissedForSession()).toBe(false);
    markDessertModalDismissedForSession();
    expect(isDessertModalDismissedForSession()).toBe(true);
  });
});
