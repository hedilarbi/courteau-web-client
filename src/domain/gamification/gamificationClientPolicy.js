// @ts-check

const FALLBACK_PALETTE = [
  "#F7A600",
  "#1A1714",
  "#FFF8EA",
  "#3D2A00",
  "#FDE7B0",
  "#2B2621",
];

/** @param {Record<string, any>} [slice] */
const isSliceExhausted = (slice = {}) =>
  slice.maxWins !== null &&
  slice.maxWins !== undefined &&
  Number(slice.winsCount || 0) >= Number(slice.maxWins);

/** @param {Record<string, any>} [slice] */
const readEffectiveWeight = (slice = {}) => {
  if (isSliceExhausted(slice)) return 0;
  const pct = Number(slice.probabilityPercent);
  if (Number.isFinite(pct) && pct > 0) return pct;
  return Math.max(1, Number(slice.weight) || 1);
};

/** @param {unknown} probabilityPercent */
export function resolvePrizeRarity(probabilityPercent) {
  const pct = Number(probabilityPercent || 0);
  if (pct <= 2) {
    return {
      key: "jackpot",
      label: "Très rare",
      badgeClass: "border-amber-300 bg-amber-100 text-amber-900",
    };
  }
  if (pct <= 10) {
    return {
      key: "rare",
      label: "Rare",
      badgeClass: "border-orange-200 bg-orange-100 text-orange-800",
    };
  }
  if (pct <= 25) {
    return {
      key: "medium",
      label: "Moyen",
      badgeClass: "border-sky-200 bg-sky-100 text-sky-800",
    };
  }
  return {
    key: "common",
    label: "Fréquent",
    badgeClass: "border-slate-200 bg-slate-100 text-slate-700",
  };
}

/** @param {Record<string, any>} slice @param {number} index */
export function getWheelDisplayColor(slice, index) {
  const raw = String(slice?.color || "").trim();
  if (/^#[0-9a-fA-F]{6}$/.test(raw)) return raw;
  return FALLBACK_PALETTE[index % FALLBACK_PALETTE.length];
}

/** @param {string} hexColor */
export function getContrastingTextColor(hexColor) {
  const hex = String(hexColor || "").replace("#", "");
  if (hex.length !== 6) return "#1A1714";
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return "#1A1714";
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.58 ? "#1A1714" : "#FFFFFF";
}

/**
 * Computes equal-angle SVG arc geometry for each wheel slice so win odds remain visually hidden,
 * while keeping probabilityPercent and rarity metadata for internal celebration tiering.
 * @param {Array<Record<string, any>>} [slices]
 */
export function computeWheelSliceArcs(slices = []) {
  if (!Array.isArray(slices) || slices.length === 0) return [];
  const sweepAngle = 360 / slices.length;
  const weights = slices.map(readEffectiveWeight);
  const totalWeight = weights.reduce((sum, w) => sum + w, 0);

  return slices.map((slice, index) => {
    const exhausted = isSliceExhausted(slice);
    const weightVal = weights[index] ?? 0;
    const computedPct = totalWeight > 0 ? (weightVal / totalWeight) * 100 : 0;
    const pct = exhausted
      ? 0
      : Math.round((Number(slice.probabilityPercent) || computedPct) * 10) / 10;
    const startAngle = index * sweepAngle;
    return {
      slice,
      index,
      startAngle,
      endAngle: startAngle + sweepAngle,
      midAngle: startAngle + sweepAngle / 2,
      sweepAngle,
      probabilityPercent: pct,
      isExhausted: exhausted,
      rarity: resolvePrizeRarity(pct),
    };
  });
}

/**
 * Formats remaining cooldown time until the user can spin again.
 * @param {string | Date | null | undefined} nextEligibleAt
 * @param {Date} [now]
 * @returns {string}
 */
export function formatCooldownCountdown(nextEligibleAt, now = new Date()) {
  if (!nextEligibleAt) return "Disponible maintenant";
  const targetMs = new Date(nextEligibleAt).getTime();
  if (!Number.isFinite(targetMs)) return "Disponible maintenant";
  const diffMs = targetMs - now.getTime();
  if (diffMs <= 0) return "Disponible maintenant";

  const totalMinutes = Math.ceil(diffMs / 60000);
  if (totalMinutes < 60) {
    return `Disponible dans ${totalMinutes} min`;
  }
  const totalHours = Math.floor(totalMinutes / 60);
  if (totalHours < 24) {
    return `Disponible dans ${totalHours} h`;
  }
  const days = Math.floor(totalHours / 24);
  const remHours = totalHours % 24;
  return remHours > 0
    ? `Disponible dans ${days} j ${remHours} h`
    : `Disponible dans ${days} j`;
}

/**
 * Computes final CSS rotation angle (degrees) so the top pointer lands centered on sliceIndex.
 * @param {{ sliceIndex: number, totalSlices?: number, slices?: Array<Record<string, any>>, currentDeg?: number }} input
 * @returns {number}
 */
export function computeWheelStopRotation({
  sliceIndex,
  totalSlices,
  slices,
  currentDeg = 0,
}) {
  const baseTurns = Math.floor(Number(currentDeg || 0) / 360) + 5;
  if (Array.isArray(slices) && slices.length >= 2) {
    const arcs = computeWheelSliceArcs(slices);
    const idx =
      ((Number(sliceIndex) % arcs.length) + arcs.length) % arcs.length;
    const arc = arcs[idx];
    const targetOffset = arc ? (360 - arc.midAngle) % 360 : 0;
    return baseTurns * 360 + targetOffset;
  }
  const count = Math.max(2, Number(totalSlices || 2));
  const idx = ((Number(sliceIndex) % count) + count) % count;
  const sliceAngle = 360 / count;
  const targetOffset = (360 - (idx + 0.5) * sliceAngle) % 360;
  return baseTurns * 360 + targetOffset;
}

/** @type {Record<string, (r: Record<string, any>) => string>} */
const RULE_FORMATTERS = {
  order_min_subtotal: (r) =>
    `1 commande ≥ ${Number(r.minOrderSubtotal || 0).toFixed(2)} $`,
  cumulative_spend: (r) =>
    `Dépense cumulée ≥ ${Number(r.targetSpend || 0).toFixed(2)} $`,
  orders_count: (r) =>
    `${Math.max(1, Number(r.targetOrdersCount || 1))} commande(s) confirmée(s)`,
  any_order: () => "Passer 1 commande confirmée",
};

/**
 * Formats a raffle entry rule in French for storefront cards.
 * @param {Record<string, any>} [entryRule]
 * @returns {string}
 */
export function formatRaffleRuleLabel(entryRule = {}) {
  const formatter = RULE_FORMATTERS[String(entryRule.type || "any_order")];
  const base = formatter ? formatter(entryRule) : "Passer 1 commande confirmée";
  return entryRule.allowMultipleTickets ? `${base} (tickets multiples)` : base;
}

/** @type {Record<string, { label: string, badgeClass: string }>} */
const RAFFLE_STATUS_BADGES = {
  scheduled: { label: "À venir", badgeClass: "bg-slate-100 text-slate-700" },
  active: { label: "En cours", badgeClass: "bg-emerald-100 text-emerald-700" },
  closed_pending_draw: {
    label: "Tirage imminent",
    badgeClass: "bg-amber-100 text-amber-800",
  },
  drawn: { label: "Terminé", badgeClass: "bg-indigo-100 text-indigo-700" },
  canceled: { label: "Annulé", badgeClass: "bg-red-100 text-red-700" },
};

/**
 * Resolves status badge config for a public raffle.
 * @param {string} [status]
 */
export function resolveRaffleStatusBadge(status = "scheduled") {
  return RAFFLE_STATUS_BADGES[status] || RAFFLE_STATUS_BADGES.scheduled;
}

/** @param {Record<string, any>} [wheel] */
const readExplicitDays = (wheel = {}) => {
  const raw = wheel?.cooldownDays;
  return raw === undefined || raw === null
    ? null
    : Math.max(1, Math.round(Number(raw) || 1));
};

/**
 * Formats periodic spin cadence ("1 tour gratuit / jour", "... / X jours", or hours fallback).
 * @param {Record<string, any>} [wheel]
 * @returns {string}
 */
export function formatPeriodicFrequencyLabel(wheel = {}) {
  if (wheel?.periodicSpinEnabled === false) return "Tour cadeau après commande";
  const explicitDays = readExplicitDays(wheel);
  const hours = Number(wheel?.cooldownHours) || 24;
  if (explicitDays === null && hours % 24 !== 0) {
    return `1 tour toutes les ${hours} h`;
  }
  const days = explicitDays ?? Math.max(1, Math.round(hours / 24));
  return days === 1
    ? "1 tour gratuit / jour"
    : `1 tour gratuit / ${days} jours`;
}
