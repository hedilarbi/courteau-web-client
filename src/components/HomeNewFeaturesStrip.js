"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { IoGiftSharp, IoSparklesSharp, IoTicketSharp } from "react-icons/io5";
import { getPublicBundles } from "@/services/BundlesServices";
import {
  getPublicRaffles,
  getPublicWheels,
} from "@/services/GamificationServices";
import { getPublicGlobalOffers } from "@/services/GlobalOffersServices";

const HomeNewFeaturesStrip = () => {
  const [bundlesCount, setBundlesCount] = useState(0);
  const [gamesCount, setGamesCount] = useState(0);
  const [globalOffer, setGlobalOffer] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const [bRes, wRes, rRes, gRes] = await Promise.all([
        getPublicBundles(),
        getPublicWheels(),
        getPublicRaffles(),
        getPublicGlobalOffers(),
      ]);
      if (!active) return;
      if (bRes.status && Array.isArray(bRes.data))
        setBundlesCount(bRes.data.length);
      const wLen =
        wRes.status && Array.isArray(wRes.data) ? wRes.data.length : 0;
      const rLen =
        rRes.status && Array.isArray(rRes.data) ? rRes.data.length : 0;
      setGamesCount(wLen + rLen);
      if (gRes.status && Array.isArray(gRes.data) && gRes.data.length > 0) {
        setGlobalOffer(gRes.data[0]);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (!bundlesCount && !gamesCount && !globalOffer) return null;

  return (
    <section
      aria-label="Nouveautés Courteau"
      className="mx-auto max-w-[1440px] px-5 pt-6 md:px-14"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {bundlesCount > 0 && (
          <Link
            href="/bundles"
            className="flex items-center gap-3 rounded-2xl border border-[#ece5d9] bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-pr"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <IoTicketSharp size={22} />
            </div>
            <div>
              <p className="text-sm font-extrabold text-[#1a1714]">
                Carnets Bundles ({bundlesCount})
              </p>
              <p className="text-xs text-[#6e6659]">
                Achetez à l&apos;avance et payez vos articles par crédit.
              </p>
            </div>
          </Link>
        )}

        {gamesCount > 0 && (
          <Link
            href="/gamification"
            className="flex items-center gap-3 rounded-2xl border border-[#ece5d9] bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-pr"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
              <IoGiftSharp size={22} />
            </div>
            <div>
              <p className="text-sm font-extrabold text-[#1a1714]">
                Roues &amp; Tirages ({gamesCount})
              </p>
              <p className="text-xs text-[#6e6659]">
                Tentez votre chance pour gagner rabais et articles offerts.
              </p>
            </div>
          </Link>
        )}

        {globalOffer && (
          <Link
            href="/menu"
            className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 shadow-sm transition hover:-translate-y-0.5"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <IoSparklesSharp size={22} />
            </div>
            <div>
              <p className="text-sm font-extrabold text-emerald-950">
                {Array.isArray(globalOffer.freeItems) &&
                globalOffer.freeItems.length > 1
                  ? `Article au choix offert (${globalOffer.freeItems.length} choix) dès ${Number(
                      globalOffer.minOrderSubtotal || 0,
                    ).toFixed(2)} $`
                  : `${globalOffer.freeItem?.name || "Cadeau offert"} dès ${Number(
                      globalOffer.minOrderSubtotal || 0,
                    ).toFixed(2)} $`}
              </p>
              <p className="text-xs text-emerald-800">
                Débloqué directement dans votre panier (après rabais).
              </p>
            </div>
          </Link>
        )}
      </div>
    </section>
  );
};

export default HomeNewFeaturesStrip;
