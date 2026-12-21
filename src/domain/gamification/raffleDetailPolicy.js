// @ts-check

/** @type {Record<string, number>} */
const DISPLAY_STATUS_PRIORITY = {
  active: 0,
  closed_pending_draw: 1,
  scheduled: 2,
};

/** @param {Record<string, any>} [raffle] */
const readEndTimestamp = (raffle = {}) => {
  const ms = new Date(raffle.endsAt || 0).getTime();
  return Number.isFinite(ms) ? ms : Number.MAX_SAFE_INTEGER;
};

/**
 * Filters raffles displayable in Advantages / Hub and sorts by status priority then end date.
 * @param {unknown} raffles
 * @returns {Array<Record<string, any>>}
 */
export function filterDisplayableRaffles(raffles) {
  if (!Array.isArray(raffles)) return [];
  return raffles
    .filter((r) => r && String(r.status) in DISPLAY_STATUS_PRIORITY)
    .slice()
    .sort((a, b) => {
      const pA = DISPLAY_STATUS_PRIORITY[String(a.status)] ?? 99;
      const pB = DISPLAY_STATUS_PRIORITY[String(b.status)] ?? 99;
      if (pA !== pB) return pA - pB;
      return readEndTimestamp(a) - readEndTimestamp(b);
    });
}

/** @param {Date} dateObj */
const formatWithIntl = (dateObj) => ({
  date: new Intl.DateTimeFormat("fr-CA", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(dateObj),
  time: new Intl.DateTimeFormat("fr-CA", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(dateObj),
  isValid: true,
});

/**
 * Formats an ISO timestamp into French date and time strings in the user's timezone.
 * @param {unknown} isoDate
 * @returns {{ date: string, time: string, isValid: boolean }}
 */
export function formatRaffleDateTime(isoDate) {
  if (!isoDate) return { date: "—", time: "—", isValid: false };
  const dateObj = new Date(/** @type {string | number | Date} */ (isoDate));
  if (Number.isNaN(dateObj.getTime())) {
    return { date: "—", time: "—", isValid: false };
  }
  try {
    return formatWithIntl(dateObj);
  } catch {
    return {
      date: dateObj.toISOString().slice(0, 10),
      time: dateObj.toISOString().slice(11, 16),
      isValid: true,
    };
  }
}

/** @param {number} value */
const roundCurrency = (value) => Math.max(0, Math.round(value * 100) / 100);

/** @param {string} ruleType @param {Record<string, any>} rule */
const resolveRuleTarget = (ruleType, rule) => {
  if (ruleType === "cumulative_spend") {
    return Math.max(0.01, Number(rule.targetSpend) || 1);
  }
  if (ruleType === "orders_count") {
    return Math.max(1, Math.floor(Number(rule.targetOrdersCount) || 1));
  }
  if (ruleType === "order_min_subtotal") {
    return Math.max(0, Number(rule.minOrderSubtotal) || 0);
  }
  return 1;
};

/** @param {{ ruleType: string, progress: Record<string, any> | null, targetValue: number, isQualified: boolean }} input */
const resolveCurrentValue = ({
  ruleType,
  progress,
  targetValue,
  isQualified,
}) => {
  if (ruleType === "cumulative_spend") {
    return roundCurrency(Number(progress?.progressSpendHT || 0));
  }
  if (ruleType === "orders_count") {
    const raw = Math.max(
      0,
      Math.floor(Number(progress?.progressOrdersCount || 0)),
    );
    return isQualified ? Math.max(targetValue, raw) : raw;
  }
  return isQualified ? 1 : 0;
};

/** @param {Record<string, any> | null} progress @param {boolean} isQualified */
const resolvePercent = (progress, isQualified) => {
  if (isQualified) return 100;
  const rawPct = progress ? Number(progress.progressPercent || 0) : 0;
  return Math.min(100, Math.max(0, Math.round(rawPct)));
};

/** @param {string} ruleType @param {number} targetValue @param {number} currentValue */
const computeRemainingAmount = (ruleType, targetValue, currentValue) => {
  if (ruleType === "cumulative_spend")
    return roundCurrency(targetValue - currentValue);
  if (ruleType === "order_min_subtotal") return roundCurrency(targetValue);
  return 0;
};

/** @param {string} ruleType @param {number} diff @param {boolean} isAdmitted */
const computeRemainingOrders = (ruleType, diff, isAdmitted) => {
  if (isAdmitted) return 0;
  return ruleType === "orders_count" ? Math.max(0, diff) : 1;
};

/**
 * Computes normalized user progress for any raffle entry criterion.
 * @param {Record<string, any> | null | undefined} raffle
 */
export function computeRaffleUserProgress(raffle) {
  const safeRaffle = raffle || {};
  const rule = safeRaffle.entryRule || {};
  const ruleType = String(rule.type || "any_order");
  const progress = safeRaffle.myProgress || safeRaffle.myEntry || null;
  const isAdmitted = Boolean(progress?.isQualified);
  const targetValue = resolveRuleTarget(ruleType, rule);
  const currentValue = resolveCurrentValue({
    ruleType,
    progress,
    targetValue,
    isQualified: isAdmitted,
  });

  return {
    isAdmitted,
    ticketsCount: Math.max(0, Number(progress?.ticketsCount || 0)),
    percent: resolvePercent(progress, isAdmitted),
    ruleType,
    allowMultipleTickets: Boolean(rule.allowMultipleTickets),
    currentValue,
    targetValue,
    remainingAmount: computeRemainingAmount(
      ruleType,
      targetValue,
      currentValue,
    ),
    remainingOrders: computeRemainingOrders(
      ruleType,
      targetValue - currentValue,
      isAdmitted,
    ),
  };
}

/** @param {string} ruleType @param {Record<string, any>} rule */
const buildPrimaryRuleLabel = (ruleType, rule) => {
  if (ruleType === "order_min_subtotal") {
    return `Passez une commande d'au moins ${Number(rule.minOrderSubtotal || 0).toFixed(2)} $ avant la date limite.`;
  }
  if (ruleType === "cumulative_spend") {
    return `Cumulez au moins ${Number(rule.targetSpend || 0).toFixed(2)} $ d'achats confirmés pendant le concours.`;
  }
  if (ruleType === "orders_count") {
    const count = Math.max(1, Math.floor(Number(rule.targetOrdersCount || 1)));
    return `Passez au moins ${count} commande(s) confirmée(s) pendant le concours.`;
  }
  return "Passez au moins 1 commande confirmée pendant la période du tirage.";
};

/**
 * Builds the French eligibility checklist displayed in RaffleDetailModal.
 * @param {Record<string, any> | null | undefined} raffle
 * @returns {string[]}
 */
export function buildRaffleRules(raffle) {
  const safeRaffle = raffle || {};
  const rule = safeRaffle.entryRule || {};
  const ruleType = String(rule.type || "any_order");
  const endParts = formatRaffleDateTime(safeRaffle.endsAt);
  const winners = Math.max(1, Number(safeRaffle.winnersCount || 1));

  return [
    buildPrimaryRuleLabel(ruleType, rule),
    rule.allowMultipleTickets
      ? "Tickets multiples activés : chaque palier supplémentaire augmente vos chances."
      : "Participation unique par compte client pendant toute la durée du tirage.",
    `Tirage prévu le ${endParts.date} à ${endParts.time} (${winners} vainqueur${winners > 1 ? "s" : ""}).`,
    "Les gagnants sont sélectionnés au sort parmi les participants qualifiés et notifiés automatiquement.",
  ];
}

/** @param {unknown} raw */
const cleanString = (raw) => (typeof raw === "string" ? raw.trim() : "");

/** @type {Record<string, (prize: Record<string, any>) => string>} */
const PRIZE_DETAIL_MAP = {
  discount_percent: (p) =>
    `-${Math.max(0, Number(p.discountValue || 0))} % de rabais`,
  discount_amount: (p) =>
    `-${Math.max(0, Number(p.discountValue || 0)).toFixed(2)} $ de rabais`,
  free_item: (p) => cleanString(p.freeItem?.name) || "Article gratuit au choix",
  bundle: (p) => cleanString(p.bundle?.name) || "Carnet Bundle prépayé offert",
  loyalty_points: (p) =>
    `+${Math.max(0, Math.round(Number(p.bonusPoints || 0)))} points fidélité`,
  free_delivery: () => "Livraison offerte sur votre prochaine commande",
};

/** @param {string} prizeType @param {Record<string, any>} prize */
const resolvePrizeValidityDays = (prizeType, prize) => {
  if (prizeType === "loyalty_points" || prizeType === "custom_physical")
    return null;
  const days = Number(prize.validityDays);
  return Number.isFinite(days) && days > 0 ? Math.round(days) : null;
};

/** @param {Record<string, any>} prize */
const formatPrizeDetail = (prize) => {
  const explicit = cleanString(prize.description);
  if (explicit) return explicit;
  const formatter = PRIZE_DETAIL_MAP[String(prize.type || "custom_physical")];
  return formatter ? formatter(prize) : "";
};

/** @param {Record<string, any>} safeRaffle @param {Record<string, any>} prize */
const resolvePrizeTitle = (safeRaffle, prize) =>
  cleanString(prize.title) || cleanString(safeRaffle.name) || "Cadeau Courteau";

/**
 * Builds structured raffle prize presentation metadata cleanly.
 * @param {Record<string, any> | null | undefined} raffle
 */
export function resolveRafflePrizeMeta(raffle) {
  const safeRaffle = raffle || {};
  const prize = safeRaffle.prize || {};
  const prizeType = String(prize.type || "custom_physical");

  return {
    title: resolvePrizeTitle(safeRaffle, prize),
    detail: formatPrizeDetail(prize),
    imageUri:
      cleanString(safeRaffle.image) || cleanString(prize.freeItem?.image),
    prizeType,
    winnersCount: Math.max(1, Number(safeRaffle.winnersCount || 1)),
    validityDays: resolvePrizeValidityDays(prizeType, prize),
  };
}
