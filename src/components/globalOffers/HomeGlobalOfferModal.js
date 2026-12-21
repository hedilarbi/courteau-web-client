"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FiGift } from "react-icons/fi";
import { MdClose } from "react-icons/md";
import { getPublicGlobalOffers } from "@/services/GlobalOffersServices";
import { useHomeModalsQueue } from "@/context/HomeModalsQueueContext";

const SESSION_KEY_PREFIX = "courteau_global_offer_modal_seen_";

const readSessionSeen = (key) => {
  try {
    return window.sessionStorage.getItem(key) === "1";
  } catch {
    return false;
  }
};

const writeSessionSeen = (key) => {
  try {
    window.sessionStorage.setItem(key, "1");
  } catch {
    // Ignore storage errors
  }
};

const resolveGiftNames = (offer) => {
  const items = Array.isArray(offer?.freeItems) ? offer.freeItems : [];
  if (items.length === 0) return "";
  return items
    .map((entry) => entry?.item?.name || entry?.name || "")
    .filter(Boolean)
    .join(", ");
};

export default function HomeGlobalOfferModal() {
  const router = useRouter();
  const { activeModalType, registerCandidate, markDismissed } =
    useHomeModalsQueue();
  const [offer, setOffer] = useState(null);

  useEffect(() => {
    let active = true;
    const loadOffer = async () => {
      try {
        const res = await getPublicGlobalOffers();
        if (!active || !res?.status || !Array.isArray(res.data)) return;
        const candidate = res.data.find((entry) => entry && entry.isActive !== false);
        if (!candidate) return;
        const offerId = String(candidate._id || candidate.id || "");
        if (!offerId || readSessionSeen(`${SESSION_KEY_PREFIX}${offerId}`)) {
          return;
        }
        setOffer(candidate);
        registerCandidate("global_offer", true);
      } catch {
        // Non-blocking promotional announcement
      }
    };
    loadOffer();
    return () => {
      active = false;
    };
  }, [registerCandidate]);

  const dismiss = useCallback(() => {
    const offerId = String(offer?._id || offer?.id || "");
    if (offerId) writeSessionSeen(`${SESSION_KEY_PREFIX}${offerId}`);
    registerCandidate("global_offer", false);
    markDismissed("global_offer");
  }, [markDismissed, offer, registerCandidate]);

  const handleOrder = () => {
    dismiss();
    router.push("/menu");
  };

  if (activeModalType !== "global_offer" || !offer) return null;

  const threshold = Math.max(0, Number(offer.minOrderSubtotal) || 0);
  const giftNames = resolveGiftNames(offer);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="home-global-offer-modal-title"
      data-testid="home-global-offer-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      onClick={dismiss}
    >
      <div
        className="relative w-full max-w-md overflow-hidden rounded-3xl border-2 border-pr bg-[#fffdf9] p-6 text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={dismiss}
          aria-label="Fermer"
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-[#ece5d9] bg-white text-[#1a1714]"
        >
          <MdClose size={18} />
        </button>

        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-pr text-[#1a1714]">
          <FiGift size={24} />
        </div>

        <p className="font-bebas-neue text-xs tracking-[2px] text-[#a27000]">
          OFFRE POUR TOUS
        </p>
        <h2
          id="home-global-offer-modal-title"
          className="mt-1 font-bebas-neue text-3xl leading-tight text-[#1a1714]"
        >
          {threshold > 0
            ? `Atteignez ${threshold} $ · Cadeau offert !`
            : offer.name || "Cadeau offert sur votre commande !"}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#6e6659]">
          {giftNames
            ? `Atteignez ${threshold} $ d'achat et on vous offre : ${giftNames}.`
            : offer.description ||
              "Profitez de ce cadeau directement dans votre panier."}
        </p>

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={handleOrder}
            className="w-full rounded-xl bg-pr px-5 py-3 font-bebas-neue text-xl tracking-wider text-[#1a1714] transition hover:brightness-95"
          >
            Commander maintenant
          </button>
          <button
            type="button"
            onClick={dismiss}
            className="w-full rounded-xl border border-[#e5ddcf] px-5 py-2.5 text-sm font-semibold text-[#6e6659] hover:bg-[#f5efe3]"
          >
            Plus tard
          </button>
        </div>
      </div>
    </div>
  );
}
