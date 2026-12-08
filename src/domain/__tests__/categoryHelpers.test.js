import {
  hasValidCategorySlug,
  filterCategoriesWithSlug,
} from "@/domain/menu/categoryHelpers";

describe("categoryHelpers", () => {
  test("excludes categories missing a valid slug to prevent /menu/undefined links", () => {
    const categories = [
      { _id: "1", name: "Entrees", slug: "entrees" },
      { _id: "2", name: "Desserts" },
      { _id: "3", name: "EmptySlug", slug: "   " },
      null,
    ];

    expect(hasValidCategorySlug(categories[0])).toBe(true);
    expect(hasValidCategorySlug(categories[1])).toBe(false);
    expect(hasValidCategorySlug(categories[2])).toBe(false);
    expect(filterCategoriesWithSlug(categories)).toEqual([
      { _id: "1", name: "Entrees", slug: "entrees" },
    ]);
  });
});
