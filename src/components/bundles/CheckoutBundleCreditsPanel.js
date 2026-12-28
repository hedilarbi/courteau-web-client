"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { IoTicketSharp } from "react-icons/io5";
import { getMyBundleWallet } from "@/services/BundlesServices";
import {
  countRemainingBundleItems,
  findMatchingBundleCredits,
} from "@/domain/bundles/bundleClientPolicy";

const FREE_PROMO_FLAGS = [
  "isSubscriptionFreeItem",
  "isBirthdayFreeItem",
  "isSmartOfferFreeItem",
  "isGlobalOfferFreeItem",
  "isGamificationFreeItem",
];

const isFreePromoItem = (item) =>
  FREE_PROMO_FLAGS.some((flag) => Boolean(item?.[flag]));

const buildUsedCreditsMap = (userBundles, basketItems) => {
  const map = {};
  for (const ub of userBundles) {
    for (const c of ub.credits || []) {
      const key = `${ub._id}:${c._id}`;
      const count = (basketItems || []).filter(
        (it) =>
          it?.isBundleItem &&
          String(it?.userBundleId) === String(ub._id) &&
          String(it?.id) === String(c?.item?._id || c?.item),
      ).length;
      if (count > 0) map[key] = count;
    }
  }
  return map;
};

const BundleChoicePills = ({ itemUid, matches, selectedId, onSelect }) => {
  if (!Array.isArray(matches) || matches.length <= 1) return null;
  return (
    <div className="mt-1.5 flex flex-wrap gap-1.5">
      {matches.map((match) => {
        const active = String(match.userBundleId) === String(selectedId);
        return (
          <button
            key={match.userBundleId}
            type="button"
            data-testid={`bundle-choice-${itemUid}-${match.userBundleId}`}
            onClick={() => onSelect(itemUid, match.userBundleId)}
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold transition cursor-pointer ${
              active
                ? "border-[#F7A600] bg-slate-900 text-[#F7A600]"
                : "border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            {match.bundleName} ({match.remainingAfterBasket})
          </button>
        );
      })}
    </div>
  );
};

const BundleCreditChoiceRow = ({
  item,
  matches,
  selectedId,
  bundleNameById,
  onSelect,
  onApply,
  onRemove,
}) => {
  const chosen =
    matches.find((m) => String(m.userBundleId) === String(selectedId)) ||
    matches[0];
  const sizeLabel =
    typeof item.size === "object" ? item.size?.size || "" : item.size || "";
  const extras = (item.customization || []).reduce(
    (s, c) => s + Number(c?.price || 0),
    0,
  );
  const creditValue = Number(
    item.basePrice ?? Math.max(0, (Number(item.price) || 0) - extras),
  ).toFixed(2);
  const coveredName = bundleNameById[String(item.userBundleId || "")];
  const subtitle = item.isBundleItem
    ? coveredName
      ? `Couvert par · ${coveredName} (0 $ base)`
      : "Couvert par votre crédit forfait (0 $ base)"
    : matches.length > 1
      ? "Choisissez quel forfait utiliser :"
      : `Éligible · ${chosen?.bundleName}`;

  return (
    <div
      data-testid={`bundle-item-row-${item.uid}`}
      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs"
    >
      <div className="min-w-0 flex-1">
        <p className="truncate font-bold text-slate-900">
          {item.name}
          {sizeLabel ? ` (${sizeLabel})` : ""}
        </p>
        <p className="text-slate-500">{subtitle}</p>
        {!item.isBundleItem && (
          <BundleChoicePills
            itemUid={item.uid}
            matches={matches}
            selectedId={chosen?.userBundleId}
            onSelect={onSelect}
          />
        )}
      </div>
      {item.isBundleItem ? (
        <button
          type="button"
          data-testid={`bundle-remove-${item.uid}`}
          onClick={() => onRemove(item.uid)}
          className="rounded-lg border border-red-200 px-3 py-1.5 font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
        >
          Retirer crédit
        </button>
      ) : (
        <button
          type="button"
          data-testid={`bundle-apply-${item.uid}`}
          onClick={() =>
            onApply({ uid: item.uid, userBundleId: chosen.userBundleId })
          }
          className="rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-slate-800 cursor-pointer"
        >
          Utiliser 1 crédit (-{creditValue} $)
        </button>
      )}
    </div>
  );
};

const CheckoutBundleCreditsPanel = ({
  userId,
  basketItems,
  onApplyBundleCredit,
  onRemoveBundleCredit,
}) => {
  const [userBundles, setUserBundles] = useState([]);
  const [selectedChoiceByUid, setSelectedChoiceByUid] = useState({});

  useEffect(() => {
    let active = true;
    if (!userId) return undefined;
    (async () => {
      const res = await getMyBundleWallet();
      if (active && res.status) {
        setUserBundles(Array.isArray(res.data) ? res.data : []);
      }
    })();
    return () => {
      active = false;
    };
  }, [userId]);

  const remainingTotal = countRemainingBundleItems(userBundles);
  if (!userId || remainingTotal <= 0) return null;

  const usedCreditsMap = buildUsedCreditsMap(userBundles, basketItems);
  const bundleNameById = Object.fromEntries(
    userBundles.map((ub) => [
      String(ub._id),
      String(ub.bundleSnapshot?.name || "Forfait"),
    ]),
  );
  const matchesByUid = {};
  const actionableItems = (basketItems || []).filter((item) => {
    if (item?.isBundleItem) return true;
    if (isFreePromoItem(item)) return false;
    const matches = findMatchingBundleCredits({
      userBundles,
      basketItem: item,
      usedCreditsMap,
    });
    matchesByUid[item.uid] = matches;
    return matches.length > 0;
  });

  if (actionableItems.length === 0) return null;

  return (
    <div
      data-testid="checkout-bundle-panel"
      className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <IoTicketSharp className="text-amber-600" size={20} />
          <div>
            <p className="text-sm font-bold text-slate-900">
              Vos crédits forfaits ({remainingTotal} disponible
              {remainingTotal > 1 ? "s" : ""})
            </p>
            <p className="text-xs text-slate-600">
              Payez vos articles éligibles avec vos crédits prépayés.
            </p>
          </div>
        </div>
        <Link
          href="/profil/mes-bundles"
          className="text-xs font-bold text-amber-800 underline hover:text-amber-900"
        >
          Mon portefeuille
        </Link>
      </div>

      <div className="mt-3 space-y-2">
        {actionableItems.map((item) => (
          <BundleCreditChoiceRow
            key={item.uid}
            item={item}
            matches={matchesByUid[item.uid] || []}
            selectedId={selectedChoiceByUid[item.uid]}
            bundleNameById={bundleNameById}
            onSelect={(uid, ubId) =>
              setSelectedChoiceByUid((prev) => ({ ...prev, [uid]: ubId }))
            }
            onApply={onApplyBundleCredit}
            onRemove={onRemoveBundleCredit}
          />
        ))}
      </div>
    </div>
  );
};

export default CheckoutBundleCreditsPanel;
