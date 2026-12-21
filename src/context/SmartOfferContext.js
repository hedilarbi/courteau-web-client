"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import { useUser } from "./UserContext";
import {
  getActiveOffer,
  getActiveOffersList,
  getLastExpiredOffer,
  logOfferEvent,
} from "@/services/PersonalizedOffersServices";
import {
  resolveSelectedOffer,
  shouldAutoOpenSmartOfferModal,
} from "@/domain/gamification/gamificationRewardPolicy";

const SmartOfferContext = createContext(null);
const DISABLED_OFFER_KEY = "web_disabledOfferId";
const SELECTED_OFFER_KEY = "web_selectedOfferId";
const CHOSEN_BENEFIT_KEY = "web_chosenBenefitKey";

const readStorageKey = (key) => {
  try {
    return localStorage.getItem(key) || null;
  } catch (_) {
    return null;
  }
};

const writeStorageKey = (key, value) => {
  try {
    if (value) localStorage.setItem(key, String(value));
    else localStorage.removeItem(key);
  } catch (_) {}
};

export function SmartOfferProvider({ children }) {
  const { user } = useUser();
  const [smartOffer, setSmartOfferState] = useState(null);
  const [availableOffers, setAvailableOffers] = useState([]);
  const [selectedOfferId, setSelectedOfferId] = useState(null);
  // Offre expirée : reste affichée ("Offre expirée") tant qu'aucune nouvelle offre n'est active.
  const [expiredOffer, setExpiredOffer] = useState(null);
  // Désactivation manuelle (checkout) liée à UNE offre : survit aux changements de page et
  // aux rechargements, mais ne s'applique jamais à une nouvelle offre.
  const [disabledOfferId, setDisabledOfferId] = useState(null);
  // Avantage choisi dans le panier (ADR 0016 du serveur : un seul avantage au choix par commande).
  const [chosenBenefitKey, setChosenBenefitKey] = useState(null);
  const [showSmartOfferModal, setShowSmartOfferModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const shownOfferIdRef = useRef(null);
  const selectedOfferIdRef = useRef(null);

  useEffect(() => {
    setDisabledOfferId(readStorageKey(DISABLED_OFFER_KEY));
    setChosenBenefitKey(readStorageKey(CHOSEN_BENEFIT_KEY));
    const storedSelected = readStorageKey(SELECTED_OFFER_KEY);
    setSelectedOfferId(storedSelected);
    selectedOfferIdRef.current = storedSelected;
  }, []);

  const openModalOnce = (offerId) => {
    if (shownOfferIdRef.current === String(offerId)) return;
    shownOfferIdRef.current = String(offerId);
    setShowSmartOfferModal(true);
  };

  // silent : rafraîchissement en arrière-plan (retour sur l'onglet / l'accueil), sans état de chargement.
  const fetchSmartOffer = useCallback(async (userId, { silent = false } = {}) => {
    if (!userId) return;
    if (!silent) setLoading(true);
    try {
      const listRes = await getActiveOffersList(userId);
      let offers = [];
      let defaultOffer = null;
      if (listRes.status && listRes.data) {
        offers = Array.isArray(listRes.data.offers) ? listRes.data.offers : [];
        defaultOffer = listRes.data.defaultOffer || null;
      } else if (listRes.httpStatus === 404) {
        const res = await getActiveOffer(userId);
        defaultOffer = res.status && res.data?._id ? res.data : null;
        offers = defaultOffer ? [defaultOffer] : [];
      }

      setAvailableOffers(offers);
      const chosen = resolveSelectedOffer({
        offers,
        preferredOfferId: selectedOfferIdRef.current,
        fallbackOffer: defaultOffer,
      });
      const stillValid =
        chosen && (!chosen.validUntil || new Date(chosen.validUntil).getTime() > Date.now());

      if (stillValid) {
        if (
          selectedOfferIdRef.current &&
          !offers.some((o) => String(o?._id) === String(selectedOfferIdRef.current))
        ) {
          selectedOfferIdRef.current = null;
          setSelectedOfferId(null);
          writeStorageKey(SELECTED_OFFER_KEY, null);
        }
        setSmartOfferState(chosen);
        setExpiredOffer(null);
        if (shownOfferIdRef.current !== String(chosen._id)) {
          logOfferEvent(chosen._id, userId, "viewed").catch(() => {});
        }
        if (shouldAutoOpenSmartOfferModal(chosen)) {
          openModalOnce(chosen._id);
        }
        return;
      }

      setSmartOfferState(null);
      const lastExpired = chosen || (await getLastExpiredOffer(userId))?.data;
      setExpiredOffer(lastExpired?._id ? lastExpired : null);
      if (lastExpired?._id) openModalOnce(lastExpired._id);
    } catch (_) {
      if (!silent) {
        setSmartOfferState(null);
        setAvailableOffers([]);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const userId = user?._id || user?.id;
    if (userId) {
      fetchSmartOffer(userId);
    } else {
      setSmartOfferState(null);
      setAvailableOffers([]);
      setExpiredOffer(null);
    }
  }, [user?._id, user?.id, fetchSmartOffer]);

  const pathname = usePathname();
  const lastSilentRefreshRef = useRef(0);
  const silentRefresh = useCallback(() => {
    const userId = user?._id || user?.id;
    if (!userId) return;
    if (Date.now() - lastSilentRefreshRef.current < 10000) return;
    lastSilentRefreshRef.current = Date.now();
    fetchSmartOffer(userId, { silent: true });
  }, [user?._id, user?.id, fetchSmartOffer]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") silentRefresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [silentRefresh]);

  const previousPathnameRef = useRef(pathname);
  useEffect(() => {
    const previous = previousPathnameRef.current;
    previousPathnameRef.current = pathname;
    if (
      ["/", "/checkout", "/gamification"].includes(pathname) &&
      previous !== pathname
    ) {
      silentRefresh();
    }
  }, [pathname, silentRefresh]);

  useEffect(() => {
    if (!smartOffer?.validUntil) return undefined;
    const remaining = new Date(smartOffer.validUntil).getTime() - Date.now();
    const expire = () => {
      setExpiredOffer(smartOffer);
      setSmartOfferState(null);
    };
    if (remaining <= 0) {
      expire();
      return undefined;
    }
    const timer = setTimeout(expire, Math.min(remaining, 2147483000));
    return () => clearTimeout(timer);
  }, [smartOffer]);

  const smartOfferManuallyDisabled = Boolean(
    smartOffer?._id && disabledOfferId === String(smartOffer._id)
  );

  const selectSmartOffer = useCallback((offer) => {
    if (!offer?._id) return;
    const idStr = String(offer._id);
    selectedOfferIdRef.current = idStr;
    setSelectedOfferId(idStr);
    writeStorageKey(SELECTED_OFFER_KEY, idStr);
    setDisabledOfferId(null);
    writeStorageKey(DISABLED_OFFER_KEY, null);
    setSmartOfferState(offer);
    setAvailableOffers((prev) =>
      prev.some((o) => String(o?._id) === idStr) ? prev : [offer, ...prev],
    );
  }, []);

  const deactivateSmartOffer = useCallback(() => {
    if (!smartOffer?._id) return;
    setDisabledOfferId(String(smartOffer._id));
    writeStorageKey(DISABLED_OFFER_KEY, String(smartOffer._id));
  }, [smartOffer?._id]);

  const activateSmartOffer = useCallback(() => {
    setDisabledOfferId(null);
    writeStorageKey(DISABLED_OFFER_KEY, null);
  }, []);

  const chooseBenefit = useCallback((key) => {
    const normalized = key ? String(key) : null;
    setChosenBenefitKey(normalized);
    writeStorageKey(CHOSEN_BENEFIT_KEY, normalized);
  }, []);

  const clearSmartOffer = useCallback(() => {
    setSmartOfferState(null);
    setAvailableOffers([]);
    setExpiredOffer(null);
    shownOfferIdRef.current = null;
    selectedOfferIdRef.current = null;
    setSelectedOfferId(null);
    setDisabledOfferId(null);
    writeStorageKey(DISABLED_OFFER_KEY, null);
    writeStorageKey(SELECTED_OFFER_KEY, null);
    setChosenBenefitKey(null);
    writeStorageKey(CHOSEN_BENEFIT_KEY, null);
  }, []);

  return (
    <SmartOfferContext.Provider
      value={{
        smartOffer,
        availableOffers,
        selectedOfferId,
        expiredOffer,
        smartOfferActivated: Boolean(smartOffer) && !smartOfferManuallyDisabled,
        smartOfferAvailable: Boolean(smartOffer),
        smartOfferManuallyDisabled,
        showSmartOfferModal,
        setShowSmartOfferModal,
        loading,
        selectSmartOffer,
        activateSmartOffer,
        deactivateSmartOffer,
        clearSmartOffer,
        chosenBenefitKey,
        chooseBenefit,
        refetchSmartOffer: (options) =>
          fetchSmartOffer(user?._id || user?.id, options),
      }}
    >
      {children}
    </SmartOfferContext.Provider>
  );
}

export function useSmartOffer() {
  const ctx = useContext(SmartOfferContext);
  if (!ctx) throw new Error("useSmartOffer must be used within SmartOfferProvider");
  return ctx;
}
