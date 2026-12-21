"use client";
import React from "react";
import {
  stripRewardLabelSuffix,
  stripTaxMention,
} from "@/domain/gamification/gamificationRewardPolicy";
import Link from "next/link";

const STATUS_STYLE_MAP = {
  active: { label: "Disponible", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  used: { label: "Utilisé", cls: "border-indigo-200 bg-indigo-50 text-indigo-700" },
  expired: { label: "Expiré", cls: "border-slate-200 bg-slate-100 text-slate-500" },
};

const RewardUsageMeta = ({ reward, dateStr }) => {
  const isPass =
    Boolean(reward.isMultiUse) || reward.usageMode === "unlimited_during_validity";
  const usageCount = Number(reward.usageCount || 0);
  const remainingDays = Number(reward.remainingDays || 0);

  if (isPass) {
    return (
      <div className="space-y-1 pt-0.5 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            data-testid={`reward-pass-badge-${reward._id}`}
            className="rounded-full border border-amber-300 bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900"
          >
            Pass durée · Illimité
          </span>
          <span className="font-bold text-slate-700">
            Utilisé {usageCount} fois
          </span>
        </div>
        {dateStr && (
          <p className="font-medium text-slate-500">
            {reward.status === "active" && remainingDays > 0
              ? `Reste ${remainingDays} j · valable jusqu'au ${dateStr}`
              : `Valable jusqu'au ${dateStr}`}
          </p>
        )}
      </div>
    );
  }

  if (reward.status === "used" && reward.orderCode) {
    return (
      <p className="text-xs font-semibold text-indigo-700">
        Utilisé sur commande{" "}
        {reward.orderId ? (
          <Link href={`/profil/mes-commandes/${reward.orderId}`} className="underline">
            #{reward.orderCode}
          </Link>
        ) : (
          `#${reward.orderCode}`
        )}
      </p>
    );
  }

  return dateStr ? (
    <p className="text-xs font-medium text-slate-500">Valable jusqu&apos;au {dateStr}</p>
  ) : null;
};

const GamificationRewardsList = ({
  rewards = [],
  summary = null,
  activeOfferId = null,
  onActivateReward,
}) => {
  const counts = summary || {
    activeCount: rewards.filter((r) => r.status === "active").length,
    usedCount: rewards.filter((r) => r.status === "used").length,
    expiredCount: rewards.filter((r) => r.status === "expired").length,
  };

  return (
    <div data-testid="gamification-rewards-list" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bebas-neue text-2xl text-slate-900">Mes cadeaux gagnés</h2>
        <div className="flex flex-wrap gap-2 text-xs font-bold">
          <span className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-amber-900">
            {counts.activeCount} actif(s)
          </span>
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-slate-700">
            {counts.usedCount} utilisé(s)
          </span>
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-slate-500">
            {counts.expiredCount} expiré(s)
          </span>
        </div>
      </div>

      {rewards.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">
          Aucun cadeau gagné pour le moment. Tournez la roue !
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {rewards.map((reward) => {
            const st = STATUS_STYLE_MAP[reward.status] || STATUS_STYLE_MAP.expired;
            const isSelected = Boolean(
              activeOfferId && String(activeOfferId) === String(reward.offerId),
            );
            const dateStr = reward.validUntil
              ? new Date(reward.validUntil).toLocaleDateString("fr-CA")
              : "";

            return (
              <div
                key={reward._id}
                data-testid={`reward-card-${reward._id}`}
                className="flex flex-col justify-between rounded-2xl border border-[#ECE5D9] bg-white p-4 shadow-sm"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700">
                      {reward.source === "raffle" ? "Tirage au sort" : "Roue Courteau"}
                    </span>
                    <span
                      data-testid={`reward-status-${reward.status}`}
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${st.cls}`}
                    >
                      {st.label}
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {stripRewardLabelSuffix(stripTaxMention(reward.title))}
                  </h3>
                  {Boolean(stripRewardLabelSuffix(stripTaxMention(reward.body))) && (
                    <p className="text-xs text-slate-600">
                      {stripRewardLabelSuffix(stripTaxMention(reward.body))}
                    </p>
                  )}
                  <RewardUsageMeta reward={reward} dateStr={dateStr} />
                </div>

                {reward.status === "active" && (
                  <button
                    type="button"
                    data-testid={`reward-activate-btn-${reward._id}`}
                    onClick={() => onActivateReward(reward)}
                    className={`mt-3 w-full cursor-pointer rounded-xl py-2 text-xs font-extrabold transition ${
                      isSelected
                        ? "bg-slate-900 text-pr"
                        : "bg-pr text-black hover:brightness-95"
                    }`}
                  >
                    {isSelected ? "Actif au panier ✓" : "Activer pour ma commande"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default GamificationRewardsList;
