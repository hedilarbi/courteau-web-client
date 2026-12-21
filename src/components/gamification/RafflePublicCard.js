"use client";
import React from "react";
import { FaTrophy } from "react-icons/fa";
import {
  formatRaffleRuleLabel,
  resolveRaffleStatusBadge,
} from "@/domain/gamification/gamificationClientPolicy";

const formatDateShort = (val) => {
  if (!val) return "—";
  const d = new Date(val);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("fr-CA", { dateStyle: "medium" });
};

const RafflePublicCard = ({ raffle, onSelect }) => {
  const badge = resolveRaffleStatusBadge(raffle.status);
  const entry = raffle.myProgress || raffle.myEntry;
  const pct = Math.min(100, Math.max(0, Number(entry?.progressPercent || 0)));

  return (
    <div
      data-testid={`raffle-card-${raffle._id}`}
      className="flex flex-col justify-between rounded-2xl border border-[#ECE5D9] bg-white p-5 shadow-sm transition hover:border-pr"
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              {raffle.name}
            </h2>
            <p className="text-xs text-slate-500">
              Du {formatDateShort(raffle.startsAt)} au{" "}
              {formatDateShort(raffle.endsAt)}
            </p>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badge.badgeClass}`}
          >
            {badge.label}
          </span>
        </div>

        {raffle.isWinner && (
          <div className="mt-3 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-extrabold text-emerald-800">
            Félicitations ! Vous avez remporté ce tirage — votre lot est dans «
            Mes gains ».
          </div>
        )}

        {raffle.description && (
          <p className="mt-2 text-xs text-slate-600">{raffle.description}</p>
        )}

        <div className="mt-3 space-y-1.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
          <p>
            <span className="font-bold">À gagner :</span>{" "}
            {raffle.prize?.title || "Cadeau Courteau"} ({raffle.winnersCount}{" "}
            vainqueur
            {raffle.winnersCount > 1 ? "s" : ""})
          </p>
          <p>
            <span className="font-bold">Condition :</span>{" "}
            {formatRaffleRuleLabel(raffle.entryRule)}
          </p>
        </div>

        {entry && (
          <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs">
            <div className="flex items-center justify-between font-bold text-slate-800">
              <span>
                {entry.isQualified
                  ? `✓ Qualifié (${entry.ticketsCount} ticket${entry.ticketsCount > 1 ? "s" : ""})`
                  : "Votre progression"}
              </span>
              <span>{pct}%</span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-amber-200">
              <div
                className="h-full rounded-full bg-pr transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {raffle.status === "drawn" && raffle.winners?.length > 0 && (
        <div className="mt-4 border-t border-slate-100 pt-3">
          <p className="flex items-center gap-1.5 text-xs font-extrabold text-indigo-700">
            <FaTrophy size={12} /> Gagnants annoncés :
          </p>
          <ul className="mt-1 space-y-0.5 text-xs text-slate-700">
            {raffle.winners.map((w, idx) => (
              <li
                key={`${w.userDisplayName}-${idx}`}
                className={
                  w.isCurrentUser ? "font-extrabold text-emerald-700" : ""
                }
              >
                • {w.userDisplayName}
                {w.isCurrentUser ? " (Vous)" : ""}
              </li>
            ))}
          </ul>
        </div>
      )}

      {onSelect && (
        <button
          type="button"
          data-testid={`raffle-detail-btn-${raffle._id}`}
          onClick={() => onSelect(raffle)}
          className="mt-4 w-full cursor-pointer rounded-xl border border-slate-900 bg-slate-900 py-2 text-xs font-extrabold text-white transition hover:bg-black"
        >
          Voir les détails &amp; règles →
        </button>
      )}
    </div>
  );
};

export default RafflePublicCard;
