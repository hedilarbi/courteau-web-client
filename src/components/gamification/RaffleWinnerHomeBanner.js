"use client";
import React from "react";
import Link from "next/link";
import { IoArrowForward, IoTrophySharp } from "react-icons/io5";

const RaffleWinnerHomeBanner = ({ raffle, prizeSummary, ctaHref }) => {
  if (!raffle) return null;

  return (
    <section
      aria-label="Annonce gagnant du tirage"
      className="mx-auto max-w-[1440px] px-5 pt-6 md:px-14"
    >
      <div
        data-testid="home-raffle-winner-banner"
        className="flex flex-col items-start justify-between gap-4 rounded-2xl border-2 border-[#F7A600] bg-[#151513] p-5 text-[#FFFDF9] shadow-[0_14px_30px_rgba(0,0,0,0.22)] md:flex-row md:items-center md:px-8"
      >
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F7A600] text-[#151513]">
            <IoTrophySharp size={24} aria-hidden="true" />
          </div>
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#F7A600]">
              Félicitations · Gagnant du tirage
            </p>
            <h2 className="mt-1 font-bebas-neue text-2xl leading-tight tracking-wide text-white md:text-3xl">
              Vous avez remporté « {raffle.name} » !
            </h2>
            {prizeSummary && (
              <p className="mt-1 text-sm font-semibold text-[#FDE68A]">
                Lot gagné : {prizeSummary}
              </p>
            )}
          </div>
        </div>

        <Link
          href={ctaHref}
          data-testid="home-raffle-winner-cta"
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#F7A600] px-5 py-3 text-sm font-extrabold text-[#151513] transition hover:brightness-105"
        >
          Voir mon cadeau <IoArrowForward size={16} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
};

export default RaffleWinnerHomeBanner;
