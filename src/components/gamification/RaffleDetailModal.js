"use client";
import React from "react";
import Link from "next/link";
import {
  FaCalendarAlt,
  FaCheckCircle,
  FaClock,
  FaGift,
  FaTicketAlt,
  FaTrophy,
} from "react-icons/fa";
import { MdClose } from "react-icons/md";
import {
  buildRaffleRules,
  computeRaffleUserProgress,
  formatRaffleDateTime,
  resolveRafflePrizeMeta,
} from "@/domain/gamification/raffleDetailPolicy";
import { resolveRaffleStatusBadge } from "@/domain/gamification/gamificationClientPolicy";

const RaffleDetailModal = ({ raffle, isLoggedIn, onClose }) => {
  if (!raffle) return null;

  const progress = computeRaffleUserProgress(raffle);
  const prizeMeta = resolveRafflePrizeMeta(raffle);
  const rules = buildRaffleRules(raffle);
  const endParts = formatRaffleDateTime(raffle.drawnAt || raffle.endsAt);
  const statusBadge = resolveRaffleStatusBadge(raffle.status);

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="raffle-detail-title"
        data-testid="raffle-detail-modal"
        className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-[#FFFDF9] shadow-2xl font-inter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#ECE5D9] bg-[#151513] px-5 py-4 text-white">
          <div className="min-w-0 pr-3">
            <span
              className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${statusBadge.badgeClass}`}
            >
              {statusBadge.label}
            </span>
            <h2
              id="raffle-detail-title"
              className="mt-1 truncate text-lg font-extrabold"
            >
              {raffle.name}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Fermer"
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/75 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <MdClose size={22} />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {progress.isAdmitted ? (
            <div
              data-testid="raffle-admitted-banner"
              className="rounded-2xl border-2 border-emerald-400 bg-emerald-950 p-4 text-white shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 text-emerald-300">
                  <FaCheckCircle size={18} />
                  <span className="text-xs font-extrabold uppercase tracking-wider">
                    Vous participez déjà !
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-xs font-extrabold text-emerald-200">
                  <FaTicketAlt size={11} />
                  {progress.ticketsCount} ticket
                  {progress.ticketsCount > 1 ? "s" : ""}
                </span>
              </div>
              <p className="mt-2 text-sm text-emerald-50">
                Votre participation est confirmée pour ce tirage au sort.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-emerald-100">
                <span className="inline-flex items-center gap-1.5">
                  <FaCalendarAlt size={12} /> Résultats le {endParts.date}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <FaClock size={12} /> à {endParts.time}
                </span>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-[#F7A600]/40 bg-[#1A1714] p-4 text-white">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-amber-300">Votre avancement</span>
                <span className="text-pr">{progress.percent} %</span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-pr transition-all"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
              <p className="mt-2.5 text-xs text-white/80">
                {!isLoggedIn
                  ? "Connectez-vous pour suivre votre avancement et cumuler des tickets."
                  : progress.ruleType === "cumulative_spend"
                    ? `Il vous reste ${progress.remainingAmount.toFixed(2)} $ d'achats pour valider votre participation.`
                    : progress.ruleType === "orders_count"
                      ? `Passez encore ${progress.remainingOrders} commande(s) confirmée(s) pour participer.`
                      : "Passez une commande admissible avant la clôture pour obtenir votre ticket."}
              </p>
              <p className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold text-amber-200">
                <FaCalendarAlt size={11} /> Clôture &amp; résultats :{" "}
                {endParts.date} à {endParts.time}
              </p>
            </div>
          )}

          <div className="flex items-center gap-3 rounded-2xl border border-[#ECE5D9] bg-white p-4">
            {prizeMeta.imageUri ? (
              <img
                src={prizeMeta.imageUri}
                alt={prizeMeta.title}
                className="h-16 w-16 shrink-0 rounded-xl object-cover border border-[#ECE5D9]"
              />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <FaTrophy size={24} />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700">
                Cadeau à gagner · {prizeMeta.winnersCount} vainqueur
                {prizeMeta.winnersCount > 1 ? "s" : ""}
              </p>
              <h3 className="text-base font-extrabold text-slate-900">
                {prizeMeta.title}
              </h3>
              {prizeMeta.detail && (
                <p className="text-xs text-slate-600">{prizeMeta.detail}</p>
              )}
              {prizeMeta.validityDays && (
                <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
                  Valable {prizeMeta.validityDays} jours après attribution
                </p>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-[#ECE5D9] bg-white p-4">
            <h3 className="mb-2 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-700">
              <FaGift className="text-amber-600" size={13} /> Règles de
              participation
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-700">
              {rules.map((ruleText) => (
                <li key={ruleText} className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-pr" />
                  <span>{ruleText}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex gap-2.5 border-t border-[#ECE5D9] bg-white px-5 py-3.5">
          {!progress.isAdmitted && (
            <Link
              href={isLoggedIn ? "/menu" : "/connexion"}
              onClick={onClose}
              className="flex-1 rounded-xl bg-pr py-2.5 text-center text-xs font-extrabold text-black hover:brightness-95"
            >
              {isLoggedIn
                ? "Commander pour participer"
                : "Se connecter pour participer"}
            </Link>
          )}
          <button
            type="button"
            onClick={onClose}
            className={`cursor-pointer rounded-xl border border-slate-300 px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 ${
              progress.isAdmitted
                ? "w-full bg-slate-900 text-white border-slate-900 hover:bg-slate-800"
                : ""
            }`}
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};

export default RaffleDetailModal;
