// @ts-check
import { computeWheelSliceArcs } from "./gamificationClientPolicy";

/** @param {Record<string, any> | undefined | null} slice */
const isSliceExhausted = (slice) => {
  if (!slice) return false;
  return (
    slice.maxWins !== null &&
    slice.maxWins !== undefined &&
    Number(slice.winsCount || 0) >= Number(slice.maxWins)
  );
};

/** @param {Record<string, any> | undefined | null} slice */
const readEffectiveSliceWeight = (slice) => {
  if (!slice || isSliceExhausted(slice)) return 0;
  const pct = Number(slice.probabilityPercent);
  if (Number.isFinite(pct) && pct > 0) return pct;
  return Math.max(1, Number(slice.weight) || 1);
};

/** @param {Record<string, any>} slice */
const readFallbackWeight = (slice) => Math.max(1, Number(slice.weight) || 1);

/** @param {Record<string, any>} slice */
const resolvePositiveSliceWeight = (slice) => {
  const effective = readEffectiveSliceWeight(slice);
  return effective > 0 ? effective : readFallbackWeight(slice);
};

/** @param {{ slice?: Record<string, any> }} arc */
const isWinningSlice = (arc) =>
  Boolean(arc.slice && arc.slice.prizeType !== "none");

/**
 * @param {Array<{ slice: Record<string, any> }>} arcs
 * @param {boolean} includeExhausted
 */
const collectWinningWeights = (arcs, includeExhausted) => {
  const winning = arcs.filter(isWinningSlice);
  const weights = winning
    .map((a) =>
      includeExhausted
        ? readFallbackWeight(a.slice)
        : readEffectiveSliceWeight(a.slice),
    )
    .filter((w) => w > 0);
  return { count: winning.length, weights };
};

/** @param {{ arcs: Array<{ slice: Record<string, any> }>, wonSlice: Record<string, any>, pct: number }} ctx */
const isJackpotSlice = ({ arcs, wonSlice, pct }) => {
  if (pct > 0 && pct <= 2) return true;
  const { count, weights } = collectWinningWeights(
    arcs,
    isSliceExhausted(wonSlice),
  );
  if (count < 2 || weights.length < 2) return false;
  const wonWeight = resolvePositiveSliceWeight(wonSlice);
  const minWeight = Math.min(...weights);
  return Math.max(...weights) > minWeight && wonWeight <= minWeight;
};

/**
 * @param {Record<string, any> | null} matchedArc
 * @param {Record<string, any>} wonSlice
 */
const readSlicePct = (matchedArc, wonSlice) => {
  if (matchedArc) return Number(matchedArc.probabilityPercent);
  return Number(wonSlice.probabilityPercent) || 0;
};

/**
 * @param {"none" | "win" | "jackpot"} tier
 * @param {number} pct
 */
const buildTierResult = (tier, pct) => ({
  tier,
  isJackpot: tier === "jackpot",
  probabilityPercent: pct,
});

/**
 * Classifies a wheel spin outcome as `"none"`, `"win"`, or `"jackpot"` (rarest winning slice).
 * @param {{ slices?: Array<Record<string, any>>, sliceIndex?: number, slice?: Record<string, any> | null }} [input]
 * @returns {{ tier: "none" | "win" | "jackpot", isJackpot: boolean, probabilityPercent: number }}
 */
export function resolveWheelCelebrationTier(input) {
  const opts = input || {};
  const arcs = computeWheelSliceArcs(opts.slices || []);
  const matchedArc = arcs[Number(opts.sliceIndex || 0)] || null;
  const wonSlice = Object.assign(
    {},
    matchedArc ? matchedArc.slice : {},
    opts.slice,
  );
  const pct = readSlicePct(matchedArc, wonSlice);
  if (wonSlice.prizeType === "none") return buildTierResult("none", pct);
  const tier = isJackpotSlice({ arcs, wonSlice, pct }) ? "jackpot" : "win";
  return buildTierResult(tier, pct);
}
