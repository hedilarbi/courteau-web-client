"use client";
import React, { useEffect } from "react";
import Link from "next/link";
import { IoClose, IoSparklesSharp, IoTrophySharp } from "react-icons/io5";

const RAFFLE_SPARKLES = [
  { tx: "-44px", ty: "-34px", rot: "-20deg", size: 6, color: "#F7A600", delay: "40ms" },
  { tx: "46px", ty: "-34px", rot: "20deg", size: 6, color: "#F7A600", delay: "70ms" },
  { tx: "-56px", ty: "6px", rot: "-40deg", size: 5, color: "#FDE68A", delay: "90ms" },
  { tx: "56px", ty: "8px", rot: "40deg", size: 5, color: "#FDE68A", delay: "60ms" },
  { tx: "-34px", ty: "42px", rot: "-15deg", size: 5, color: "#F7A600", delay: "110ms" },
  { tx: "36px", ty: "40px", rot: "15deg", size: 5, color: "#FFFDF9", delay: "120ms" },
  { tx: "-10px", ty: "-50px", rot: "10deg", size: 4, color: "#FDE68A", delay: "80ms" },
  { tx: "12px", ty: "-48px", rot: "-10deg", size: 4, color: "#F7A600", delay: "100ms" },
];

const RaffleWinnerCelebrationModal = ({
  raffle,
  prizeSummary,
  prizeAnnouncement,
  ctaHref,
  onClose,
}) => {
  const headline = prizeAnnouncement?.headline || prizeSummary || "";
  const subtitle = prizeAnnouncement?.subtitle || "";
  const description = prizeAnnouncement?.description || "";
  useEffect(() => {
    if (!raffle) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [raffle, onClose]);

  if (!raffle) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 px-4 backdrop-blur-xs"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="raffle-winner-modal-title"
        data-testid="raffle-winner-celebration-modal"
        className="wheel-modal-in relative w-full max-w-md rounded-3xl border-2 border-[#F7A600] bg-[#151513] p-6 text-[#FFFDF9] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          data-testid="raffle-winner-modal-close"
          className="absolute right-4 top-4 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-slate-400 transition hover:bg-white/10 hover:text-white"
        >
          <IoClose size={22} aria-hidden="true" />
        </button>

        <div className="relative mb-4 inline-flex h-14 w-14 items-center justify-center">
          <div
            data-testid="raffle-celebration-particles"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <span className="wheel-halo-ring absolute h-14 w-14 rounded-full border-2 border-[#F7A600]" />
            {RAFFLE_SPARKLES.map((item, idx) => (
              <span
                key={idx}
                className="wheel-spark-burst absolute rounded-xs"
                style={{
                  width: `${item.size}px`,
                  height: `${item.size}px`,
                  backgroundColor: item.color,
                  animationDelay: item.delay,
                  "--tx": item.tx,
                  "--ty": item.ty,
                  "--rot": item.rot,
                }}
              />
            ))}
          </div>
          <div className="wheel-emblem-pop relative z-10 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F7A600] text-[#151513]">
            <IoTrophySharp size={28} aria-hidden="true" />
          </div>
        </div>

        <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.18em] text-[#F7A600]">
          <IoSparklesSharp size={13} aria-hidden="true" /> Tirage au sort · Gagnant
        </p>

        <h2
          id="raffle-winner-modal-title"
          className="mt-2 font-bebas-neue text-4xl leading-none tracking-wide text-white"
        >
          Félicitations !
        </h2>

        <p className="mt-3 text-sm leading-relaxed text-slate-200">
          Vous avez remporté le tirage{" "}
          <strong className="text-white">« {raffle.name} »</strong>.
        </p>

        {headline && (
          <div
            data-testid="raffle-winner-prize-box"
            className="mt-3 rounded-xl border border-[#F7A600]/40 bg-[#F7A600]/10 px-4 py-3"
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#F7A600]">
              Votre cadeau remporté
            </p>
            <p className="mt-0.5 text-base font-extrabold text-white">{headline}</p>
            {subtitle && (
              <p className="mt-0.5 text-xs font-semibold text-[#FDE68A]">{subtitle}</p>
            )}
            {description && (
              <p className="mt-1 text-xs text-slate-300">{description}</p>
            )}
          </div>
        )}

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <Link
            href={ctaHref}
            onClick={onClose}
            data-testid="raffle-winner-modal-cta"
            className="flex flex-1 items-center justify-center rounded-xl bg-[#F7A600] px-4 py-3 text-sm font-extrabold text-[#151513] transition hover:brightness-105"
          >
            Découvrir mon cadeau
          </Link>
          <button
            type="button"
            onClick={onClose}
            data-testid="raffle-winner-modal-later"
            className="cursor-pointer rounded-xl border border-white/20 px-4 py-3 text-sm font-bold text-slate-200 transition hover:bg-white/10"
          >
            Plus tard
          </button>
        </div>
      </div>
    </div>
  );
};

export default RaffleWinnerCelebrationModal;
