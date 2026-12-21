const MS_PER_DAY = 86_400_000;

export const RAFFLE_WINNER_BANNER_WINDOW_DAYS = 30;

const parseTimestamp = (value) => {
  if (!value) return null;
  const ms = new Date(value).getTime();
  return Number.isFinite(ms) ? ms : null;
};

const isWithinAnnouncementWindow = (raffle, nowMs, windowDays) => {
  const drawnMs = parseTimestamp(raffle?.drawnAt);
  if (drawnMs === null) return true;
  return nowMs - drawnMs <= windowDays * MS_PER_DAY;
};

const getSortTimestamp = (raffle) =>
  parseTimestamp(raffle?.drawnAt) ?? parseTimestamp(raffle?.endsAt) ?? 0;

/**
 * Filters drawn raffles won by the current user within the announcement window.
 * @param {Array} raffles
 * @param {{ now?: Date, windowDays?: number }} [options]
 */
export const findRecentWonRaffles = (raffles, options = {}) => {
  if (!Array.isArray(raffles)) return [];
  const nowMs = (
    options.now instanceof Date ? options.now : new Date()
  ).getTime();
  const windowDays =
    typeof options.windowDays === "number" && options.windowDays > 0
      ? options.windowDays
      : RAFFLE_WINNER_BANNER_WINDOW_DAYS;

  return raffles
    .filter(
      (raffle) =>
        Boolean(raffle?._id) &&
        Boolean(raffle?.isWinner) &&
        raffle?.status === "drawn" &&
        isWithinAnnouncementWindow(raffle, nowMs, windowDays),
    )
    .slice()
    .sort((a, b) => getSortTimestamp(b) - getSortTimestamp(a));
};

/**
 * Builds the deterministic client storage key tracking whether the user saw the win modal.
 * @param {string|null|undefined} userId
 * @param {string|null|undefined} raffleId
 */
export const buildRaffleWinnerSeenKey = (userId, raffleId) => {
  if (!userId || !raffleId) return null;
  return `courteau_raffle_winner_seen_${String(userId)}_${String(raffleId)}`;
};

/**
 * Selects the newest won raffle whose celebration modal has not been displayed yet.
 * @param {Array} wonRaffles
 * @param {Set<string>|Array<string>} seenIds
 */
export const pickFirstUnseenWonRaffle = (wonRaffles, seenIds) => {
  if (!Array.isArray(wonRaffles) || wonRaffles.length === 0) return null;
  const seenSet =
    seenIds instanceof Set
      ? seenIds
      : new Set(Array.isArray(seenIds) ? seenIds.map(String) : []);
  return (
    wonRaffles.find(
      (raffle) =>
        raffle?._id &&
        !raffle?.winnerCelebrationSeen &&
        !seenSet.has(String(raffle._id)),
    ) || null
  );
};

const PRIZE_FALLBACK_FORMATTERS = {
  free_item: (prize) => prize?.freeItem?.name || "Article offert",
  bundle: (prize) => prize?.bundle?.name || "Carnet Bundle offert",
  discount_percent: (prize) =>
    `-${Number(prize?.discountValue) || 0} % de rabais`,
  discount_amount: (prize) =>
    `-${Number(prize?.discountValue) || 0} $ de rabais`,
  free_delivery: () => "Livraison offerte",
  loyalty_points: (prize) =>
    `+${Math.floor(Number(prize?.bonusPoints) || 0)} pts fidélité`,
  custom_physical: () => "Cadeau exclusif",
};

/**
 * Formats a concise human-readable summary of a raffle prize.
 * @param {object|null|undefined} prize
 */
export const formatRafflePrizeSummary = (prize) => {
  const customTitle =
    typeof prize?.title === "string" ? prize.title.trim() : "";
  if (customTitle) return customTitle;
  const formatter = PRIZE_FALLBACK_FORMATTERS[prize?.type];
  return formatter ? formatter(prize) : "Cadeau exclusif";
};

const PRIZE_TARGETS = {
  bundle: {
    kind: "bundle",
    webHref: "/profil/mes-bundles",
    mobileRoute: "BundleWallet",
    mobileParams: undefined,
  },
  loyalty_points: {
    kind: "points",
    webHref: "/profil",
    mobileRoute: "Rewards",
    mobileParams: undefined,
  },
  custom_physical: {
    kind: "raffle",
    webHref: "/gamification?tab=raffles",
    mobileRoute: "Gamification",
    mobileParams: { initialTab: "raffles" },
  },
};

const DEFAULT_REWARD_TARGET = {
  kind: "rewards",
  webHref: "/gamification?tab=history",
  mobileRoute: "Gamification",
  mobileParams: { initialTab: "history" },
};

const stripTaxMention = (value) =>
  typeof value === "string"
    ? value
        .replace(/\bHT\b/gi, "")
        .replace(/\s{2,}/g, " ")
        .trim()
    : "";

const CONCRETE_PRIZE_BUILDERS = {
  free_item: (prize) => {
    const name = stripTaxMention(
      typeof prize.freeItem?.name === "string" ? prize.freeItem.name : "",
    );
    if (!name) return "";
    const size = stripTaxMention(
      typeof prize.freeItemSize === "string" ? prize.freeItemSize : "",
    );
    return size ? `${name} (${size}) offert` : `${name} offert`;
  },
  bundle: (prize) => {
    const name = stripTaxMention(
      typeof prize.bundle?.name === "string" ? prize.bundle.name : "",
    );
    return name ? `Carnet offert : ${name}` : "Carnet Bundle offert";
  },
  discount_percent: (prize) =>
    `-${Number(prize.discountValue) || 0} % de rabais sur votre commande`,
  discount_amount: (prize) =>
    `-${Number(prize.discountValue) || 0} $ de rabais sur votre commande`,
  free_delivery: () => "Livraison offerte",
  loyalty_points: (prize) =>
    `+${Math.floor(Number(prize.bonusPoints) || 0)} points fidélité`,
  custom_physical: () => "",
};

const readDistinctText = (candidate, existingList) => {
  if (!candidate) return "";
  const lower = candidate.toLowerCase();
  const isDup = existingList.some(
    (item) => item && item.toLowerCase() === lower,
  );
  return isDup ? "" : candidate;
};

const readWinnerImageUri = (safeRaffle, prize) => {
  const rawFreeImg = prize.freeItem ? prize.freeItem.image : "";
  const freeImg = typeof rawFreeImg === "string" ? rawFreeImg : "";
  const raffleImg =
    typeof safeRaffle.image === "string" ? safeRaffle.image : "";
  return stripTaxMention(freeImg || raffleImg);
};

/**
 * Builds structured prize announcement fields (headline, subtitle, description, image) without duplication.
 * @param {object|null|undefined} raffle
 */
export const buildRaffleWinnerPrizeAnnouncement = (raffle) => {
  const safeRaffle = raffle || {};
  const prize = safeRaffle.prize || {};
  const builder = CONCRETE_PRIZE_BUILDERS[prize.type];
  const concreteReward = stripTaxMention(builder ? builder(prize) : "");
  const customTitle = stripTaxMention(
    typeof prize.title === "string" ? prize.title : "",
  );
  const cleanDesc = stripTaxMention(
    typeof prize.description === "string" ? prize.description : "",
  );
  const headline = concreteReward || customTitle || "Cadeau exclusif";
  const subtitle = readDistinctText(customTitle, [headline]);
  const description = readDistinctText(cleanDesc, [headline, subtitle]);
  return {
    headline,
    subtitle,
    description,
    imageUri: readWinnerImageUri(safeRaffle, prize),
  };
};

/**
 * Resolves where to send a winning user on Web and Mobile based on prize type.
 * @param {string|null|undefined} prizeType
 */
export const resolveRaffleWinnerTarget = (prizeType) =>
  PRIZE_TARGETS[prizeType] || DEFAULT_REWARD_TARGET;
