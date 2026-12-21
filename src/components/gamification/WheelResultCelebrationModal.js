"use client";
import React, { useEffect } from "react";
import { IoGiftSharp, IoSparklesSharp, IoTrophySharp } from "react-icons/io5";
import { MdClose } from "react-icons/md";

const WIN_SPARKLES = [
  { tx: "-68px", ty: "-54px", rot: "-24deg", size: 7, color: "#F7A600", delay: "40ms" },
  { tx: "68px", ty: "-54px", rot: "28deg", size: 7, color: "#F7A600", delay: "70ms" },
  { tx: "-84px", ty: "4px", rot: "-45deg", size: 6, color: "#FDE68A", delay: "90ms" },
  { tx: "84px", ty: "6px", rot: "45deg", size: 6, color: "#FDE68A", delay: "60ms" },
  { tx: "-58px", ty: "56px", rot: "-18deg", size: 6, color: "#F7A600", delay: "110ms" },
  { tx: "60px", ty: "54px", rot: "20deg", size: 6, color: "#1A1714", delay: "120ms" },
  { tx: "-18px", ty: "-76px", rot: "12deg", size: 5, color: "#FDE68A", delay: "80ms" },
  { tx: "20px", ty: "-74px", rot: "-14deg", size: 5, color: "#F7A600", delay: "100ms" },
];

const JACKPOT_EXTRA_SPARKLES = [
  { tx: "-102px", ty: "-34px", rot: "-60deg", size: 8, color: "#FFFDF9", delay: "50ms" },
  { tx: "104px", ty: "-32px", rot: "62deg", size: 8, color: "#FFFDF9", delay: "80ms" },
  { tx: "-96px", ty: "42px", rot: "35deg", size: 7, color: "#F7A600", delay: "130ms" },
  { tx: "96px", ty: "44px", rot: "-35deg", size: 7, color: "#FDE68A", delay: "140ms" },
  { tx: "0px", ty: "-92px", rot: "0deg", size: 8, color: "#F7A600", delay: "30ms" },
  { tx: "-44px", ty: "-86px", rot: "-22deg", size: 6, color: "#FFFDF9", delay: "110ms" },
  { tx: "46px", ty: "-84px", rot: "22deg", size: 6, color: "#FDE68A", delay: "150ms" },
  { tx: "0px", ty: "76px", rot: "45deg", size: 6, color: "#F7A600", delay: "160ms" },
];

const TIER_CONFIG = {
  jackpot: {
    cardClass: "border-2 border-[#F7A600] bg-[#151513] text-[#FFFDF9]",
    closeBtnClass: "text-slate-400 hover:bg-white/10 hover:text-white",
    eyebrowClass: "text-[#F7A600]",
    title: "JACKPOT !",
    titleClass: "text-white",
    subtitle: "Félicitations, vous avez décroché le cadeau le plus rare !",
    subtitleClass: "text-amber-100/85",
    prizeBoxClass: "border border-[#F7A600]/45 bg-[#F7A600]/12 text-[#FDE68A]",
    emblemClass: "bg-[#F7A600] text-[#151513]",
    primaryBtnClass: "bg-[#F7A600] text-[#151513] hover:brightness-105",
    secondaryBtnClass: "border border-white/20 text-slate-200 hover:bg-white/10",
  },
  win: {
    cardClass: "border border-[#F7A600]/70 bg-[#FFFDF9] text-[#1A1714]",
    closeBtnClass: "text-slate-400 hover:bg-slate-100 hover:text-slate-800",
    eyebrowClass: "text-[#A27000]",
    title: "Félicitations !",
    titleClass: "text-[#1A1714]",
    subtitle: "Vous avez gagné",
    subtitleClass: "text-slate-600",
    prizeBoxClass: "border border-[#F7A600]/40 bg-amber-50 text-amber-950",
    emblemClass: "bg-[#F7A600] text-[#151513]",
    primaryBtnClass: "bg-[#1A1714] text-white hover:bg-black",
    secondaryBtnClass: "border border-slate-200 text-slate-700 hover:bg-slate-50",
  },
  none: {
    cardClass: "border border-slate-200 bg-white text-slate-900",
    closeBtnClass: "text-slate-400 hover:bg-slate-100 hover:text-slate-800",
    eyebrowClass: "text-slate-500",
    title: "Pas de chance cette fois !",
    titleClass: "text-slate-900",
    subtitle: "Retentez votre chance au prochain tour.",
    subtitleClass: "text-slate-600",
    prizeBoxClass: "border border-slate-200 bg-slate-50 text-slate-700",
    emblemClass: "bg-slate-100 text-slate-500",
    primaryBtnClass: "bg-slate-900 text-white hover:bg-black",
    secondaryBtnClass: "",
  },
};

const CelebrationSparkles = ({ tier }) => {
  if (tier === "none") return null;
  const particles =
    tier === "jackpot" ? [...WIN_SPARKLES, ...JACKPOT_EXTRA_SPARKLES] : WIN_SPARKLES;
  return (
    <div
      data-testid="wheel-celebration-particles"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible"
    >
      <span className="wheel-halo-ring absolute h-16 w-16 rounded-full border-2 border-[#F7A600]" />
      {tier === "jackpot" && (
        <span
          className="wheel-halo-ring absolute h-20 w-20 rounded-full border border-[#FDE68A]"
          style={{ animationDelay: "180ms" }}
        />
      )}
      {particles.map((item, idx) => (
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
  );
};

const CelebrationHeader = ({ tier, cfg }) => {
  const isJackpot = tier === "jackpot";
  return (
    <>
      <div className="relative mx-auto mb-3 mt-1 flex h-16 w-16 items-center justify-center">
        <CelebrationSparkles tier={tier} />
        <div
          className={`wheel-emblem-pop relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl shadow-sm ${cfg.emblemClass}`}
        >
          {isJackpot ? (
            <IoTrophySharp size={28} aria-hidden="true" />
          ) : (
            <IoGiftSharp size={26} aria-hidden="true" />
          )}
        </div>
      </div>
      {isJackpot ? (
        <p
          data-testid="wheel-celebration-jackpot-badge"
          className="inline-flex items-center gap-1 rounded-full bg-[#F7A600]/20 px-3 py-1 text-[11px] font-extrabold tracking-widest text-[#F7A600]"
        >
          <IoSparklesSharp size={12} aria-hidden="true" /> ★ JACKPOT · LOT LE PLUS RARE
        </p>
      ) : (
        <p className={`text-[11px] font-extrabold uppercase tracking-[0.16em] ${cfg.eyebrowClass}`}>
          Roue de la fortune
        </p>
      )}
      <h3 className={`mt-2 font-bebas-neue text-3xl tracking-wide ${cfg.titleClass}`}>
        {cfg.title}
      </h3>
      <p className={`mt-1 text-xs font-medium ${cfg.subtitleClass}`}>{cfg.subtitle}</p>
    </>
  );
};

const CelebrationActions = ({ isWin, cfg, onClose, onViewRewards }) => (
  <div className="mt-5 flex flex-col gap-2">
    {isWin && (
      <button
        type="button"
        data-testid="wheel-celebration-view-rewards"
        onClick={onViewRewards}
        className={`w-full cursor-pointer rounded-xl py-2.5 text-sm font-extrabold transition ${cfg.primaryBtnClass}`}
      >
        Voir mes gains
      </button>
    )}
    <button
      type="button"
      data-testid="wheel-celebration-continue"
      onClick={onClose}
      className={`w-full cursor-pointer rounded-xl ${
        isWin ? `py-2 text-xs font-bold ${cfg.secondaryBtnClass}` : `py-2.5 text-sm font-bold ${cfg.primaryBtnClass}`
      } transition`}
    >
      Continuer
    </button>
  </div>
);

const WheelResultCelebrationModal = ({ spinResult, celebrationTier, onClose, onViewRewards }) => {
  useEffect(() => {
    if (!spinResult) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [spinResult, onClose]);

  if (!spinResult) return null;
  const tier = celebrationTier?.tier || "win";
  const cfg = TIER_CONFIG[tier] || TIER_CONFIG.win;
  const summary = spinResult.prizeSummary || spinResult.slice?.label;

  return (
    <div
      data-testid="wheel-result-modal"
      data-celebration-tier={tier}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 px-4 backdrop-blur-xs"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`wheel-modal-in relative w-full max-w-sm overflow-hidden rounded-3xl p-6 text-center shadow-2xl ${cfg.cardClass}`}
        onClick={(e) => e.stopPropagation()}
      >
        {tier === "jackpot" && (
          <div
            aria-hidden="true"
            className="wheel-jackpot-shimmer pointer-events-none absolute -top-10 left-0 h-56 w-20 bg-gradient-to-r from-transparent via-[#F7A600]/20 to-transparent"
          />
        )}
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          data-testid="wheel-celebration-close"
          className={`absolute right-3.5 top-3.5 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition ${cfg.closeBtnClass}`}
        >
          <MdClose size={20} />
        </button>
        <CelebrationHeader tier={tier} cfg={cfg} />
        <div className={`mt-3 rounded-xl px-4 py-3 text-base font-extrabold ${cfg.prizeBoxClass}`}>
          {summary}
        </div>
        <CelebrationActions
          isWin={tier !== "none"}
          cfg={cfg}
          onClose={onClose}
          onViewRewards={onViewRewards}
        />
      </div>
    </div>
  );
};

export default WheelResultCelebrationModal;
