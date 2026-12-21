import {
  useBasket,
  useSelectBasketItemWithUID,
  useSelectBasketItems,
} from "@/context/BasketContext";
import { getMenuItem } from "@/services/FoodServices";

import Image from "next/image";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";
import { AiOutlineClose } from "react-icons/ai";
import { FaRulerCombined, FaCartPlus } from "react-icons/fa";
import { FaCheck } from "react-icons/fa";
import { IoChatbubble } from "react-icons/io5";

import ItemLoadingSkeleton from "./ItemLoadingSkeleton";
import LikeButton from "./LikeButton";
import { useUser } from "@/context/UserContext";
import {
  isSameItemSize,
  resolveBundleCreditAfterEdit,
} from "@/domain/bundles/bundleCreditEditPolicy";
const parseRuleValue = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const getMaxSelectionLimit = (rule) => {
  if (!rule) return Infinity;
  if (rule.max === null || rule.max === undefined) return Infinity;
  const max = parseRuleValue(rule.max);
  if (max !== null) return Math.max(0, max);
  return Infinity;
};

const normalizeCustomizationGroups = (rawGroups) => {
  if (!rawGroups) return [];
  const groups = Array.isArray(rawGroups) ? rawGroups : [rawGroups];
  return groups.filter((group) => Array.isArray(group?.toppings));
};

const getSelectedIdsForGroup = (selectedIds, group) => {
  if (!Array.isArray(selectedIds) || !group) return [];
  const groupToppingIds = new Set(
    (group.toppings || [])
      .map((topping) => String(topping?._id || ""))
      .filter(Boolean)
  );
  const uniqueSelectedIds = [
    ...new Set(
      selectedIds
        .map((id) => String(id || ""))
        .filter(Boolean)
    ),
  ];
  return uniqueSelectedIds.filter((id) => groupToppingIds.has(id));
};

const getSelectionSummaryText = (rule) => {
  if (!rule) return "";
  const minDisplay = parseRuleValue(rule?.min) || 0;
  const maxValue = rule?.max;
  const maxNumeric = parseRuleValue(maxValue);
  const maxDisplay =
    maxValue === null || maxValue === undefined || maxNumeric === null
      ? "illimité"
      : maxNumeric;
  return `(min ${minDisplay} et max ${maxDisplay})`;
};
const MenuItemModal = ({
  itemId,
  setShowMenuItemModal,
  itemUID,
  showMenuItemModal,
  isSubscriptionFreeItem = false,
  isBirthdayFreeItem = false,
  isSmartOfferFreeItem = false,
  lockedSize = "",
  reward = null,
}) => {
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedSize, setSelectedSize] = useState(null);
  const [customizationGroups, setCustomizationGroups] = useState([]);
  const [selectedGroupIds, setSelectedGroupIds] = useState([]);
  const [categorizedCustomization, setCategorizedCustomization] = useState({});
  const [comment, setComment] = useState("");
  const itemFromBasket = useSelectBasketItemWithUID(itemUID)[0];
  const basketItems = useSelectBasketItems();
  const isExistingSubscriptionFreeItemFlow = Boolean(
    itemFromBasket?.isSubscriptionFreeItem
  );
  const isExistingBirthdayFreeItemFlow = Boolean(
    itemFromBasket?.isBirthdayFreeItem
  );
  const isExistingSmartOfferFreeItemFlow = Boolean(
    itemFromBasket?.isSmartOfferFreeItem
  );
  const isEditingGamificationGift = Boolean(
    itemFromBasket?.isGamificationFreeItem
  );
  const isEditingGlobalGift = Boolean(itemFromBasket?.isGlobalOfferFreeItem);
  const effectiveLockedSize =
    lockedSize ||
    itemFromBasket?.lockedSize ||
    (isEditingGamificationGift || isEditingGlobalGift
      ? itemFromBasket?.size?.size || itemFromBasket?.size || ""
      : "");
  const isRewardFlow = Boolean(reward);
  const isFreeItemFlow =
    Boolean(isSubscriptionFreeItem) ||
    isExistingSubscriptionFreeItemFlow ||
    Boolean(isBirthdayFreeItem) ||
    isExistingBirthdayFreeItemFlow ||
    Boolean(isSmartOfferFreeItem) ||
    isExistingSmartOfferFreeItemFlow ||
    isEditingGamificationGift ||
    isEditingGlobalGift ||
    isRewardFlow;
  const usingCustomizationGroup = customizationGroups.length > 0;

  const {
    addToBasket,
    addRewardToBasket,
    removeFromBasket,
    removeBundleCreditFromItem,
    updateItemInBasket,
  } = useBasket();
  const { removePoints } = useUser();
  const fetchItem = useCallback(async () => {
    try {
      setLoading(true);
      const response = await getMenuItem(itemId);
      if (response.status) {

        setItem(response.data);
        const groupsData = normalizeCustomizationGroups(
          response?.data?.customization_group
        );
        const hasGroup = groupsData.length > 0;
        const basketCustomizations = itemFromBasket?.customization || [];
        const fetchedPrices = Array.isArray(response?.data?.prices)
          ? response.data.prices
          : [];

        const configuredSize = String(effectiveLockedSize || "").trim().toLowerCase();
        const lockedPrice = configuredSize
          ? fetchedPrices.find(
              (priceOption) =>
                String(priceOption?.size || "").trim().toLowerCase() ===
                configuredSize
            )
          : null;

        if (!itemFromBasket) {
          setSelectedSize(
            configuredSize ? lockedPrice || null : fetchedPrices[0] || null
          );
          setComment("");
        } else {
          const existingSizeId = String(itemFromBasket?.size?._id || "");
          const matchedFetchedSize = fetchedPrices.find(
            (priceOption) => String(priceOption?._id || "") === existingSizeId
          );
          setSelectedSize(matchedFetchedSize || itemFromBasket.size || fetchedPrices[0] || null);
          setComment(itemFromBasket.comment || "");
        }

        if (hasGroup) {
          setCustomizationGroups(groupsData);
          setCategorizedCustomization({});
          setSelectedGroupIds(
            [
              ...new Set(
                basketCustomizations
                  .map((custom) =>
                    String(typeof custom === "string" ? custom : custom?._id || "")
                  )
                  .filter(Boolean)
              ),
            ]
          );
        } else {
          setCustomizationGroups([]);
          setSelectedGroupIds([]);
          const customizations = response?.data?.customization || [];
          const CustomizationList = {};
          customizations.forEach((customization) => {
            if (!CustomizationList[customization.category?.name]) {
              CustomizationList[customization.category?.name] = [];
            }
            const isSelected = basketCustomizations.some(
              (custom) =>
                custom?._id === customization._id ||
                custom?.name === customization.name
            );

            CustomizationList[customization.category.name].push({
              ...customization,
              state: isSelected,
            });
          });
          setCategorizedCustomization(CustomizationList);
        }
      } else {
        setError(response.message);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [itemFromBasket, itemId, effectiveLockedSize]);

  const selectedGroupItems = useMemo(() => {
    if (!usingCustomizationGroup) return [];
    const selectedItems = [];

    customizationGroups.forEach((group) => {
      const selectedIdsInGroup = getSelectedIdsForGroup(selectedGroupIds, group);
      selectedIdsInGroup.forEach((selectedId) => {
        const normalizedSelectedId = String(selectedId || "");
        const topping = (group?.toppings || []).find(
          (candidate) =>
            String(candidate?._id || "") === normalizedSelectedId
        );
        if (!topping) return;
        selectedItems.push({
          ...topping,
          price: Number(topping.price) || 0,
        });
      });
    });

    return selectedItems;
  }, [usingCustomizationGroup, customizationGroups, selectedGroupIds]);

  const selectedItems = useMemo(() => {
    if (usingCustomizationGroup) return selectedGroupItems;

    return Object.keys(categorizedCustomization).reduce((result, category) => {
      const elements = categorizedCustomization[category];
      const selectedItemsList = elements.filter(
        (element) => element.state === true
      );
      return [...result, ...selectedItemsList];
    }, []);
  }, [usingCustomizationGroup, selectedGroupItems, categorizedCustomization]);

  const getCustomizationExtraTotal = useCallback(
    () =>
      selectedItems.reduce(
        (sum, selectedItem) => sum + (Number(selectedItem?.price) || 0),
        0
      ),
    [selectedItems]
  );
  const calculateTotalPrice = useCallback(() => {
    const baseSizePrice = Number(selectedSize?.price) || 0;
    const extraCustomizationTotal = getCustomizationExtraTotal();
    if (isFreeItemFlow) return extraCustomizationTotal;
    if (
      itemFromBasket?.isBundleItem &&
      isSameItemSize(itemFromBasket.size, selectedSize)
    ) {
      return extraCustomizationTotal;
    }
    return baseSizePrice + extraCustomizationTotal;
  }, [getCustomizationExtraTotal, isFreeItemFlow, itemFromBasket?.isBundleItem, itemFromBasket?.size, selectedSize]);
  const handleCustomizationChange = (categoryName, itemId) => {
    let copy = { ...categorizedCustomization };
    copy[categoryName] = copy[categoryName].map((element) => {
      if (element._id === itemId) {
        return { ...element, state: !element.state };
      }
      return element;
    });
    setCategorizedCustomization(copy);
  };

  const handleGroupCustomizationChange = (itemId) => {
    const normalizedItemId = String(itemId || "");
    if (!normalizedItemId) return;
    setSelectedGroupIds((prev) => {
      const normalizedPrev = prev
        .map((id) => String(id || ""))
        .filter(Boolean);
      if (normalizedPrev.includes(normalizedItemId)) {
        return normalizedPrev.filter((id) => id !== normalizedItemId);
      }
      const targetGroup = customizationGroups.find((group) =>
        (group?.toppings || []).some(
          (topping) => String(topping?._id || "") === normalizedItemId
        )
      );
      const maxSelections = getMaxSelectionLimit(targetGroup?.selectionRule);
      const selectedIdsInGroup = getSelectedIdsForGroup(
        normalizedPrev,
        targetGroup
      );

      if (
        maxSelections !== Infinity &&
        selectedIdsInGroup.length >= maxSelections
      ) {
        toast.error(
          `Vous pouvez sélectionner au maximum ${maxSelections} option(s) pour ${targetGroup?.name || "ce groupe"}.`
        );
        return normalizedPrev;
      }
      return [...normalizedPrev, normalizedItemId];
    });
  };

  const handleAddToBasket = () => {
    if (!selectedSize) {
      toast.error(
        lockedSize
          ? `La taille ${lockedSize} configurée pour ce cadeau n’est pas disponible.`
          : "Veuillez choisir une taille."
      );
      return;
    }

    if (usingCustomizationGroup) {
      for (const group of customizationGroups) {
        const rule = group?.selectionRule;
        const minRequired = rule?.isRequired ? parseRuleValue(rule?.min) : 0;
        if (!minRequired) continue;
        const selectedCount = getSelectedIdsForGroup(
          selectedGroupIds,
          group
        ).length;
        if (selectedCount < minRequired) {
          toast.error(
            `Veuillez selectionner au moins ${minRequired} option(s) pour ${group?.name || "ce groupe"}.`
          );
          return;
        }
        const maxSelections = getMaxSelectionLimit(group?.selectionRule);
        if (maxSelections !== Infinity && selectedCount > maxSelections) {
          toast.error(
            `Vous pouvez sélectionner au maximum ${maxSelections} option(s) pour ${group?.name || "ce groupe"}.`
          );
          return;
        }
      }
    }

    const extraCustomizationTotal = getCustomizationExtraTotal();
    const baseItemPrice = Number(selectedSize?.price) || 0;
    const totalItemPrice = baseItemPrice + extraCustomizationTotal;
    const itemPriceForBasket = isFreeItemFlow
      ? extraCustomizationTotal
      : totalItemPrice;

    if (isRewardFlow) {
      addRewardToBasket({
        ...reward,
        size: selectedSize?.size || lockedSize,
        customization: selectedItems,
        comment,
        extraPrice: extraCustomizationTotal,
      });
      removePoints(reward.points);
      toast.success("Récompense ajoutée au panier !");
      setShowMenuItemModal(false);
      return;
    }

    if (!itemFromBasket) {
      if (isFreeItemFlow) {
        if (Boolean(isSubscriptionFreeItem)) {
          basketItems
            .filter((basketItem) => basketItem.isSubscriptionFreeItem)
            .forEach((basketItem) => {
              removeFromBasket(basketItem.uid);
            });
        }
        if (Boolean(isBirthdayFreeItem)) {
          basketItems
            .filter((basketItem) => basketItem.isBirthdayFreeItem)
            .forEach((basketItem) => {
              removeFromBasket(basketItem.uid);
            });
        }
        if (Boolean(isSmartOfferFreeItem)) {
          basketItems
            .filter((basketItem) => basketItem.isSmartOfferFreeItem)
            .forEach((basketItem) => {
              removeFromBasket(basketItem.uid);
            });
        }
      }

      addToBasket({
        id: item._id,
        name: item.name,
        image: item.image,
        price: itemPriceForBasket,
        basePrice: baseItemPrice,
        originalPrice: totalItemPrice,
        category: item?.category?._id || item?.category || null,
        categoryName: item?.category?.name || "",
        categorySlug: item?.category?.slug || "",
        promoLocked: Boolean(item?.promo_locked),
        subscriptionFreeItemExtraPrice: isFreeItemFlow
          ? extraCustomizationTotal
          : 0,
        birthdayFreeItemExtraPrice: isFreeItemFlow ? extraCustomizationTotal : 0,
        smartOfferFreeItemExtraPrice: isFreeItemFlow
          ? extraCustomizationTotal
          : 0,
        isSubscriptionFreeItem:
          Boolean(isSubscriptionFreeItem) || isExistingSubscriptionFreeItemFlow,
        isBirthdayFreeItem:
          Boolean(isBirthdayFreeItem) || isExistingBirthdayFreeItemFlow,
        isSmartOfferFreeItem:
          Boolean(isSmartOfferFreeItem) || isExistingSmartOfferFreeItemFlow,
        size: selectedSize,
        customization: selectedItems,
        comment: comment,
      });
      toast.success("Article ajouté au panier !");
      setShowMenuItemModal(false);
    } else {
      const bundleCredit = resolveBundleCreditAfterEdit({
        basketItem: itemFromBasket,
        nextSize: selectedSize,
        extrasTotal: extraCustomizationTotal,
        fullPrice: itemPriceForBasket,
      });
      if (itemFromBasket?.isBundleItem && !bundleCredit.keepsBundleCredit) {
        removeBundleCreditFromItem(itemFromBasket.uid);
      }
      updateItemInBasket({
        uid: itemFromBasket.uid,
        price: bundleCredit.price,
        basePrice: baseItemPrice,
        originalPrice: totalItemPrice,
        category: item?.category?._id || item?.category || null,
        categoryName: item?.category?.name || "",
        categorySlug: item?.category?.slug || "",
        promoLocked: Boolean(item?.promo_locked),
        subscriptionFreeItemExtraPrice: isFreeItemFlow
          ? extraCustomizationTotal
          : 0,
        birthdayFreeItemExtraPrice: isFreeItemFlow ? extraCustomizationTotal : 0,
        smartOfferFreeItemExtraPrice: isFreeItemFlow
          ? extraCustomizationTotal
          : 0,
        isSubscriptionFreeItem:
          Boolean(isSubscriptionFreeItem) || isExistingSubscriptionFreeItemFlow,
        isBirthdayFreeItem:
          Boolean(isBirthdayFreeItem) || isExistingBirthdayFreeItemFlow,
        isSmartOfferFreeItem:
          Boolean(isSmartOfferFreeItem) || isExistingSmartOfferFreeItemFlow,
        isGamificationFreeItem: isEditingGamificationGift,
        gamificationOfferId: itemFromBasket?.gamificationOfferId || null,
        gamificationSource: itemFromBasket?.gamificationSource || null,
        isGlobalOfferFreeItem: isEditingGlobalGift,
        globalOfferId: itemFromBasket?.globalOfferId || null,
        isBundleItem: Boolean(itemFromBasket?.isBundleItem && bundleCredit.keepsBundleCredit),
        userBundleId:
          itemFromBasket?.isBundleItem && bundleCredit.keepsBundleCredit
            ? itemFromBasket.userBundleId
            : null,
        lockedSize: effectiveLockedSize || null,
        size: selectedSize,
        customization: selectedItems,
        comment: comment,
      });
      toast.success("Article mis à jour dans le panier !");
      setShowMenuItemModal(false);
    }
  };
  useEffect(() => {
    if (itemId && showMenuItemModal) {
      fetchItem();
    }
  }, [fetchItem, itemId, showMenuItemModal]);

  if (!showMenuItemModal || typeof document === "undefined") return null;

  return createPortal(
    <div
      className={`h-screen bg-[#F3F4F6] fixed inset-0 z-[60] w-full md:px-14 px-4  overflow-y-auto text-black duration-400 ease-in-out ${showMenuItemModal ? "" : "translate-y-[100%]"
        } `}
    >
      <div className="flex justify-end py-4">
        <button
          className="text-black p-2 cursor-pointer"
          onClick={() => setShowMenuItemModal(false)}
        >
          <AiOutlineClose size={32} />
        </button>
      </div>
      {loading ? (
        <ItemLoadingSkeleton />
      ) : (
        <div className=" ">
          <div className=" flex md:flex-row flex-col md:gap-10 gap-5 items-start pb-10 ">
            <div className="md:w-1/2 w-full rounded-md  shadow-lg  bg-white ">
              <div className="relative md:px-10 md:py-8 px-0 py-0 ">
                {item?._id && <LikeButton itemId={String(item._id)} />}
                <Image
                  src={item.image}
                  alt={item.name}
                  width={300}
                  height={300}
                  className="md:mx-auto h-full w-full md:rounded-md rounded-t-md"
                />
              </div>
              <div className="md:px-8 p-4 md:py-4 bg-[#F9FAFB] rounded-b-md">
                <h3 className="md:text-2xl text-lg font-bold mb-2">
                  Description
                </h3>
                <p className="text-[#374151] font-inter font-medium text-sm md:text-lg ">
                  {item.description}
                </p>
              </div>
            </div>
            <div className="md:w-1/2 w-full rounded-md shadow-lg bg-white p-6   ">
              <h2 className="font-bebas-neue md:text-2xl text-xl">
                {item.name}
              </h2>
              {isRewardFlow && (
                <p className="mt-2 rounded-md bg-amber-100 px-3 py-2 font-inter text-sm font-semibold text-amber-900">
                  Article offert pour {reward.points} points. Seuls les
                  suppléments ajoutés sont facturés.
                </p>
              )}
              <div className="flex justify-between items-center mt-2">
                <h4 className="md:text-2xl text-xl font-bebas-neue text-pr ">
                  {calculateTotalPrice() <= 0
                    ? "Gratuit"
                    : `$${calculateTotalPrice().toFixed(2)}`}
                </h4>
                <div className="bg-pr text-black rounded-full px-6 py-2">
                  <p className="font-bebas-neue md:text-lg text-sm">
                    {item.category.name}
                  </p>
                </div>
              </div>
              <div className="mt-4">
                <div className="flex  gap-2">
                  <div className="text-pr text-xl md:text-2xl">
                    <FaRulerCombined />
                  </div>
                  <p className="font-inter font-semibold md:text-xl text-base mt-0.5">
                    Choisissez votre taille
                  </p>
                </div>
                <div className="flex gap-2 md:gap-4 mt-4 justify-between flex-wrap">
                  {item.prices.map((price) => (
                    <button
                      key={price._id}
                      className={`border rounded-md md:px-4 px-2 items-center md:py-4 py-2 flex  md:gap-6 gap-3 cursor-pointer ${selectedSize?._id === price._id
                          ? "border-2 border-pr"
                          : "border-2 border-[#E5E7EB]"
                        }`}
                      onClick={() => setSelectedSize(price)}
                      disabled={
                        Boolean(effectiveLockedSize) &&
                        String(price?.size || "").trim().toLowerCase() !==
                          String(effectiveLockedSize).trim().toLowerCase()
                      }
                    >
                      <span className="md:text-lg text-xs font-inter font-semibold  capitalize">
                        {price.size}
                      </span>
                      <span className="text-pr font-bebas-neue md:text-xl text-base">
                        {isRewardFlow
                          ? "Inclus"
                          : `$${price.price.toFixed(2)}`}
                      </span>
                    </button>
                  ))}
                </div>
                {usingCustomizationGroup ? (
                  <div className="mt-4 ">
                    <p className="text-base font-inter font-semibold capitalize">
                      Personnaliser
                    </p>
                    {customizationGroups.map((group) => {
                      const selectedIdsInGroup = getSelectedIdsForGroup(
                        selectedGroupIds,
                        group
                      );
                      const maxSelections = getMaxSelectionLimit(
                        group?.selectionRule
                      );
                      const selectionSummary = getSelectionSummaryText(
                        group?.selectionRule
                      );

                      return (
                        <div key={group?._id || group?.name} className="mt-3">
                          <p className="text-sm font-inter font-semibold capitalize">
                            {group?.name} {selectionSummary}
                          </p>
                          {(group?.toppings || []).map((topping) => {
                            const toppingId = String(topping?._id || "");
                            const isSelected = selectedIdsInGroup.includes(
                              toppingId
                            );
                            const maxSelectionReached =
                              maxSelections !== Infinity &&
                              selectedIdsInGroup.length >= maxSelections;
                            const isSelectionDisabled =
                              !isSelected && maxSelectionReached;

                            return (
                              <button
                                key={`${group?._id || group?.name}-${topping._id}`}
                                type="button"
                                className={`w-full flex border-2 rounded-md border-[#E5E7EB] p-2 justify-between mb-2 mt-2 ${isSelectionDisabled
                                    ? "opacity-60 cursor-not-allowed"
                                    : ""
                                  }`}
                                onClick={() =>
                                  handleGroupCustomizationChange(toppingId)
                                }
                              >
                                <div className="flex items-center gap-2">
                                  <div className="border border-black h-5 w-5 rounded-sm flex justify-center items-center">
                                    {isSelected && (
                                      <span className="text-pr text-sm">
                                        <FaCheck />
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-sm capitalize font-inter font-medium">
                                    {topping.name}
                                  </p>
                                </div>
                                <p className="font-bebas-neue text-pr md:text-xl text-base">
                                  + ${Number(topping.price).toFixed(2)}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  Object?.entries(categorizedCustomization).map(
                    ([key, toppings]) => {
                      return (
                        <div key={key} className="mt-4 ">
                          <p className="text-base font-inter font-semibold capitalize">
                            {key}
                          </p>
                          {toppings?.map((topping) => {
                            return (
                              <button
                                key={topping._id}
                                className="w-full flex border-2 rounded-md border-[#E5E7EB] p-2 justify-between mb-2 mt-2"
                                onClick={() =>
                                  handleCustomizationChange(
                                    topping.category.name,
                                    topping._id
                                  )
                                }
                              >
                                <div className="flex items-center gap-2">
                                  <div className="border border-black h-5 w-5 rounded-sm flex justify-center items-center">
                                    {topping.state && (
                                      <span className="text-pr text-sm">
                                        <FaCheck />
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-sm capitalize font-inter font-medium">
                                    {topping.name}
                                  </p>
                                </div>
                                <p className="font-bebas-neue text-pr md:text-xl text-base">
                                  + ${topping.price.toFixed(2)}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      );
                    }
                  )
                )}
                <div className="mt-6">
                  <IoChatbubble className="text-pr text-xl" />
                  <textarea
                    className="border border-[#E5E7EB] rounded-md p-2 w-full mt-3"
                    rows="3"
                    placeholder="Ajouter un commentaire..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                  />
                </div>
                <div className="py-4 border-t border-gray-200 mt-6">
                  <div className="flex justify-between items-center">
                    <p className="font-inter font-semibold md:text-xl text-base">
                      Total
                    </p>
                    <p className="font-inter font-semibold md:text-xl text-base">
                      {calculateTotalPrice() <= 0
                        ? "Gratuit"
                        : `$${calculateTotalPrice().toFixed(2)}`}
                    </p>
                  </div>
                  <button
                    className="bg-pr text-black flex justify-center items-center cursor-pointer  mt-4   py-3 w-full rounded-md"
                    onClick={handleAddToBasket}
                  >
                    <FaCartPlus className="mr-4 md:text-xl text-lg" />
                    <span className="font-bebas-neue md:text-xl text-lg">
                      {!itemFromBasket
                        ? "Ajouter au panier"
                        : "Mettre à jour le panier"}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
};

export default MenuItemModal;
