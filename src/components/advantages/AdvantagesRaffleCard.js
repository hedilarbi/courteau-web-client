"use client";
import React from "react";
import {
  FaCalendarAlt,
  FaCheckCircle,
  FaTicketAlt,
  FaTrophy,
} from "react-icons/fa";
import {
  computeRaffleUserProgress,
  formatRaffleDateTime,
  resolveRafflePrizeMeta,
} from "@/domain/gamification/raffleDetailPolicy";

const AdvantagesRaffleCard = ({ raffle, onSelect }) => {
  if (!raffle) return null;

  const progress = computeRaffleUserProgress(raffle);
  const prizeMeta = resolveRafflePrizeMeta(raffle);
  const endParts = formatRaffleDateTime(raffle.drawnAt || raffle.endsAt);

  return (
    <button
      type="button"
      data-testid={`advantages-raffle-card-${raffle._id}`}
      onClick={() => onSelect(raffle)}
      className={`group w-full cursor-pointer rounded-2xl border-2 p-4 text-left transition hover:-translate-y-0.5 ${
        progress.isAdmitted
          ? "border-emerald-400 bg-emerald-950 text-white"
          : "border-[#F7A600] bg-[#151513] text-white"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-pr/20 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-pr">
          <FaTicketAlt size={11} /> Grand tirage au sort
        </span>
        {progress.isAdmitted ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-200">
            <FaCheckCircle size={11} /> Vous participez ({progress.ticketsCount}
            )
          </span>
        ) : (
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
            Avancement : {progress.percent} %
          </span>
        )}
      </div>

      <div className="mt-3 flex items-center gap-3.5">
        {prizeMeta.imageUri ? (
          <img
            src={prizeMeta.imageUri}
            alt={prizeMeta.title}
            className="h-14 w-14 shrink-0 rounded-xl border border-white/15 object-cover"
          />
        ) : (
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-pr text-black">
            <FaTrophy size={22} />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-bebas-neue text-2xl tracking-wide text-white">
            {raffle.name}
          </h3>
          <p className="truncate text-xs font-bold text-pr">
            À gagner : {prizeMeta.title}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-white/75">
            <FaCalendarAlt size={10} />
            {progress.isAdmitted
              ? `Résultats le ${endParts.date} à ${endParts.time}`
              : `Clôture le ${endParts.date} à ${endParts.time}`}
          </p>
        </div>
        <span className="shrink-0 rounded-xl bg-pr px-3 py-1.5 text-xs font-extrabold text-black group-hover:brightness-95">
          Détails →
        </span>
      </div>

      {!progress.isAdmitted && (
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full rounded-full bg-pr transition-all"
            style={{ width: `${progress.percent}%` }}
          />
        </div>
      )}
    </button>
  );
};

export default AdvantagesRaffleCard;
