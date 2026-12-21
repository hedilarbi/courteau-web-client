"use client";
import React, { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { spinWheel } from "@/services/GamificationServices";
import {
  computeWheelSliceArcs,
  computeWheelStopRotation,
  formatCooldownCountdown,
  formatPeriodicFrequencyLabel,
  getContrastingTextColor,
  getWheelDisplayColor,
} from "@/domain/gamification/gamificationClientPolicy";
import { resolveWheelCelebrationTier } from "@/domain/gamification/wheelCelebrationPolicy";
import WheelOddsLegend from "./WheelOddsLegend";
import WheelResultCelebrationModal from "./WheelResultCelebrationModal";
import {
  buildSpinButtonText,
  buildStatusPillText,
  describeSlicePath,
  formatArcLabel,
  polarToCartesian,
} from "./wheelCardHelpers";

const InteractiveWheelCard = ({
  wheel,
  isLoggedIn,
  onSpinCompleted,
  onViewRewards,
}) => {
  const router = useRouter();
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [spinResult, setSpinResult] = useState(null);
  const [error, setError] = useState(null);
  const pendingSpinKeyRef = useRef(null);

  const slices = Array.isArray(wheel?.slices) ? wheel.slices : [];
  const arcs = computeWheelSliceArcs(slices);
  const userState = wheel?.userState || {};
  const bonusSpins = Number(
    wheel?.availableBonusSpins ?? userState.availableBonusSpins ?? 0,
  );
  const nextEligibleAt =
    wheel?.nextAvailableAt ??
    wheel?.nextEligibleAt ??
    userState.nextAvailableAt ??
    null;
  const canSpin =
    !isLoggedIn ||
    bonusSpins > 0 ||
    wheel?.canSpin === true ||
    userState.canSpin === true ||
    wheel?.canSpin === null;

  const handleSpin = async () => {
    if (!isLoggedIn) {
      router.push("/connexion");
      return;
    }
    if (spinning || !canSpin) return;
    setSpinning(true);
    setError(null);
    const spinKey =
      pendingSpinKeyRef.current ||
      `wheel-${wheel._id}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    pendingSpinKeyRef.current = spinKey;
    const res = await spinWheel(wheel._id, spinKey);
    if (!res.status || !res.data) {
      setSpinning(false);
      if (!res.isNetworkError) {
        pendingSpinKeyRef.current = null;
      } else {
        onSpinCompleted?.();
      }
      setError(
        res.isNetworkError
          ? "Connexion interrompue — recliquez pour récupérer votre résultat sans perdre de tour."
          : res.message || "Impossible de lancer cette roue.",
      );
      return;
    }
    pendingSpinKeyRef.current = null;
    const idx = Math.max(0, Number(res.data.sliceIndex ?? 0));
    const nextAngle = computeWheelStopRotation({
      sliceIndex: idx,
      slices,
      currentDeg: rotation,
    });
    setRotation(nextAngle);
    setTimeout(() => {
      setSpinning(false);
      setSpinResult(res.data);
      onSpinCompleted?.();
    }, 3400);
  };

  const celebrationTier = spinResult
    ? resolveWheelCelebrationTier({
        slices,
        sliceIndex: spinResult.sliceIndex,
        slice: spinResult.slice,
      })
    : null;
  const handleViewRewards = () => {
    const wonType = spinResult?.slice?.prizeType || spinResult?.spin?.prizeType;
    setSpinResult(null);
    if (onViewRewards) onViewRewards(wonType);
    else if (wonType === "bundle") router.push("/profil/mes-bundles");
    else router.push("/gamification?tab=history");
  };
  const minSub = Number(wheel?.minOrderSubtotalForSpin || 0);
  const spinTtlDays = Number(wheel?.orderSpinValidityDays || 7);
  const bonusExpiryDate =
    bonusSpins > 0 && wheel?.nextBonusSpinExpiresAt
      ? new Date(wheel.nextBonusSpinExpiresAt).toLocaleDateString("fr-CA")
      : "";

  return (
    <div
      data-testid="wheel-card"
      className="flex flex-col justify-between rounded-2xl border border-[#ECE5D9] bg-white p-5 shadow-sm"
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              {wheel.name}
            </h2>
            <p
              data-testid="wheel-frequency-label"
              className="text-xs font-semibold text-amber-700"
            >
              {formatPeriodicFrequencyLabel(wheel)}
            </p>
          </div>
          <span
            data-testid="wheel-bonus-badge"
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
              canSpin
                ? "bg-emerald-100 text-emerald-700"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            {buildStatusPillText({
              isLoggedIn,
              bonusSpins,
              wheel,
              nextEligibleAt,
              formatCooldownCountdown,
            })}
          </span>
        </div>

        {wheel.description && (
          <p className="mt-1.5 text-xs text-slate-600">{wheel.description}</p>
        )}

        {wheel.grantSpinOnOrder && (
          <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50/70 px-2.5 py-1.5 text-[11px] font-semibold text-amber-900">
            <p>
              {minSub > 0
                ? `🎁 +1 tour cadeau offert dès ${minSub.toFixed(0)} $ · valable ${spinTtlDays} j`
                : `🎁 +1 tour cadeau offert après chaque commande · valable ${spinTtlDays} j`}
            </p>
            {bonusExpiryDate && (
              <p className="mt-0.5 text-[10px] font-bold text-orange-800">
                Votre prochain tour cadeau expire le {bonusExpiryDate}
              </p>
            )}
          </div>
        )}

        <div className="relative mx-auto my-5 flex h-64 w-64 items-center justify-center">
          <div className="absolute -top-2 left-1/2 z-10 -translate-x-1/2">
            <div className="h-0 w-0 border-x-8 border-t-[14px] border-x-transparent border-t-black" />
          </div>
          <svg
            viewBox="0 0 220 220"
            className="h-60 w-60 drop-shadow-md transition-transform duration-[3300ms] ease-out"
            style={{ transform: `rotate(${rotation}deg)` }}
          >
            {arcs.map((arc) => {
              const fill = getWheelDisplayColor(arc.slice, arc.index);
              const textColor = getContrastingTextColor(fill);
              const labelPos = polarToCartesian(110, 110, 68, arc.midAngle);
              const fontSize = arc.sweepAngle < 28 ? "7.2" : "8.5";
              return (
                <g key={arc.slice._id || arc.index}>
                  <path
                    d={describeSlicePath(
                      110,
                      110,
                      105,
                      arc.startAngle,
                      arc.endAngle,
                    )}
                    fill={fill}
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                  <text
                    x={labelPos.x}
                    y={labelPos.y}
                    fill={textColor}
                    fontSize={fontSize}
                    fontWeight="bold"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    transform={`rotate(${arc.midAngle - 90}, ${labelPos.x}, ${labelPos.y})`}
                  >
                    {formatArcLabel(arc.slice.label, arc.sweepAngle)}
                  </text>
                </g>
              );
            })}
            <circle
              cx="110"
              cy="110"
              r="16"
              fill="#111827"
              stroke="#ffffff"
              strokeWidth="3"
            />
          </svg>
        </div>
      </div>

      <WheelOddsLegend slices={slices} />

      {error && (
        <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      <button
        type="button"
        data-testid="wheel-spin-btn"
        disabled={spinning || (isLoggedIn && !canSpin)}
        onClick={handleSpin}
        className="w-full cursor-pointer rounded-xl bg-pr py-2.5 text-sm font-extrabold text-black hover:brightness-95 disabled:opacity-45"
      >
        {buildSpinButtonText({
          isLoggedIn,
          spinning,
          canSpin,
          bonusSpins,
          wheel,
          nextEligibleAt,
          formatCooldownCountdown,
        })}
      </button>

      <WheelResultCelebrationModal
        spinResult={spinResult}
        celebrationTier={celebrationTier}
        onClose={() => setSpinResult(null)}
        onViewRewards={handleViewRewards}
      />
    </div>
  );
};

export default InteractiveWheelCard;
