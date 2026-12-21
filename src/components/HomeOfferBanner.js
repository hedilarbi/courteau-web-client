"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  AiFillStar,
  AiOutlineArrowRight,
  AiOutlineClockCircle,
  AiOutlineCloseCircle,
} from "react-icons/ai";
import { useUser } from "@/context/UserContext";
import { useSmartOffer } from "@/context/SmartOfferContext";
import { logOfferEvent } from "@/services/PersonalizedOffersServices";
import useOfferCountdown from "@/hooks/useOfferCountdown";
import { getOfferDetailText, getOfferHeadline } from "@/utils/smartOfferDisplay";

export default function HomeOfferBanner() {
  const { user } = useUser();
  const { smartOffer, expiredOffer } = useSmartOffer();
  const router = useRouter();
  const displayedOffer = smartOffer || expiredOffer;
  const countdown = useOfferCountdown(smartOffer?.validUntil);
  if (!displayedOffer) return null;

  const isExpired = !smartOffer || countdown.expired;
  const headline = getOfferHeadline(displayedOffer);
  const detailText = getOfferDetailText(displayedOffer);

  const handleClick = () => {
    const userId = user?._id || user?.id;
    if (!isExpired && userId && smartOffer?._id) {
      logOfferEvent(smartOffer._id, userId, "clicked").catch(() => {});
    }
    router.push("/avantages");
  };

  return (
    <section className="mx-auto mb-8 max-w-[1440px] px-5 md:px-14">
      <button
        type="button"
        data-testid="home-offer-banner"
        onClick={handleClick}
        className={`flex w-full cursor-pointer items-center justify-between gap-4 rounded-2xl border-2 px-5 py-4 text-left shadow-md transition hover:-translate-y-0.5 md:px-7 ${
          isExpired
            ? "border-slate-300 bg-[#2A2621] text-white/80"
            : "border-[#F7A600] bg-[#151513] text-white"
        }`}
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-bebas-neue text-xs tracking-[2px] text-pr">
              <AiFillStar size={11} /> OFFRE PERSONNALISÉE
            </span>
            {isExpired ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                <AiOutlineCloseCircle size={12} /> EXPIRÉE
              </span>
            ) : (
              countdown.label && (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                  <AiOutlineClockCircle size={12} /> EXPIRE DANS{" "}
                  {countdown.label.toUpperCase()}
                </span>
              )
            )}
          </div>

          <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            {headline.value && (
              <span className="font-bebas-neue text-4xl leading-none text-pr md:text-5xl">
                {headline.value}
              </span>
            )}
            <span className="truncate font-bebas-neue text-xl leading-tight text-white md:text-2xl">
              {headline.pitch}
            </span>
          </div>
          {detailText && (
            <p
              data-testid="home-offer-banner-detail"
              className={`mt-1 text-xs leading-snug md:text-sm ${
                isExpired ? "text-white/60" : "text-[#e5ddcf]"
              }`}
            >
              {detailText}
            </p>
          )}
        </div>

        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pr text-black"
        >
          <AiOutlineArrowRight size={18} />
        </span>
      </button>
    </section>
  );
}
