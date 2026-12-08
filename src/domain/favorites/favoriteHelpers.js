// @ts-check

/**
 * Normalise une entrée de favori (chaîne ou objet peuplé {_id}) en identifiant texte.
 * @param {string | { _id?: unknown, id?: unknown } | null | undefined} entry
 * @returns {string}
 */
export function normalizeFavoriteId(entry) {
  if (!entry) return "";
  if (typeof entry === "object") {
    return String(entry._id ?? entry.id ?? "").trim();
  }
  return String(entry).trim();
}

/**
 * Déduplique et nettoie une liste de favoris en identifiants valides.
 * @param {unknown} list
 * @returns {string[]}
 */
function normalizeFavoritesList(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const normalized = [];
  for (const entry of list) {
    const id = normalizeFavoriteId(entry);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    normalized.push(id);
  }
  return normalized;
}

/**
 * Indique si un article figure dans la liste des favoris (IDs bruts ou objets peuplés).
 * @param {unknown} favorites
 * @param {string | { _id?: unknown, id?: unknown } | null | undefined} itemId
 * @returns {boolean}
 */
export function isFavoriteItem(favorites, itemId) {
  const targetId = normalizeFavoriteId(itemId);
  if (!targetId || !Array.isArray(favorites)) return false;
  return favorites.some((entry) => normalizeFavoriteId(entry) === targetId);
}

/**
 * Calcule la prochaine liste de favoris sans écraser l'état utilisateur enrichi.
 * @param {{ currentFavorites?: unknown, serverFavorites?: unknown, itemId?: unknown, shouldAdd: boolean }} options
 * @returns {string[]}
 */
export function resolveNextFavorites({
  currentFavorites,
  serverFavorites,
  itemId,
  shouldAdd,
}) {
  if (Array.isArray(serverFavorites)) {
    return normalizeFavoritesList(serverFavorites);
  }

  const normalizedCurrent = normalizeFavoritesList(currentFavorites);
  const targetId = normalizeFavoriteId(
    typeof itemId === "string" || typeof itemId === "object" ? itemId : "",
  );
  if (!targetId) return normalizedCurrent;

  if (shouldAdd) {
    return normalizedCurrent.includes(targetId)
      ? normalizedCurrent
      : [...normalizedCurrent, targetId];
  }
  return normalizedCurrent.filter((id) => id !== targetId);
}
