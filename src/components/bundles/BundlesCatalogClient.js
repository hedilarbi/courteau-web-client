"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { IoInformationCircleOutline, IoTicketSharp } from "react-icons/io5";
import Spinner from "@/components/spinner/Spinner";
import { useUser } from "@/context/UserContext";
import { getPublicBundles } from "@/services/BundlesServices";
import { computeBundlePricingTTC } from "@/domain/bundles/bundleClientPolicy";
import BundlePurchaseModal from "./BundlePurchaseModal";

const BundlesCatalogClient = () => {
  const { user } = useUser();
  const router = useRouter();
  const [bundles, setBundles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBundle, setSelectedBundle] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const res = await getPublicBundles();
      if (active && res.status) {
        setBundles(Array.isArray(res.data) ? res.data : []);
      }
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleOpenPurchase = (bundle) => {
    if (!user?._id) {
      router.push("/connexion");
      return;
    }
    setSelectedBundle(bundle);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 font-inter">
      <BundlePurchaseModal
        bundle={selectedBundle}
        onClose={() => setSelectedBundle(null)}
        onPurchased={() => {
          setSelectedBundle(null);
          toast.success("Forfait ajouté à votre portefeuille !");
          router.push("/profil/mes-bundles");
        }}
      />

      <div className="flex flex-col gap-3 rounded-2xl bg-black p-6 text-white sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-pr/20 px-3 py-1 text-xs font-bold text-pr">
            <IoTicketSharp size={14} /> Forfaits
          </span>
          <h1 className="mt-2 font-bebas-neue text-4xl tracking-wide text-white">
            Nos Forfaits
          </h1>
          <p className="text-sm text-gray-300">
            Achetez votre forfait une fois, utilisez vos crédits article par
            article dans vos prochaines commandes.
          </p>
        </div>
        {user && (
          <Link
            href="/profil/mes-bundles"
            className="shrink-0 rounded-xl bg-pr px-4 py-2.5 text-center text-sm font-extrabold text-black hover:brightness-95"
          >
            Voir mes forfaits
          </Link>
        )}
      </div>

      <div
        data-testid="bundles-explainer-card"
        className="flex items-start gap-3 rounded-2xl border border-[#E8DEC8] bg-[#FBF7EE] p-4"
      >
        <IoInformationCircleOutline
          size={20}
          className="mt-0.5 shrink-0 text-[#9A6B00]"
          aria-hidden="true"
        />
        <div>
          <p className="text-sm font-bold text-[#1A1714]">
            C&apos;est quoi un forfait ?
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-[#6E6659]">
            Achetez plusieurs articles à l&apos;avance à prix réduit. Vos
            crédits restent dans votre compte et s&apos;utilisent en un clic au
            panier quand vous commandez.
          </p>
        </div>
      </div>

      {bundles.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
          Aucun forfait disponible pour le moment.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {bundles.map((bundle) => {
            const pricing = computeBundlePricingTTC(
              bundle.pricing?.subtotalHT ?? bundle.priceHT ?? 0,
            );
            return (
              <div
                key={bundle._id}
                className="flex flex-col justify-between rounded-2xl border border-[#ECE5D9] bg-white p-5 shadow-sm"
              >
                <div>
                  {bundle.image && (
                    <img
                      src={bundle.image}
                      alt={bundle.name}
                      className="mb-4 h-44 w-full rounded-xl object-cover"
                    />
                  )}
                  <h2 className="text-xl font-extrabold text-slate-900">
                    {bundle.name}
                  </h2>
                  {bundle.description && (
                    <p className="mt-1 text-xs text-slate-600">
                      {bundle.description}
                    </p>
                  )}

                  <ul className="mt-3 space-y-1.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                    {(bundle.items || []).map((entry, idx) => (
                      <li
                        key={`${entry?.item?._id || "item"}-${idx}`}
                        className="flex justify-between"
                      >
                        <span className="font-semibold">
                          {entry.quantity} × {entry.item?.name || "Article"}
                        </span>
                        <span className="text-slate-500">
                          {entry.size || ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 border-t border-slate-100 pt-3">
                  <div className="flex items-baseline justify-between">
                    <div>
                      <span className="text-2xl font-extrabold text-slate-900">
                        {pricing.subtotalHT.toFixed(2)} $
                      </span>
                      <p className="text-[11px] text-slate-500">
                        soit {pricing.totalTTC.toFixed(2)} $ TTC
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleOpenPurchase(bundle)}
                      className="rounded-xl bg-pr px-4 py-2 text-xs font-extrabold text-black hover:brightness-95 cursor-pointer"
                    >
                      Acheter
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default BundlesCatalogClient;
