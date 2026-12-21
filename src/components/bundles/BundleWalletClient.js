"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { IoTicketSharp } from "react-icons/io5";
import Spinner from "@/components/spinner/Spinner";
import { useBasket } from "@/context/BasketContext";
import { getMyBundleWallet } from "@/services/BundlesServices";
import { summarizeUserBundle } from "@/domain/bundles/bundleClientPolicy";

const STATUS_LABELS = {
  active: { text: "Actif", cls: "bg-emerald-100 text-emerald-700" },
  exhausted: { text: "Épuisé", cls: "bg-slate-200 text-slate-700" },
  expired: { text: "Expiré", cls: "bg-red-100 text-red-700" },
};

const formatDateFr = (value) => {
  if (!value) return "";
  const dt = new Date(value);
  return Number.isNaN(dt.getTime())
    ? ""
    : dt.toLocaleDateString("fr-CA", { dateStyle: "medium" });
};

const BundleUsageHistoryList = ({ usageHistory }) => {
  if (!Array.isArray(usageHistory) || usageHistory.length === 0) return null;
  return (
    <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
      <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
        Historique d&apos;utilisation
      </p>
      <ul className="space-y-1 text-xs text-slate-700">
        {usageHistory.map((entry, idx) => (
          <li
            key={`${entry.orderId || idx}-${idx}`}
            className="flex flex-wrap items-center justify-between gap-2"
          >
            <span>
              {entry.quantityUsed || 1} × {entry.itemName || "Article"}
              {entry.size ? ` (${entry.size})` : ""} ·{" "}
              {entry.orderId ? (
                <Link
                  href={`/profil/mes-commandes/${entry.orderId}`}
                  className="font-bold text-amber-700 underline hover:text-amber-800"
                >
                  #{entry.orderCode || String(entry.orderId).slice(-8)}
                </Link>
              ) : (
                <span className="font-semibold">
                  #{entry.orderCode || "CMD"}
                </span>
              )}
            </span>
            <span className="text-[11px] text-slate-500">
              {formatDateFr(entry.usedAt)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

const BundleWalletCard = ({ ub, onUseCredit }) => {
  const summary = summarizeUserBundle(ub);
  const st = STATUS_LABELS[summary.effectiveStatus] || STATUS_LABELS.active;
  const expiryText = formatDateFr(ub.expiresAt);
  const expiryPrefix =
    summary.effectiveStatus === "expired" ? "Expiré le" : "Expire le";

  return (
    <div
      data-testid={`bundle-wallet-card-${ub._id}`}
      className="rounded-2xl border border-[#ECE5D9] bg-white p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <IoTicketSharp className="text-amber-600" size={20} />
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              {ub.bundleSnapshot?.name || "Bundle"}
            </h2>
            <p className="text-[11px] text-slate-500">
              {summary.remainingCredits} / {summary.totalCredits} crédits restants
              {expiryText ? ` · ${expiryPrefix} ${expiryText}` : ""}
            </p>
          </div>
        </div>
        <span
          data-testid={`bundle-wallet-status-${ub._id}`}
          className={`rounded-full px-3 py-0.5 text-xs font-bold ${st.cls}`}
        >
          {st.text}
        </span>
      </div>

      <div className="mt-3 space-y-2">
        {(ub.credits || []).map((credit) => {
          const rem = Number(credit.remainingQuantity || 0);
          const totalQty = Number(
            credit.totalQuantity ?? credit.initialQuantity ?? rem,
          );
          const canRedeem = summary.effectiveStatus === "active" && rem > 0;
          return (
            <div
              key={credit._id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs"
            >
              <div>
                <p className="font-bold text-slate-900">
                  {credit.item?.name || credit.itemName}{" "}
                  {credit.size ? `(${credit.size})` : ""}
                </p>
                <p className="text-slate-500">
                  Restant : {rem} / {totalQty}
                </p>
              </div>
              {canRedeem && (
                <button
                  type="button"
                  onClick={() => onUseCredit(ub, credit)}
                  className="rounded-lg bg-slate-900 px-3 py-1.5 font-bold text-white hover:bg-slate-800 cursor-pointer"
                >
                  Commander avec ce crédit (0 $)
                </button>
              )}
            </div>
          );
        })}
      </div>

      <BundleUsageHistoryList usageHistory={summary.usageHistory} />
    </div>
  );
};

const BundleWalletClient = () => {
  const router = useRouter();
  const { addToBasket } = useBasket();
  const [wallets, setWallets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      const res = await getMyBundleWallet();
      if (active && res.status) {
        setWallets(Array.isArray(res.data) ? res.data : []);
      }
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleUseCredit = (ub, credit) => {
    const item = credit.item || {};
    addToBasket({
      id: String(item._id || credit.item),
      name: item.name || credit.itemName || "Article bundle",
      image: item.image || "",
      size: credit.size || "",
      price: 0,
      basePrice: Number(credit.unitReferencePrice || 0),
      originalPrice: Number(credit.unitReferencePrice || 0),
      customization: [],
      isBundleItem: true,
      userBundleId: String(ub._id),
      comment: "",
    });
    toast.success(`${item.name || "Article"} ajouté avec crédit bundle (0 $)`);
    router.push("/checkout");
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5 font-inter">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-black p-5 text-white">
        <div>
          <h1 className="font-bebas-neue text-3xl text-white">
            Mes Bundles Prépayés
          </h1>
          <p className="text-xs text-gray-300">
            Ajoutez directement un article couvert par votre carnet à 0 $.
          </p>
        </div>
        <Link
          href="/bundles"
          className="rounded-xl bg-pr px-4 py-2 text-xs font-extrabold text-black hover:brightness-95"
        >
          Acheter un autre bundle
        </Link>
      </div>

      {wallets.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
          Vous n&apos;avez pas encore de bundle actif.
        </div>
      ) : (
        <div className="space-y-4">
          {wallets.map((ub) => (
            <BundleWalletCard
              key={ub._id}
              ub={ub}
              onUseCredit={handleUseCredit}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default BundleWalletClient;
