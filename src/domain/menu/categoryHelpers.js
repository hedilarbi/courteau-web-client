export function hasValidCategorySlug(category) {
  return Boolean(
    category &&
    typeof category.slug === "string" &&
    category.slug.trim().length > 0,
  );
}

export function filterCategoriesWithSlug(categories = []) {
  if (!Array.isArray(categories)) return [];
  return categories.filter(hasValidCategorySlug);
}
