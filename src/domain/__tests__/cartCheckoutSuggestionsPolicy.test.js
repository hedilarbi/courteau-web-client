import {
  countItemInBasket,
  getMixedSuggestionItems,
  getVisibleSuggestionItems,
  hasAvailableSuggestionItems,
  normalizeCartSuggestionsPayload,
  resolveSelectedSuggestionCategoryId,
  shouldOpenCartSuggestions,
} from "../cart/cartCheckoutSuggestionsPolicy";

const RAW_SUGGESTIONS_PAYLOAD = {
  enabled: true,
  categoryIds: ["cat-drinks", "cat-desserts"],
  categories: [
    {
      id: "cat-drinks",
      name: "Boissons",
      slug: "boissons",
      image: "https://example.com/drinks.jpg",
      items: [
        {
          id: "item-coke",
          name: "Coca-Cola",
          slug: "coca-cola",
          image: "https://example.com/coke.jpg",
          description: "Bien frais",
          price: 2.99,
          categoryId: "cat-drinks",
          categoryName: "Boissons",
          categorySlug: "boissons",
        },
      ],
    },
    {
      id: "cat-empty",
      name: "Vide",
      items: [],
    },
    {
      id: "cat-desserts",
      name: "Desserts",
      slug: "les-desserts",
      items: [
        {
          id: "item-churro",
          name: "Churros",
          slug: "churros",
          startingPrice: 5.49,
        },
        null,
      ],
    },
  ],
};

describe("cartCheckoutSuggestionsPolicy", () => {
  test("normalizes API payload, preserves slug, and drops invalid or empty categories", () => {
    const normalized = normalizeCartSuggestionsPayload(RAW_SUGGESTIONS_PAYLOAD);
    expect(normalized.enabled).toBe(true);
    expect(normalized.categoryIds).toEqual(["cat-drinks", "cat-desserts"]);
    expect(normalized.categories).toHaveLength(2);
    expect(normalized.categories[0]?.items[0]).toMatchObject({
      id: "item-coke",
      slug: "coca-cola",
      price: 2.99,
    });
    expect(normalized.categories[1]?.items[0]).toMatchObject({
      id: "item-churro",
      slug: "churros",
      price: 5.49,
      categoryName: "Desserts",
    });

    const malformed = normalizeCartSuggestionsPayload(null);
    expect(malformed).toEqual({
      enabled: false,
      categoryIds: [],
      categories: [],
    });
  });

  test("resolves active category and visible items with first-category fallback", () => {
    const { categories } = normalizeCartSuggestionsPayload(
      RAW_SUGGESTIONS_PAYLOAD,
    );
    expect(
      resolveSelectedSuggestionCategoryId(categories, "cat-desserts"),
    ).toBe("cat-desserts");
    expect(resolveSelectedSuggestionCategoryId(categories, "missing")).toBe(
      "cat-drinks",
    );
    expect(resolveSelectedSuggestionCategoryId([], "cat-drinks")).toBe("");

    expect(
      getVisibleSuggestionItems(categories, "cat-desserts").map(
        (item) => item.id,
      ),
    ).toEqual(["item-churro"]);
    expect(getVisibleSuggestionItems([], "")).toEqual([]);
  });

  test("opens suggestions until suggestionsCompleted is true, ignoring basket contents", () => {
    const config = normalizeCartSuggestionsPayload(RAW_SUGGESTIONS_PAYLOAD);
    expect(hasAvailableSuggestionItems(config.categories)).toBe(true);

    expect(
      shouldOpenCartSuggestions({
        skipSuggestionsCheck: false,
        suggestionsCompleted: false,
        suggestionsConfig: config,
      }),
    ).toBe(true);

    expect(
      shouldOpenCartSuggestions({
        skipSuggestionsCheck: true,
        suggestionsCompleted: false,
        suggestionsConfig: config,
      }),
    ).toBe(false);

    expect(
      shouldOpenCartSuggestions({
        skipSuggestionsCheck: false,
        suggestionsCompleted: true,
        suggestionsConfig: config,
      }),
    ).toBe(false);

    expect(
      shouldOpenCartSuggestions({
        skipSuggestionsCheck: false,
        suggestionsCompleted: false,
        suggestionsConfig: { ...config, enabled: false },
      }),
    ).toBe(false);

    expect(
      shouldOpenCartSuggestions({
        skipSuggestionsCheck: false,
        suggestionsCompleted: false,
        suggestionsConfig: { enabled: true, categoryIds: [], categories: [] },
      }),
    ).toBe(false);
  });

  test("mixes items across categories in round-robin order without duplicates", () => {
    const mixed = getMixedSuggestionItems([
      {
        id: "cat-drinks",
        name: "Boissons",
        slug: "boissons",
        image: "",
        items: [
          { id: "d1", name: "Coca" },
          { id: "d2", name: "Pepsi" },
        ],
      },
      {
        id: "cat-desserts",
        name: "Desserts",
        slug: "desserts",
        image: "",
        items: [
          { id: "s1", name: "Churros" },
          { id: "d1", name: "Coca dup" },
        ],
      },
    ]);

    expect(mixed.map((item) => item.id)).toEqual(["d1", "s1", "d2"]);
    expect(getMixedSuggestionItems([])).toEqual([]);
  });

  test("counts matching basket items by id or _id and returns 0 when absent", () => {
    const basketItems = [
      { id: "item-coke" },
      { _id: "item-coke", qty: 2 },
      { id: "item-churro" },
    ];
    expect(countItemInBasket(basketItems, "item-coke")).toBe(3);
    expect(countItemInBasket(basketItems, "item-churro")).toBe(1);
    expect(countItemInBasket(basketItems, "not-in-cart")).toBe(0);
  });

  test("unwraps nested { success: true, data } backend envelope cleanly", () => {
    const normalized = normalizeCartSuggestionsPayload({
      success: true,
      data: {
        enabled: true,
        categoryIds: ["cat-1"],
        categories: [
          {
            id: "cat-1",
            name: "Desserts",
            items: [{ id: "item-1", name: "Churros", price: 5.5 }],
          },
        ],
      },
    });
    expect(normalized.enabled).toBe(true);
    expect(normalized.categoryIds).toEqual(["cat-1"]);
    expect(normalized.categories).toHaveLength(1);
    expect(normalized.categories[0].items[0].name).toBe("Churros");
  });
});
