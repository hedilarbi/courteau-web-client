import {
  isFavoriteItem,
  normalizeFavoriteId,
  resolveNextFavorites,
} from "@/domain/favorites/favoriteHelpers";

describe("favoriteHelpers", () => {
  test("normalizeFavoriteId extracts IDs from strings and populated objects safely", () => {
    expect(normalizeFavoriteId("  item-1  ")).toBe("item-1");
    expect(normalizeFavoriteId({ _id: "item-2" })).toBe("item-2");
    expect(normalizeFavoriteId({ id: "item-3" })).toBe("item-3");
    expect(normalizeFavoriteId(null)).toBe("");
    expect(normalizeFavoriteId(undefined)).toBe("");
  });

  test("isFavoriteItem detects matching string IDs and populated objects", () => {
    const favorites = ["abc123", { _id: "def456" }, null];
    expect(isFavoriteItem(favorites, "abc123")).toBe(true);
    expect(isFavoriteItem(favorites, "def456")).toBe(true);
    expect(isFavoriteItem(favorites, "xyz999")).toBe(false);
    expect(isFavoriteItem(null, "abc123")).toBe(false);
    expect(isFavoriteItem(favorites, "")).toBe(false);
  });

  test("resolveNextFavorites uses server list when provided and preserves empty arrays", () => {
    expect(
      resolveNextFavorites({
        currentFavorites: ["item-1"],
        serverFavorites: ["item-1", { _id: "item-2" }, "item-1"],
        itemId: "item-2",
        shouldAdd: true,
      }),
    ).toEqual(["item-1", "item-2"]);

    expect(
      resolveNextFavorites({
        currentFavorites: ["item-1"],
        serverFavorites: [],
        itemId: "item-1",
        shouldAdd: false,
      }),
    ).toEqual([]);
  });

  test("resolveNextFavorites optimistically adds or removes when server omits list", () => {
    expect(
      resolveNextFavorites({
        currentFavorites: ["item-1"],
        serverFavorites: undefined,
        itemId: "item-2",
        shouldAdd: true,
      }),
    ).toEqual(["item-1", "item-2"]);

    expect(
      resolveNextFavorites({
        currentFavorites: ["item-1", "item-2"],
        serverFavorites: undefined,
        itemId: "item-1",
        shouldAdd: false,
      }),
    ).toEqual(["item-2"]);
  });
});
