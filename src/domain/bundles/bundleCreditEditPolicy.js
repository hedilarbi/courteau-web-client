// @ts-check

/** @param {unknown} size */
const normalizeSize = (size) => {
  const raw =
    typeof size === "object" && size !== null && "size" in size
      ? /** @type {{ size?: unknown }} */ (size).size
      : size;
  return String(raw ?? "")
    .trim()
    .toLowerCase();
};

/**
 * Indique si deux tailles (chaîne ou objet `{ size }`) représentent le même format.
 * @param {unknown} previousSize
 * @param {unknown} nextSize
 * @returns {boolean}
 */
export function isSameItemSize(previousSize, nextSize) {
  return normalizeSize(previousSize) === normalizeSize(nextSize);
}

/** @param {number} value */
const roundMoney = (value) => Math.round((Number(value) || 0) * 100) / 100;

/**
 * Prix d'un article couvert par un crédit bundle après sa modification dans le panier.
 * Le crédit couvre le prix de base ; seuls les suppléments restent facturés. Un changement
 * de taille retire le crédit, qui peut viser une taille précise : le panier le repropose
 * si la nouvelle taille est couverte.
 * @param {{ basketItem: Record<string, any> | null | undefined, nextSize: unknown, extrasTotal: number, fullPrice: number }} input
 * @returns {{ keepsBundleCredit: boolean, price: number }}
 */
export function resolveBundleCreditAfterEdit({
  basketItem,
  nextSize,
  extrasTotal,
  fullPrice,
}) {
  if (!basketItem?.isBundleItem) {
    return { keepsBundleCredit: false, price: roundMoney(fullPrice) };
  }
  if (!isSameItemSize(basketItem.size, nextSize)) {
    return { keepsBundleCredit: false, price: roundMoney(fullPrice) };
  }
  return {
    keepsBundleCredit: true,
    price: roundMoney(Math.max(0, extrasTotal)),
  };
}
