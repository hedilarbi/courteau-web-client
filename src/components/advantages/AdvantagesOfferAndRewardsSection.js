"use client";
import React from "react";
import Link from "next/link";
import { AiFillStar, AiOutlineClockCircle } from "react-icons/ai";
import { FaCrown, FaTicketAlt } from "react-icons/fa";
import useOfferCountdown from "@/hooks/useOfferCountdown";
import {
  getOfferDetailText,
  getOfferHeadline,
} from "@/utils/smartOfferDisplay";

export const AdvantagesSmartOfferDarkCard = ({ smartOffer }) => {
  const countdown = useOfferCountdown(smartOffer?.validUntil);
  if (!smartOffer || countdown.expired) return null;

  const headline = getOfferHeadline(smartOffer);

  return (
    <div
      data-testid="advantages-smart-offer-card"
      className="rounded-2xl border-2 border-[#F7A600] bg-[#151513] p-5 text-white shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-pr">
          <AiFillStar size={13} /> Offre personnalisée active
        </span>
        {countdown.label && (
          <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-0.5 text-[11px] font-extrabold text-white">
            <AiOutlineClockCircle size={12} /> Expire dans {countdown.label}
          </span>
        )}
      </div>

      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
        {headline.value && (
          <span className="font-bebas-neue text-5xl leading-none text-pr">
            {headline.value}
          </span>
        )}
        <span className="text-sm font-bold text-white/90">
          {headline.pitch}
        </span>
      </div>
      <p className="mt-1.5 text-xs text-white/75">
        {getOfferDetailText(smartOffer)}
      </p>
      <div className="mt-4">
        <Link
          href="/menu"
          className="inline-block rounded-xl bg-pr px-4 py-2 text-xs font-extrabold text-black hover:brightness-95"
        >
          Utiliser dans ma commande →
        </Link>
      </div>
    </div>
  );
};

export const AdvantagesBundlesAndClubSection = ({
  bundles,
  isClubActive,
  isLoggedIn,
}) => (
  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
    <div className="rounded-2xl border border-[#ECE5D9] bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-bebas-neue text-2xl text-slate-900">
          <FaTicketAlt className="text-amber-600" size={16} /> Mes bundles
          actifs
        </h2>
        <Link
          href="/bundles"
          className="text-xs font-extrabold text-amber-700 hover:underline"
        >
          Catalogue →
        </Link>
      </div>
      {bundles.length === 0 ? (
        <p className="mt-2 text-xs text-slate-500">
          {isLoggedIn
            ? "Aucun crédit bundle actif actuellement."
            : "Connectez-vous pour retrouver vos carnets prépayés."}
        </p>
      ) : (
        <div className="mt-3 space-y-2.5">
          {bundles.slice(0, 3).map((b) => {
            const items = Array.isArray(b.remainingItems)
              ? b.remainingItems
              : [];
            return (
              <Link
                key={b._id}
                href="/profil/mes-bundles"
                className="block rounded-xl border border-amber-200 bg-amber-50/50 p-3 hover:border-pr"
              >
                <p className="text-sm font-extrabold text-slate-900">
                  {b.bundleName || b.bundle?.name || "Carnet Bundle"}
                </p>
                <div className="mt-1 flex flex-wrap gap-2 text-xs text-slate-600">
                  {items.map((it, i) => (
                    <span key={`${it.item?._id || i}`}>
                      {it.remaining} disponible(s) ·{" "}
                      {it.item?.name || "Article"}
                    </span>
                  ))}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>

    <Link
      href="/abonnement"
      className={`flex flex-col justify-between rounded-2xl border-2 p-5 transition hover:-translate-y-0.5 ${
        isClubActive
          ? "border-emerald-400 bg-emerald-950 text-white"
          : "border-[#151513] bg-[#151513] text-white"
      }`}
    >
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-pr/20 px-2.5 py-0.5 text-[11px] font-extrabold text-pr">
          <FaCrown size={11} /> Club Courteau
        </span>
        <h2 className="mt-2 font-bebas-neue text-3xl text-white">
          {isClubActive
            ? "Abonnement Club Actif"
            : "Rejoindre le Club Courteau"}
        </h2>
        <p className="mt-1 text-xs text-white/80">
          {isClubActive
            ? "Votre rabais membre est actif sur toutes vos commandes admissibles."
            : "Des offres exclusives, des articles gratuits et des rabais membres toute l'année."}
        </p>
      </div>
      <span className="mt-4 inline-block self-start rounded-xl bg-pr px-4 py-2 text-xs font-extrabold text-black">
        {isClubActive ? "Gérer mon abonnement →" : "Découvrir le Club →"}
      </span>
    </Link>
  </div>
);
