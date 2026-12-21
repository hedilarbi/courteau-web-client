"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@/context/UserContext";
import { useSmartOffer } from "@/context/SmartOfferContext";
import {
  useBasket,
  useSelectBasket,
  useSelectBasketItems,
  useSelectBasketOffers,
  useSelectBasketTotal,
  useSelectMissingGiftWarningDismissedOfferId,
} from "@/context/BasketContext";

import { getClosestRestaurant, hasValidCoords } from "@/utils/locationHandlers";
import { getScheduleValidationError } from "@/utils/dateHandlers";
import {
  getBasketItemsExcludedFromOffer,
  getDiscountExclusionsText,
  isGlobalDiscountOffer,
  isSmartOfferThresholdReachedWithoutEligibleItems,
  NOTHING_ELIGIBLE_MESSAGE,
  smartOfferReplacesOtherDiscounts,
  getSmartOfferGiftStatus,
  isSmartOfferGiftMissing,
  MISSING_GIFT_MESSAGE,
  MISSING_GIFT_TITLE,
} from "@/utils/smartOfferHandlers";
import { getOfferSourceHeading } from "@/utils/smartOfferDisplay";
import { shouldClearSmartOfferAfterOrder } from "@/domain/gamification/gamificationRewardPolicy";
import { getSubscriptionConfig } from "@/services/SubscriptionServices";
import { checkRestaurantOrderAvailability } from "@/services/FoodServices";
import toast from "react-hot-toast";
import PaymentSuccessTick from "./PaymentSuccessTick";
import {
  calculatePromoDiscountAmountForPromo,
  calculatePromoEligibleSubtotalForBasket,
  isAlreadyFreeBasketItem,
  roundMoney,
  toSafeNumber,
} from "@/utils/promoCodeHelpers";
import {
  calculateCheckoutTotals,
  calculateDiscountedSubtotal,
  calculateSmartOfferDiscount,
  calculateTipAmount,
  getCashbackThresholdBase,
  getEffectiveDeliveryFee,
  isSmartOfferApplicable,
  isUserSubscriptionActive,
} from "@/utils/checkoutPricing";
import WarningBanner from "./WarningBanner";
import OrderTypeBlock from "./OrderTypeBlock";
import AddressesBlock from "./AddressesBlock";
import ScheduleBlock from "./ScheduleBlock";
import PromoCodeBlock from "./PromoCodeBlock";
import CheckoutBundleCreditsPanel from "./bundles/CheckoutBundleCreditsPanel";
import CheckoutGlobalOfferBanner from "./globalOffers/CheckoutGlobalOfferBanner";
import { promoCodeExcludesSmartOffer } from "@/domain/cart/discountExclusivityPolicy";
import {
  BENEFIT_CHOICE_KINDS,
  hasChosenFreeItemLine,
  isChosenFreeItemLine,
  isGiftOfferType,
} from "@/domain/cart/orderBenefitChoicePolicy";
import TipsBlock, { DEFAULT_CHECKOUT_TIP_PERCENT } from "./TipsBlock";
import ResumeBlock from "./ResumeBlock";
import ProcessPaiement from "./ProcessPaiement";
import MenuItemModal from "./MenuItemModal";
import SmartOfferGiftAddedModal from "./SmartOfferGiftAddedModal";
import { useAutoAddSmartOfferGift } from "@/hooks/useAutoAddSmartOfferGift";

const SUBSCRIPTION_DISCOUNT_PERCENT = 15;
const BIRTHDAY_TIMEZONE = "America/Toronto";

const buildOrderAvailabilityErrorMessage = (availabilityData = {}) => {
  if (availabilityData?.message) {
    return availabilityData.message;
  }

  const unavailableItems = Array.isArray(availabilityData?.unavailableItems)
    ? availabilityData.unavailableItems
    : [];
  const unavailableOffers = Array.isArray(availabilityData?.unavailableOffers)
    ? availabilityData.unavailableOffers
    : [];
  const unavailableToppings = Array.isArray(
    availabilityData?.unavailableToppings,
  )
    ? availabilityData.unavailableToppings
    : [];
  const parts = [];

  if (unavailableItems.length > 0) {
    parts.push(
      `Articles indisponibles: ${unavailableItems
        .map((item) => item?.name)
        .filter(Boolean)
        .join(", ")}`,
    );
  }

  if (unavailableOffers.length > 0) {
    parts.push(
      `Offres indisponibles: ${unavailableOffers
        .map((offer) => offer?.name)
        .filter(Boolean)
        .join(", ")}`,
    );
  }

  if (unavailableToppings.length > 0) {
    parts.push(
      `Personnalisations indisponibles: ${unavailableToppings
        .map((t) => t?.name)
        .filter(Boolean)
        .join(", ")}`,
    );
  }

  if (!parts.length) {
    return "Certains articles de votre panier ne sont plus disponibles pour cette succursale.";
  }

  return parts.join(" | ");
};

const getCurrentDateParts = (timezone = BIRTHDAY_TIMEZONE) => {
  try {
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    const parts = formatter.formatToParts(new Date());
    return {
      year: Number(parts.find((part) => part.type === "year")?.value || 0),
      month: String(parts.find((part) => part.type === "month")?.value || ""),
      day: String(parts.find((part) => part.type === "day")?.value || ""),
    };
  } catch (error) {
    const now = new Date();
    return {
      year: now.getUTCFullYear(),
      month: String(now.getUTCMonth() + 1).padStart(2, "0"),
      day: String(now.getUTCDate()).padStart(2, "0"),
    };
  }
};

const getBirthUtcParts = (value) => {
  const birthDate = new Date(value);
  if (Number.isNaN(birthDate.getTime())) {
    return { month: "", day: "" };
  }

  return {
    month: String(birthDate.getUTCMonth() + 1).padStart(2, "0"),
    day: String(birthDate.getUTCDate()).padStart(2, "0"),
  };
};

const getMonthCycleKey = (date = new Date()) => {
  const target = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(target.getTime())) {
    const now = new Date();
    return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(
      2,
      "0",
    )}`;
  }

  return `${target.getUTCFullYear()}-${String(
    target.getUTCMonth() + 1,
  ).padStart(2, "0")}`;
};

const getExpectedSubscriptionCycleKey = (user, fallbackDate = new Date()) => {
  const periodStart = user?.subscriptionCurrentPeriodStart
    ? new Date(user.subscriptionCurrentPeriodStart)
    : null;

  if (periodStart instanceof Date && !Number.isNaN(periodStart.getTime())) {
    return `period-${periodStart.toISOString()}`;
  }

  return getMonthCycleKey(fallbackDate);
};

const CheckoutContent = ({ restaurantsSettings }) => {
  const { user, loading } = useUser();
  const {
    addToBasket,
    removeFromBasket,
    dismissMissingGiftWarningForOffer,
    applyBundleCreditToItem,
    removeBundleCreditFromItem,
    removeAllGlobalOfferGifts,
  } = useBasket();
  const dismissedGiftOfferId = useSelectMissingGiftWarningDismissedOfferId();
  const basket = useSelectBasket();
  const basketItems = useSelectBasketItems();
  const basketOffers = useSelectBasketOffers();
  const subTotal = useSelectBasketTotal();
  const router = useRouter();
  const {
    smartOffer,
    smartOfferActivated,
    deactivateSmartOffer,
    chooseBenefit,
    clearSmartOffer,
    refetchSmartOffer,
  } = useSmartOffer();
  const [instructions, setInstructions] = useState("");
  // Choix proposé quand le client désactive une offre alors qu'un cadeau est au panier.

  const [tips, setTips] = useState("");
  const [selectedTip, setSelectedTip] = useState(DEFAULT_CHECKOUT_TIP_PERCENT);
  const [scheduleOption, setScheduleOption] = useState("now");
  const [scheduledDateTime, setScheduledDateTime] = useState(null);
  const [scheduleError, setScheduleError] = useState("");
  const [deliveryMode, setDeliveryMode] = useState("delivery");
  const [paymentMethod, setPaymentMethod] = useState("card");
  const [promoCodeData, setPromoCodeData] = useState(null);
  const [promoCodeIsValid, setPromoCodeIsValid] = useState(false);
  const [promoCodeError, setPromoCodeError] = useState(null);
  const [isBasketAvailable, setIsBasketAvailable] = useState(true);
  const [basketErrorMessage, setBasketErrorMessage] = useState("");
  const [selectedRestaurant, setSelectedRestaurant] = useState(
    restaurantsSettings && restaurantsSettings.length > 0
      ? restaurantsSettings[0]
      : null,
  );
  const [address, setAddress] = useState({});
  const [canOrder, setCanOrder] = useState(true);
  const [total, setTotal] = useState(0);
  const [tvq, setTvq] = useState(0);
  const [tps, setTps] = useState(0);
  const [referralDiscountApplied, setReferralDiscountApplied] = useState(0);
  const [subTotalWithDiscount, setSubTotalWithDiscount] = useState(
    roundMoney(subTotal, 0),
  );
  const [tipAmount, setTipAmount] = useState(0);
  const [subscriptionConfig, setSubscriptionConfig] = useState(null);
  const [isSubscriptionConfigLoaded, setIsSubscriptionConfigLoaded] =
    useState(false);
  const [showSubscriptionItemModal, setShowSubscriptionItemModal] =
    useState(false);
  const [showBirthdayItemModal, setShowBirthdayItemModal] = useState(false);
  const [showSmartOfferItemModal, setShowSmartOfferItemModal] = useState(false);
  const [smartOfferItemChoice, setSmartOfferItemChoice] = useState(null);
  const [showUpdateRestaurantModal, setShowUpdateRestaurantModal] =
    useState(false);
  const [isSuccessRedirecting, setIsSuccessRedirecting] = useState(() => {
    if (typeof window === "undefined") return false;
    return (
      window.sessionStorage.getItem("checkout_success_redirecting") === "1"
    );
  });

  const isScheduledOrder = scheduleOption === "later";
  const isAddressValid =
    deliveryMode !== "delivery" || !!String(address?.address || "").trim();

  const subscriptionActive = isUserSubscriptionActive(user);
  // Droit à la remise 1re commande, avant le choix de l'avantage (voir firstOrderDiscountAllowed).
  const firstOrderDiscountEligible = !user?.firstOrderDiscountApplied;
  const promoCodeAllowed = true;
  const promoCodeApplied = Boolean(
    promoCodeAllowed && promoCodeIsValid && promoCodeData,
  );
  // Un seul rabais par commande : le code promo écarte une offre rabais, jamais une offre cadeau.
  const promoBlocksSmartOffer =
    promoCodeApplied && promoCodeExcludesSmartOffer(smartOffer);
  const smartOfferSelectedForOrder = Boolean(
    smartOfferActivated && smartOffer && !promoBlocksSmartOffer,
  );
  const smartOfferEffectiveThreshold = toSafeNumber(
    smartOffer?.offerType === "deferred_cashback"
      ? smartOffer?.deferredThreshold || smartOffer?.bonusThreshold
      : smartOffer?.offerType === "mystery_gift"
        ? smartOffer?.mysteryThreshold || smartOffer?.bonusThreshold
        : smartOffer?.bonusThreshold,
    0,
  );
  // Cadeau (free_item / buy_one_get_one) : même règle que l'app — seuil atteint ET, pour un
  // « 1 acheté = 1 offert », article déclencheur présent au panier.
  // Cashback (étape 1) : seuil sur le sous-total APRÈS la remise 1re commande / abonnement.
  const cashbackThresholdBase = getCashbackThresholdBase({
    subTotal,
    firstOrderDiscountAllowed: firstOrderDiscountEligible,
    subscriptionActive,
    promoCodeApplied,
  });
  const smartOfferThresholdReached =
    smartOffer?.offerType === "deferred_cashback"
      ? cashbackThresholdBase >= smartOfferEffectiveThreshold
      : ["free_item", "buy_one_get_one"].includes(smartOffer?.offerType)
        ? getSmartOfferGiftStatus({
            smartOffer,
            basketItems,
            basketSubtotal: toSafeNumber(subTotal, 0),
          }).unlocked
        : toSafeNumber(subTotal, 0) >= smartOfferEffectiveThreshold;
  // Frais de livraison sans l'offre (abonné : déjà gratuite) : une offre de livraison gratuite
  // ne s'applique que s'ils sont payants.
  const deliveryFeeWithoutOffer =
    deliveryMode === "delivery" && !subscriptionActive
      ? toSafeNumber(selectedRestaurant?.settings?.delivery_fee, 0)
      : 0;
  const isSmartOfferApplicableForOrder = (selected) =>
    isSmartOfferApplicable({
      selected,
      smartOffer,
      basketItems,
      subTotal,
      deliveryMode,
      deliveryFeeWithoutOffer,
      cashbackThresholdBase,
      clubDiscountPercent: subscriptionActive ? SUBSCRIPTION_DISCOUNT_PERCENT : 0,
    });
  const smartOfferAppliedToOrder = isSmartOfferApplicableForOrder(
    smartOfferSelectedForOrder,
  );
  // Un article gratuit au choix (ligne offerte ou offre cadeau appliquée) remplace la remise
  // 1re commande ; le rabais Club, lui, reste (ADR 0016 du serveur).
  const firstOrderDiscountAllowed =
    firstOrderDiscountEligible &&
    !hasChosenFreeItemLine(basketItems) &&
    !(smartOfferAppliedToOrder && isGiftOfferType(smartOffer?.offerType));
  // Avantage au choix actif (offre ou article offert) : le code promo l'écartera (ADR 0016).
  const activeChosenFreeItemLine = basketItems.find(isChosenFreeItemLine) || null;
  const activeChosenBenefit =
    smartOfferSelectedForOrder || activeChosenFreeItemLine
      ? {
          label: String(
            (smartOfferSelectedForOrder &&
              (smartOffer?.notificationBody || smartOffer?.notificationTitle)) ||
              activeChosenFreeItemLine?.name ||
              "",
          ),
          hasGift: Boolean(activeChosenFreeItemLine),
        }
      : null;
  // L'étape 1 du cashback ne remplace pas la remise 1re commande / abonnement.
  const smartOfferReplacesDiscounts =
    smartOfferAppliedToOrder && smartOfferReplacesOtherDiscounts(smartOffer);
  // Ce qui, dans CE panier, n'est pas remisé : articles des catégories exclues et, pour un rabais
  // global, les offres (combos). + la remarque générale de l'offre (même texte que l'app).
  const showDiscountExclusions =
    smartOfferActivated &&
    smartOffer &&
    !promoBlocksSmartOffer &&
    smartOffer.offerType !== "deferred_cashback";
  const discountExclusionsText = showDiscountExclusions
    ? getDiscountExclusionsText(smartOffer)
    : "";
  const excludedBasketItemNames = showDiscountExclusions
    ? [
        ...new Set(
          [
            ...getBasketItemsExcludedFromOffer(basketItems, smartOffer).map(
              (item) => item.name,
            ),
            ...(isGlobalDiscountOffer(smartOffer)
              ? (basketOffers || []).map((offer) => offer.name)
              : []),
          ].filter(Boolean),
        ),
      ]
    : [];

  // Garde-fou avant paiement : cadeau débloqué mais pas ajouté au panier.
  const [showMissingGiftDialog, setShowMissingGiftDialog] = useState(false);
  const giftWarningAcknowledgedRef = useRef(false);
  const pendingPayActionRef = useRef(null);
  const currentSmartOfferId = String(smartOffer?._id || "");
  const giftWarningAlreadyDismissed = Boolean(
    currentSmartOfferId && dismissedGiftOfferId === currentSmartOfferId,
  );
  const beforePay = (action) => {
    const giftMissing =
      smartOfferActivated &&
      !promoBlocksSmartOffer &&
      isSmartOfferGiftMissing({
        smartOffer,
        basketItems,
        basketSubtotal: toSafeNumber(subTotal, 0),
      });
    if (
      !giftMissing ||
      giftWarningAcknowledgedRef.current ||
      giftWarningAlreadyDismissed
    ) {
      return true;
    }
    pendingPayActionRef.current = action || null;
    setShowMissingGiftDialog(true);
    return false;
  };
  const closeGiftWarning = () => {
    pendingPayActionRef.current = null;
    setShowMissingGiftDialog(false);
  };
  const addGiftFromWarning = () => {
    closeGiftWarning();
    router.push("/menu/cadeaux");
  };
  const continueWithoutGift = () => {
    giftWarningAcknowledgedRef.current = true;
    if (currentSmartOfferId) {
      dismissMissingGiftWarningForOffer(currentSmartOfferId);
    }
    const action = pendingPayActionRef.current;
    closeGiftWarning();
    // Apple Pay ne peut pas être relancé par programme : le client reclique (sans nouvel avertissement).
    if (action) action();
  };

  const shouldApplyFirstOrderDiscount =
    firstOrderDiscountAllowed &&
    !promoCodeApplied &&
    !smartOfferReplacesDiscounts;
  const currentCycleKey = getExpectedSubscriptionCycleKey(user, new Date());
  const userCycleKey = String(user?.subscriptionFreeItemCycleKey || "").trim();
  const subscriptionFreeItemUsedCount =
    userCycleKey === currentCycleKey
      ? toSafeNumber(user?.subscriptionFreeItemUsedCount, 0)
      : 0;
  const subscriptionFreeItemRemaining = Math.max(
    0,
    1 - subscriptionFreeItemUsedCount,
  );

  const configuredSubscriptionFreeItemId = String(
    subscriptionConfig?.freeItem?.menuItemId || "",
  ).trim();
  const configuredSubscriptionFreeItemName = String(
    subscriptionConfig?.freeItem?.menuItemName || "",
  ).trim();
  const configuredBirthdayFreeItemId = String(
    subscriptionConfig?.birthdayFreeItem?.menuItemId || "",
  ).trim();
  const configuredBirthdayFreeItemName = String(
    subscriptionConfig?.birthdayFreeItem?.menuItemName || "",
  ).trim();
  const birthdayBenefitsSummary =
    user?.birthdayBenefits && typeof user.birthdayBenefits === "object"
      ? user.birthdayBenefits
      : {};
  const fallbackCanClaimBirthdayFreeItem = useMemo(() => {
    if (!user?.date_of_birth) return false;

    const nowParts = getCurrentDateParts(BIRTHDAY_TIMEZONE);
    const birthParts = getBirthUtcParts(user.date_of_birth);
    if (!birthParts.month || !birthParts.day) return false;

    const isBirthdayToday =
      birthParts.month === nowParts.month && birthParts.day === nowParts.day;
    if (!isBirthdayToday) return false;

    const currentCycleYear = Number(nowParts.year || 0);
    const storedCycleYear = Number(user?.birthdayFreeItemCycleYear || 0);
    const rawUsedCount = Number(user?.birthdayFreeItemUsedCount || 0);
    const usedCount =
      Number.isFinite(rawUsedCount) && storedCycleYear === currentCycleYear
        ? rawUsedCount
        : 0;

    return Math.max(0, 1 - usedCount) > 0;
  }, [
    user?.birthdayFreeItemCycleYear,
    user?.birthdayFreeItemUsedCount,
    user?.date_of_birth,
  ]);
  const canUseBirthdayFreeItem =
    Boolean(
      birthdayBenefitsSummary?.canClaimFreeItem ||
      fallbackCanClaimBirthdayFreeItem,
    ) && Boolean(configuredBirthdayFreeItemId);

  const canUseMonthlyFreeItem =
    subscriptionActive &&
    subscriptionFreeItemRemaining > 0 &&
    Boolean(configuredSubscriptionFreeItemId);
  const shouldApplySubscriptionDiscount =
    subscriptionActive &&
    !shouldApplyFirstOrderDiscount &&
    !promoCodeApplied &&
    !smartOfferReplacesDiscounts;

  const smartOfferFreeItemOptions = useMemo(() => {
    const configuredItems = Array.isArray(smartOffer?.freeItems)
      ? smartOffer.freeItems
      : [];
    const options = configuredItems
      .map((entry) => ({
        id: String(entry?.item?._id || entry?.item || "").trim(),
        name: entry?.item?.name || "Article offert",
        size: String(entry?.size || "").trim(),
      }))
      .filter((entry) => entry.id);

    if (options.length > 0) return options;
    const legacyId = String(
      smartOffer?.freeItem?._id || smartOffer?.freeItem || "",
    ).trim();
    return legacyId
      ? [
          {
            id: legacyId,
            name: smartOffer?.freeItem?.name || "Article offert",
            size: "",
          },
        ]
      : [];
  }, [smartOffer?.freeItem, smartOffer?.freeItems]);
  const selectedSmartOfferFreeItem =
    basketItems.find((item) => item.isSmartOfferFreeItem) || null;

  const selectedFreeItem =
    basketItems.find((item) => item.isSubscriptionFreeItem) || null;
  const selectedBirthdayFreeItem =
    basketItems.find((item) => item.isBirthdayFreeItem) || null;
  const shouldShowBirthdayFreeItemSection =
    Boolean(configuredBirthdayFreeItemId) &&
    (canUseBirthdayFreeItem || Boolean(selectedBirthdayFreeItem));
  const selectedFreeItemCustomizationAmount = roundMoney(
    (selectedFreeItem?.customization || []).reduce(
      (sum, customization) => sum + toSafeNumber(customization?.price, 0),
      0,
    ),
    0,
  );
  const selectedFreeItemExtraPrice = roundMoney(
    selectedFreeItem?.subscriptionFreeItemExtraPrice ??
      selectedFreeItem?.price ??
      selectedFreeItemCustomizationAmount,
    0,
  );
  const selectedFreeItemOriginalPrice = roundMoney(
    selectedFreeItem?.originalPrice ??
      selectedFreeItem?.basePrice ??
      selectedFreeItem?.price ??
      selectedFreeItemCustomizationAmount,
    0,
  );
  const selectedFreeItemBasePrice = roundMoney(
    Math.max(0, selectedFreeItemOriginalPrice - selectedFreeItemExtraPrice),
    0,
  );
  const selectedBirthdayFreeItemCustomizationAmount = roundMoney(
    (selectedBirthdayFreeItem?.customization || []).reduce(
      (sum, customization) => sum + toSafeNumber(customization?.price, 0),
      0,
    ),
    0,
  );
  const selectedBirthdayFreeItemExtraPrice = roundMoney(
    selectedBirthdayFreeItem?.birthdayFreeItemExtraPrice ??
      selectedBirthdayFreeItem?.price ??
      selectedBirthdayFreeItemCustomizationAmount,
    0,
  );
  const selectedBirthdayFreeItemOriginalPrice = roundMoney(
    selectedBirthdayFreeItem?.originalPrice ??
      selectedBirthdayFreeItem?.basePrice ??
      selectedBirthdayFreeItem?.price ??
      selectedBirthdayFreeItemCustomizationAmount,
    0,
  );
  const selectedBirthdayFreeItemBasePrice = roundMoney(
    Math.max(
      0,
      selectedBirthdayFreeItemOriginalPrice -
        selectedBirthdayFreeItemExtraPrice,
    ),
    0,
  );
  const shouldApplyFreeItemDiscount =
    canUseMonthlyFreeItem &&
    Boolean(selectedFreeItem) &&
    selectedFreeItemBasePrice > 0;
  const shouldApplyBirthdayFreeItem =
    canUseBirthdayFreeItem && Boolean(selectedBirthdayFreeItem);
  const shouldApplyBirthdayFreeItemDiscount =
    shouldApplyBirthdayFreeItem && selectedBirthdayFreeItemBasePrice > 0;

  const restaurantDeliveryFee = toSafeNumber(
    selectedRestaurant?.settings?.delivery_fee,
    0,
  );
  const effectiveDeliveryFee = getEffectiveDeliveryFee({
    deliveryMode,
    subscriptionActive,
    smartOfferAppliedToOrder,
    smartOffer,
    subTotal,
    restaurantDeliveryFee,
  });
  const submittedDeliveryFee =
    smartOfferAppliedToOrder && smartOffer?.offerType === "free_delivery"
      ? restaurantDeliveryFee
      : effectiveDeliveryFee;

  const subscriptionScenarioSubtotal = roundMoney(
    Math.max(0, subTotal * ((100 - SUBSCRIPTION_DISCOUNT_PERCENT) / 100)),
    0,
  );
  const potentialSubscriptionDiscountSavings = roundMoney(
    Math.max(0, subTotalWithDiscount - subscriptionScenarioSubtotal),
    0,
  );
  const potentialSubscriptionDeliverySavings =
    deliveryMode === "delivery" ? roundMoney(restaurantDeliveryFee, 0) : 0;
  const potentialSubscriptionSavings = subscriptionActive
    ? 0
    : roundMoney(
        potentialSubscriptionDiscountSavings +
          potentialSubscriptionDeliverySavings,
        0,
      );

  const subscriptionDiscountAmount = shouldApplySubscriptionDiscount
    ? roundMoney(subTotal * (SUBSCRIPTION_DISCOUNT_PERCENT / 100), 0)
    : 0;
  const promoEligibleSubtotal = useMemo(() => {
    return calculatePromoEligibleSubtotalForBasket({
      basketItems,
      basketOffers,
      subTotal,
      promoCode: promoCodeAllowed ? promoCodeData : null,
    });
  }, [basketOffers, basketItems, promoCodeAllowed, promoCodeData, subTotal]);
  const promoDiscountAmount =
    promoCodeAllowed && promoCodeIsValid && promoCodeData
      ? calculatePromoDiscountAmountForPromo(
          promoCodeData,
          promoEligibleSubtotal,
          basketItems,
        )
      : 0;
  const subscriptionFreeItemAmount = shouldApplyFreeItemDiscount
    ? roundMoney(selectedFreeItemBasePrice, 0)
    : 0;
  const subscriptionFreeDeliveryAmount =
    subscriptionActive && deliveryMode === "delivery"
      ? restaurantDeliveryFee
      : 0;

  const subscriptionBenefits = subscriptionActive
    ? {
        isApplied: true,
        discountPercent: shouldApplySubscriptionDiscount
          ? SUBSCRIPTION_DISCOUNT_PERCENT
          : 0,
        discountAmount: subscriptionDiscountAmount,
        freeDeliveryApplied: deliveryMode === "delivery",
        freeDeliveryAmount: roundMoney(subscriptionFreeDeliveryAmount, 0),
        freeItemApplied: Boolean(shouldApplyFreeItemDiscount),
        freeItemAmount: subscriptionFreeItemAmount,
        freeItemBasePrice: selectedFreeItemBasePrice,
        freeItemMenuItemId:
          configuredSubscriptionFreeItemId || selectedFreeItem?.id || null,
        freeItemLabel:
          configuredSubscriptionFreeItemName || selectedFreeItem?.name || "",
        cycleKey: currentCycleKey,
        monthlyPriceSnapshot: toSafeNumber(
          user?.subscriptionMonthlyPrice,
          11.99,
        ),
      }
    : {
        isApplied: false,
      };
  const birthdayBenefits = shouldApplyBirthdayFreeItem
    ? {
        isApplied: true,
        freeItemApplied: true,
        freeItemAmount: roundMoney(selectedBirthdayFreeItemBasePrice, 0),
        freeItemBasePrice: selectedBirthdayFreeItemBasePrice,
        freeItemMenuItemId:
          configuredBirthdayFreeItemId || selectedBirthdayFreeItem?.id || null,
        freeItemLabel:
          configuredBirthdayFreeItemName ||
          selectedBirthdayFreeItem?.name ||
          "",
        cycleYear: toSafeNumber(
          birthdayBenefitsSummary?.cycleYear,
          new Date().getFullYear(),
        ),
      }
    : {
        isApplied: false,
        freeItemApplied: false,
        freeItemAmount: 0,
        freeItemBasePrice: 0,
        freeItemMenuItemId: null,
        freeItemLabel: "",
        cycleYear: toSafeNumber(
          birthdayBenefitsSummary?.cycleYear,
          new Date().getFullYear(),
        ),
      };

  const appliedGlobalOfferId =
    basketItems.find((item) => item?.isGlobalOfferFreeItem)?.globalOfferId ||
    null;

  const hasOrphanedSmartOfferFreeItem = Boolean(
    selectedSmartOfferFreeItem && !smartOfferAppliedToOrder,
  );

  const orderDiscountPercent = shouldApplyFirstOrderDiscount
    ? 20
    : shouldApplySubscriptionDiscount
      ? SUBSCRIPTION_DISCOUNT_PERCENT
      : 0;

  useEffect(() => {
    let isMounted = true;
    const loadConfig = async () => {
      setIsSubscriptionConfigLoaded(false);
      try {
        const response = await getSubscriptionConfig();
        if (isMounted) {
          setSubscriptionConfig(
            response?.status ? response.data || null : null,
          );
        }
      } catch (error) {
        if (isMounted) {
          setSubscriptionConfig(null);
        }
      } finally {
        if (isMounted) {
          setIsSubscriptionConfigLoaded(true);
        }
      }
    };

    if (user?._id) {
      loadConfig();
    }

    return () => {
      isMounted = false;
    };
  }, [user?._id]);

  useEffect(() => {
    const hasSelectedAddress = !!String(address?.address || "").trim();
    if (
      user &&
      user.addresses &&
      user.addresses.length > 0 &&
      !loading &&
      !hasSelectedAddress
    ) {
      const defaultAddress = user.addresses[0];
      setAddress(defaultAddress);

      if (hasValidCoords(defaultAddress?.coords)) {
        const restaurantIndex = getClosestRestaurant(
          defaultAddress.coords,
          restaurantsSettings,
        );
        const closestRestaurant = restaurantsSettings[restaurantIndex];
        if (closestRestaurant) {
          setSelectedRestaurant(closestRestaurant);
        }
      }
    }
  }, [address?.address, loading, restaurantsSettings, user]);

  useEffect(() => {
    const verifyAvailabilityOnRestaurantChange = async () => {
      if (
        !selectedRestaurant?._id ||
        (basketItems.length === 0 && basketOffers.length === 0)
      )
        return;

      try {
        const availabilityResponse = await checkRestaurantOrderAvailability(
          selectedRestaurant._id,
          basketItems.map((item) => ({
            item: item.id,
            customizations: (item.customization || [])
              .map((c) => c._id || c)
              .filter(Boolean),
          })),
          basketOffers.map((offer) => ({
            offer: offer.id,
            items: offer.customization
              ? Object.keys(offer.customization).map((itemId) => ({
                  item: itemId,
                  customizations: (offer.customization[itemId]?.[0] || [])
                    .map((c) => (typeof c === "string" ? c : c?._id))
                    .filter(Boolean),
                }))
              : [],
          })),
          { orderType: deliveryMode },
        );

        if (
          availabilityResponse?.status &&
          availabilityResponse?.data?.isValid === false
        ) {
          const message = buildOrderAvailabilityErrorMessage(
            availabilityResponse.data,
          );
          setIsBasketAvailable(false);
          setBasketErrorMessage(message);
          toast.error(message, { duration: 5000 });
        } else {
          setIsBasketAvailable(true);
          setBasketErrorMessage("");
        }
      } catch (error) {
        console.error("Availability check failed on restaurant change", error);
      }
    };

    verifyAvailabilityOnRestaurantChange();
  }, [selectedRestaurant?._id, basketItems, basketOffers, deliveryMode]);

  useEffect(() => {
    if (deliveryMode !== "delivery") {
      setScheduleOption("now");
      setScheduledDateTime(null);
      setScheduleError("");
    }
  }, [deliveryMode]);

  useEffect(() => {
    if (deliveryMode === "delivery" && paymentMethod !== "card") {
      setPaymentMethod("card");
    }
  }, [deliveryMode, paymentMethod]);

  useEffect(() => {
    if (scheduleOption === "now") {
      setScheduledDateTime(null);
      setScheduleError("");
    }
  }, [scheduleOption]);

  useEffect(() => {
    if (!isScheduledOrder || !scheduledDateTime || !selectedRestaurant) {
      setScheduleError("");
      return;
    }
    const error = getScheduleValidationError(
      scheduledDateTime,
      selectedRestaurant,
    );
    setScheduleError(error || "");
  }, [isScheduledOrder, scheduledDateTime, selectedRestaurant]);

  useEffect(() => {
    if (!selectedFreeItem?.uid) return;
    if (!isSubscriptionConfigLoaded) return;
    if (!canUseMonthlyFreeItem) {
      removeFromBasket(selectedFreeItem.uid);
      return;
    }
    if (!configuredSubscriptionFreeItemId) {
      removeFromBasket(selectedFreeItem.uid);
      return;
    }
    if (
      String(selectedFreeItem.id || "").trim() !==
      configuredSubscriptionFreeItemId
    ) {
      removeFromBasket(selectedFreeItem.uid);
    }
  }, [
    canUseMonthlyFreeItem,
    configuredSubscriptionFreeItemId,
    isSubscriptionConfigLoaded,
    removeFromBasket,
    selectedFreeItem?.id,
    selectedFreeItem?.uid,
  ]);

  useEffect(() => {
    if (!selectedSmartOfferFreeItem?.uid) return;
    const selectedId = String(selectedSmartOfferFreeItem.id || "").trim();
    const selectedSize = String(
      selectedSmartOfferFreeItem.size?.size ||
        selectedSmartOfferFreeItem.size ||
        "",
    )
      .trim()
      .toLowerCase();
    const matchingOption = smartOfferFreeItemOptions.find(
      (option) =>
        option.id === selectedId &&
        (!option.size || option.size.toLowerCase() === selectedSize),
    );

    if (
      !smartOfferSelectedForOrder ||
      !smartOfferThresholdReached ||
      // Le cadeau mystère a aussi un article cadeau : sans lui dans la liste, son cadeau était
      // retiré du panier dès le retour au checkout (commandes web toujours sans cadeau).
      !["free_item", "buy_one_get_one", "mystery_gift"].includes(
        smartOffer?.offerType,
      ) ||
      !matchingOption
    ) {
      removeFromBasket({
        uid: selectedSmartOfferFreeItem.uid,
        isAutoRevert: true,
      });
    }
  }, [
    removeFromBasket,
    selectedSmartOfferFreeItem?.id,
    selectedSmartOfferFreeItem?.size,
    selectedSmartOfferFreeItem?.uid,
    smartOffer?.offerType,
    smartOfferSelectedForOrder,
    smartOfferThresholdReached,
    smartOfferFreeItemOptions,
  ]);

  const autoGiftModalProps = useAutoAddSmartOfferGift({
    enabled: !isSuccessRedirecting,
    smartOffer,
    smartOfferActivated: smartOfferSelectedForOrder,
    basketItems,
    basketOffers,
    basketRewards: basket?.rewards,
    basketSubtotal: subTotal,
    onCustomizeSingleGift: (existingGift, giftOption) => {
      const targetId = existingGift?.id || giftOption?.id;
      if (!targetId) return;
      setSmartOfferItemChoice({
        id: targetId,
        size: existingGift?.lockedSize || giftOption?.lockedSize || "",
      });
      setShowSmartOfferItemModal(true);
    },
    onChangeMultipleGifts: () => {
      router.push("/menu/cadeaux");
    },
  });

  useEffect(() => {
    if (!selectedBirthdayFreeItem?.uid) return;
    if (!isSubscriptionConfigLoaded) return;
    if (!canUseBirthdayFreeItem) {
      removeFromBasket(selectedBirthdayFreeItem.uid);
      return;
    }
    if (!configuredBirthdayFreeItemId) {
      removeFromBasket(selectedBirthdayFreeItem.uid);
      return;
    }
    if (
      String(selectedBirthdayFreeItem.id || "").trim() !==
      configuredBirthdayFreeItemId
    ) {
      removeFromBasket(selectedBirthdayFreeItem.uid);
    }
  }, [
    canUseBirthdayFreeItem,
    configuredBirthdayFreeItemId,
    isSubscriptionConfigLoaded,
    removeFromBasket,
    selectedBirthdayFreeItem?.id,
    selectedBirthdayFreeItem?.uid,
  ]);

  useEffect(() => {
    if (!promoCodeAllowed) {
      setPromoCodeData(null);
      setPromoCodeIsValid(false);
      setPromoCodeError(
        "Un abonnement actif est déjà appliqué. Les codes promo ne sont pas cumulables.",
      );
    } else if (
      promoCodeError ===
      "Un abonnement actif est déjà appliqué. Les codes promo ne sont pas cumulables."
    ) {
      setPromoCodeError(null);
    }
  }, [promoCodeAllowed, promoCodeError]);

  useEffect(() => {
    if (!(promoCodeAllowed && promoCodeIsValid && promoCodeData)) return;

    if (promoCodeData.type === "free_item") {
      const freeItemId = String(
        promoCodeData.freeItem?._id || promoCodeData.freeItem || "",
      ).trim();
      const hasPaidCopy = (basketItems || []).some(
        (item) =>
          !isAlreadyFreeBasketItem(item) &&
          String(item?.id || item?.item || "").trim() === freeItemId,
      );
      if (!hasPaidCopy) {
        setPromoCodeIsValid(false);
        setPromoCodeData(null);
        setPromoCodeError(
          `Veuillez ajouter l'article ${promoCodeData.freeItem?.name || ""} à votre panier pour appliquer ce code promo.`,
        );
      }
      return;
    }

    if (
      (promoCodeData.type === "amount" || promoCodeData.type === "percent") &&
      promoEligibleSubtotal <= 0
    ) {
      setPromoCodeIsValid(false);
      setPromoCodeData(null);
      setPromoCodeError(
        "Ce code promo ne s'applique à aucun article ou offre de votre panier.",
      );
    }
  }, [
    basketItems,
    promoCodeAllowed,
    promoCodeData,
    promoCodeIsValid,
    promoEligibleSubtotal,
  ]);

  // Smart offer discount amount for display in ResumeBlock
  const smartOfferDiscountAmount = useMemo(
    () =>
      calculateSmartOfferDiscount({
        smartOffer,
        smartOfferActivated: smartOfferAppliedToOrder,
        subTotal,
        basketItems,
      }),
    [smartOffer, smartOfferAppliedToOrder, subTotal, basketItems],
  );

  useEffect(() => {
    let nextSubtotal = calculateDiscountedSubtotal({
      subTotal,
      firstOrderDiscountAllowed,
      subscriptionActive,
      promoCodeAllowed,
      promoCodeIsValid,
      promoCodeData,
      basketItems,
      basketOffers,
      smartOffer,
      smartOfferActivated: smartOfferAppliedToOrder,
    });
    setSubTotalWithDiscount(nextSubtotal);

    const nextTip = calculateTipAmount({
      selectedTip,
      customTip: tips,
      discountedSubtotal: nextSubtotal,
    });
    if (selectedTip !== "other") setTips(nextTip);
    setTipAmount(nextTip);

    const totals = calculateCheckoutTotals({
      deliveryMode,
      discountedSubtotal: nextSubtotal,
      effectiveDeliveryFee,
      tipAmount: nextTip,
      referralBalance: user?.referralBalance,
    });
    setTvq(totals.tvq);
    setTps(totals.tps);
    setReferralDiscountApplied(totals.referralDiscountApplied);
    setTotal(totals.total);
  }, [
    deliveryMode,
    effectiveDeliveryFee,
    firstOrderDiscountAllowed,
    basketOffers,
    basketItems,
    promoCodeAllowed,
    promoCodeData,
    promoDiscountAmount,
    promoCodeIsValid,
    selectedTip,
    subTotal,
    subscriptionActive,
    tips,
    user?.referralBalance,
    smartOffer,
    smartOfferAppliedToOrder,
  ]);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/connexion");
    }
    const hasBasketContent = toSafeNumber(basket?.size, 0) > 0;
    let skipEmptyBasketRedirect = false;
    if (typeof window !== "undefined") {
      const isRedirectingFlag =
        window.sessionStorage.getItem("checkout_success_redirecting") === "1";
      const lastSuccessRedirectAtRaw =
        window.sessionStorage.getItem("checkout_success_redirect_at") || "";
      const lastSuccessRedirectAt = Number(lastSuccessRedirectAtRaw);
      if (hasBasketContent) {
        window.sessionStorage.removeItem("checkout_success_redirecting");
        window.sessionStorage.removeItem("checkout_success_redirect_at");
        setIsSuccessRedirecting(false);
      } else if (
        Number.isFinite(lastSuccessRedirectAt) &&
        Date.now() - lastSuccessRedirectAt <= 15000
      ) {
        skipEmptyBasketRedirect = true;
        setIsSuccessRedirecting(true);
      } else if (lastSuccessRedirectAtRaw) {
        window.sessionStorage.removeItem("checkout_success_redirecting");
        window.sessionStorage.removeItem("checkout_success_redirect_at");
        setIsSuccessRedirecting(false);
      } else if (!isRedirectingFlag) {
        setIsSuccessRedirecting(false);
      }
    }

    if (!loading && user && !hasBasketContent && !skipEmptyBasketRedirect) {
      router.replace("/menu");
    }
  }, [basket?.size, loading, user, router]);

  if (loading) {
    return (
      <div className="md:mt-28 mt-20 bg-[#F3F4F6] md:px-14 px-4 pt-8 pb-20 min-h-screen">
        <div className="md:w-[70%] w-full mx-auto">
          <h1 className="font-inter font-semibold text-black md:text-2xl text-lg">
            Finaliser la commande
          </h1>
          <p className="font-inter font-medium text-[#4B5563] md:text-lg text-base">
            Complétez les informations ci-dessous pour confirmer votre commande
          </p>
          <div className="rounded-md bg-white p-6 shadow-md">
            <div className="animate-pulse">
              <div className="w-full h-10 bg-gray-200 mb-4" />
              <div className="w-full h-10 bg-gray-200 mb-4" />
              <div className="w-full h-10 bg-gray-200 mb-4" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isSuccessRedirecting) {
    return (
      <div className="md:mt-28 mt-20 bg-[#F3F4F6] md:px-14 px-4 pt-8 pb-20 min-h-screen flex items-center justify-center">
        <div
          role="status"
          aria-live="polite"
          className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center success-card-in"
        >
          <div className="mb-4">
            <PaymentSuccessTick label="Paiement réussi" />
          </div>
          <h2 className="font-inter text-xl font-bold text-gray-900 mb-2">
            Paiement réussi
          </h2>
          <p className="font-inter text-sm text-gray-600">
            Redirection vers la confirmation de votre commande...
          </p>
        </div>
      </div>
    );
  }

  if (!user && !loading) {
    return null;
  }

  return (
    <div className="md:mt-28 mt-20 bg-[#F3F4F6] md:px-14 px-4 pt-8 pb-20 relative">
      {/* Avantages, cadeaux Club/anniversaire, carnets bundle et offres se gèrent dans le panier. */}
      <div className="md:w-[70%] w-full mx-auto">
        {user.isBanned && (
          <div className="bg-red-500 text-white font-inter font-semibold mb-4">
            <p className="text-center py-2 px-4">
              Votre compte a été désactivé. Veuillez contacter le support pour
              plus d&apos;informations.
            </p>
          </div>
        )}

        <WarningBanner
          settings={selectedRestaurant?.settings || {}}
          deliveryMode={deliveryMode}
          setCanOrder={setCanOrder}
          addressValid={isAddressValid}
        />

        {!isBasketAvailable && (
          <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 rounded-md shadow-sm mb-4 flex items-start gap-3">
            <svg
              className="h-6 w-6 text-red-500 flex-shrink-0 mt-0.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
            <div>
              <p className="font-semibold font-inter">Articles indisponibles</p>
              <p className="font-inter text-sm mt-0.5">{basketErrorMessage}</p>
            </div>
          </div>
        )}

        <h1 className="font-inter font-semibold text-black md:text-2xl text-lg">
          Finaliser la commande
        </h1>
        <p className="font-inter font-medium text-[#4B5563] md:text-lg text-base">
          Complétez les informations ci-dessous pour confirmer votre commande
        </p>

        <section className="mt-3">
          <OrderTypeBlock
            deliveryMode={deliveryMode}
            setDeliveryMode={setDeliveryMode}
          />

          <AddressesBlock
            address={address}
            setAddress={setAddress}
            selectedRestaurant={selectedRestaurant}
            setSelectedRestaurant={setSelectedRestaurant}
            restaurantsSettings={restaurantsSettings}
            userId={user._id}
            userAddresses={user.addresses}
            deliveryMode={deliveryMode}
            showUpdateRestaurantModal={showUpdateRestaurantModal}
            setShowUpdateRestaurantModal={setShowUpdateRestaurantModal}
          />

          <ScheduleBlock
            scheduleOption={scheduleOption}
            setScheduleOption={setScheduleOption}
            scheduledDateTime={scheduledDateTime}
            setScheduledDateTime={setScheduledDateTime}
            scheduleError={scheduleError}
          />

          <div className="rounded-2xl mt-4 p-4 bg-white border border-[#ECE5D9]">
            <label htmlFor="order-instructions" className="font-bold text-sm">
              Instructions (optionnel)
            </label>
            <textarea
              id="order-instructions"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Instructions pour le restaurant ou le livreur"
              rows={2}
              maxLength={500}
              className="w-full mt-2 p-2 rounded-lg border border-gray-300 text-sm outline-none focus:border-[#F7A600]"
            />
          </div>

          <PromoCodeBlock
            userId={user._id}
            basketItems={basketItems}
            basketOffers={basketOffers}
            promoCodeData={promoCodeData}
            setPromoCodeData={setPromoCodeData}
            promoCodeIsValid={promoCodeIsValid}
            setPromoCodeIsValid={setPromoCodeIsValid}
            promoCodeAllowed={promoCodeAllowed}
            subTotal={subTotal}
            promoCodeError={promoCodeError}
            setPromoCodeError={setPromoCodeError}
            activeBenefit={activeChosenBenefit}
            onPromoReplacesActiveBenefit={() => {
              basketItems
                .filter(isChosenFreeItemLine)
                .forEach((item) =>
                  removeFromBasket({ uid: item.uid, isAutoRevert: true }),
                );
              deactivateSmartOffer();
              chooseBenefit(
                firstOrderDiscountEligible
                  ? BENEFIT_CHOICE_KINDS.FIRST_ORDER
                  : BENEFIT_CHOICE_KINDS.NONE,
              );
            }}
          />

          <CheckoutGlobalOfferBanner
            subTotal={subTotal}
            subTotalWithDiscount={subTotalWithDiscount}
            basketItems={basketItems}
            promoCodeKey={
              promoCodeAllowed && promoCodeIsValid && promoCodeData
                ? String(promoCodeData._id || promoCodeData.code || "")
                : ""
            }
            promoCodeLabel={
              promoCodeAllowed && promoCodeIsValid && promoCodeData
                ? String(promoCodeData.code || "")
                : ""
            }
            onAddGiftItem={addToBasket}
            onSelectGiftItem={(giftItem) => {
              removeAllGlobalOfferGifts();
              addToBasket(giftItem);
            }}
            onRemoveGlobalGifts={removeAllGlobalOfferGifts}
            showCard={false}
            // L'offre globale se choisit dans le panier : ici, seulement l'alerte de cadeau perdu.
            giftSelectionEnabled={basketItems.some(
              (item) => item?.isGlobalOfferFreeItem,
            )}
          />

          <TipsBlock
            selectedTip={selectedTip}
            setSelectedTip={setSelectedTip}
            setTips={setTips}
            tips={tips}
          />

          {/* Le choix de l'avantage se fait dans le panier (ADR 0016 du serveur) : le checkout ne
              garde que les alertes. */}
          {smartOfferSelectedForOrder &&
            isSmartOfferThresholdReachedWithoutEligibleItems({
              smartOffer,
              basketItems,
              subTotal: toSafeNumber(subTotal, 0),
            }) && (
              <div
                role="status"
                className="rounded-2xl mt-4 p-4 bg-[#111827] border border-[#F7A600]"
              >
                <p className="text-sm font-bold text-[#F7A600]">
                  Seuil atteint, mais rien à remiser
                </p>
                <p className="text-xs text-gray-300 mt-1">
                  {NOTHING_ELIGIBLE_MESSAGE}
                </p>
              </div>
            )}

          {(discountExclusionsText || excludedBasketItemNames.length > 0) && (
            <div className="rounded-2xl mt-4 p-4 bg-[#111827] border border-red-500">
              {discountExclusionsText && (
                <p className="text-sm text-red-300">{discountExclusionsText}</p>
              )}
              {excludedBasketItemNames.length > 0 && (
                <p
                  className={`text-sm font-semibold text-red-300 ${discountExclusionsText ? "mt-1" : ""}`}
                >
                  Dans votre panier : {excludedBasketItemNames.join(", ")}.
                </p>
              )}
            </div>
          )}

          <ResumeBlock
            subTotal={subTotal}
            total={total}
            tvq={tvq}
            tps={tps}
            deliveryFee={effectiveDeliveryFee}
            tips={tipAmount}
            firstOrderDiscountAllowed={shouldApplyFirstOrderDiscount}
            promoCodeData={promoCodeData}
            promoCodeIsValid={promoCodeIsValid}
            promoCodeAllowed={promoCodeAllowed}
            deliveryMode={deliveryMode}
            subTotalWithDiscount={subTotalWithDiscount}
            subscriptionActive={subscriptionActive}
            subscriptionDiscountAmount={subscriptionDiscountAmount}
            promoDiscountAmount={promoDiscountAmount}
            smartOfferDiscountAmount={
              smartOfferAppliedToOrder ? smartOfferDiscountAmount : 0
            }
            smartOfferSourceLabel={getOfferSourceHeading(smartOffer)}
            referralDiscountApplied={referralDiscountApplied}
          />

          <ProcessPaiement
            user={user}
            total={total}
            selectedRestaurant={selectedRestaurant}
            address={address}
            deliveryMode={deliveryMode}
            paymentMethod={paymentMethod}
            setPaymentMethod={setPaymentMethod}
            tipAmount={tipAmount}
            promoCode={
              promoCodeAllowed && promoCodeIsValid ? promoCodeData : null
            }
            subTotal={subTotal}
            subTotalWithDiscount={subTotalWithDiscount}
            canOrder={canOrder && !hasOrphanedSmartOfferFreeItem}
            isBasketAvailable={isBasketAvailable}
            isScheduledOrder={isScheduledOrder}
            scheduledDateTime={scheduledDateTime}
            subscriptionBenefits={subscriptionBenefits}
            birthdayBenefits={birthdayBenefits}
            orderDiscountPercent={orderDiscountPercent}
            effectiveDeliveryFee={submittedDeliveryFee}
            referralDiscountApplied={referralDiscountApplied}
            globalOfferId={appliedGlobalOfferId}
            setPromoCodeData={setPromoCodeData}
            setPromoCodeIsValid={setPromoCodeIsValid}
            setPromoCodeError={setPromoCodeError}
            onChangeRestaurant={() => setShowUpdateRestaurantModal(true)}
            onChangeAddress={() =>
              document
                .getElementById("checkout-addresses")
                ?.scrollIntoView({ behavior: "smooth", block: "center" })
            }
            personalizedOfferId={
              smartOfferAppliedToOrder ? smartOffer._id : undefined
            }
            instructions={instructions}
            beforePay={beforePay}
            onOrderSuccess={() => {
              setIsSuccessRedirecting(true);
              const hadGameFreeItem = basketItems.some(
                (item) => item?.isGamificationFreeItem,
              );
              if (shouldClearSmartOfferAfterOrder(smartOffer)) {
                clearSmartOffer();
              }
              if (
                hadGameFreeItem ||
                !shouldClearSmartOfferAfterOrder(smartOffer)
              ) {
                refetchSmartOffer?.({ silent: true });
              }
            }}
          />
        </section>
      </div>
    </div>
  );
};

export default CheckoutContent;
