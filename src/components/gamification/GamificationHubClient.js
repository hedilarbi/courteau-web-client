"use client";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { IoGiftSharp } from "react-icons/io5";
import Spinner from "@/components/spinner/Spinner";
import { useUser } from "@/context/UserContext";
import { useSmartOffer } from "@/context/SmartOfferContext";
import {
  getMyGamificationRewards,
  getMyWheelSpins,
  getPublicRaffles,
  getPublicWheels,
} from "@/services/GamificationServices";
import InteractiveWheelCard from "./InteractiveWheelCard";
import RafflePublicCard from "./RafflePublicCard";
import RaffleDetailModal from "./RaffleDetailModal";
import GamificationRewardsList from "./GamificationRewardsList";

const GamificationHubClient = () => {
  const router = useRouter();
  const { user } = useUser();
  const { smartOffer, selectSmartOffer, refetchSmartOffer } = useSmartOffer();
  const [tab, setTab] = useState("wheels");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const requested = new URLSearchParams(window.location.search).get("tab");
    if (
      requested === "wheels" ||
      requested === "raffles" ||
      requested === "history"
    ) {
      setTab(requested);
    }
  }, []);
  const [wheels, setWheels] = useState([]);
  const [raffles, setRaffles] = useState([]);
  const [spins, setSpins] = useState([]);
  const [rewards, setRewards] = useState([]);
  const [rewardsSummary, setRewardsSummary] = useState(null);
  const [selectedRaffle, setSelectedRaffle] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadAll = async () => {
    const [wRes, rRes, sRes, rwRes] = await Promise.all([
      getPublicWheels(),
      getPublicRaffles(),
      user?._id
        ? getMyWheelSpins()
        : Promise.resolve({ status: false, data: [] }),
      user?._id
        ? getMyGamificationRewards()
        : Promise.resolve({
            status: false,
            data: { rewards: [], summary: null },
          }),
    ]);
    if (wRes.status) setWheels(Array.isArray(wRes.data) ? wRes.data : []);
    if (rRes.status) setRaffles(Array.isArray(rRes.data) ? rRes.data : []);
    if (sRes.status) setSpins(Array.isArray(sRes.data) ? sRes.data : []);
    if (rwRes.status) {
      setRewards(Array.isArray(rwRes.data?.rewards) ? rwRes.data.rewards : []);
      setRewardsSummary(rwRes.data?.summary || null);
    }
    if (user?._id) {
      refetchSmartOffer?.({ silent: true });
    }
    setLoading(false);
  };

  const handleSpinCompleted = async () => {
    await loadAll();
    await refetchSmartOffer?.();
  };

  const handleActivateReward = (reward) => {
    if (!reward?.offer) return;
    selectSmartOffer(reward.offer);
    router.push("/checkout");
  };

  useEffect(() => {
    loadAll();
  }, [user?._id]);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 font-inter">
      <div className="rounded-2xl bg-black p-6 text-white">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-pr/20 px-3 py-1 text-xs font-bold text-pr">
          <IoGiftSharp size={14} /> Jeux &amp; Récompenses
        </span>
        <h1 className="mt-2 font-bebas-neue text-4xl text-white">
          Roues de la Fortune &amp; Tirages au sort
        </h1>
        <p className="text-sm text-gray-300">
          Tournez la roue pour débloquer des rabais ou participez
          automatiquement aux tirages.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("wheels")}
          className={`rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
            tab === "wheels"
              ? "bg-black text-white"
              : "border border-slate-200 bg-white text-slate-700"
          }`}
        >
          Roues ({wheels.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("raffles")}
          className={`rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
            tab === "raffles"
              ? "bg-black text-white"
              : "border border-slate-200 bg-white text-slate-700"
          }`}
        >
          Tirages au sort ({raffles.length})
        </button>
        {user && (
          <button
            type="button"
            onClick={() => setTab("history")}
            className={`rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
              tab === "history"
                ? "bg-black text-white"
                : "border border-slate-200 bg-white text-slate-700"
            }`}
          >
            Mes gains ({rewardsSummary?.total ?? rewards.length})
          </button>
        )}
      </div>

      {tab === "wheels" &&
        (wheels.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
            Aucune roue active pour le moment.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {wheels.map((w) => (
              <InteractiveWheelCard
                key={w._id}
                wheel={w}
                isLoggedIn={Boolean(user?._id)}
                onSpinCompleted={handleSpinCompleted}
                onViewRewards={(prizeType) =>
                  prizeType === "bundle"
                    ? router.push("/profil/mes-bundles")
                    : setTab("history")
                }
              />
            ))}
          </div>
        ))}

      {tab === "raffles" &&
        (raffles.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
            Aucun tirage en cours pour le moment.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {raffles.map((r) => (
              <RafflePublicCard
                key={r._id}
                raffle={r}
                onSelect={(selected) => setSelectedRaffle(selected)}
              />
            ))}
          </div>
        ))}

      {tab === "history" && (
        <div className="space-y-6">
          <GamificationRewardsList
            rewards={rewards}
            summary={rewardsSummary}
            activeOfferId={smartOffer?._id || null}
            onActivateReward={handleActivateReward}
          />
          <div className="space-y-2 rounded-2xl border border-[#ECE5D9] bg-white p-5">
            <h2 className="mb-2 font-bebas-neue text-xl text-slate-900">
              Historique des lancers
            </h2>
            {spins.length === 0 ? (
              <p className="py-6 text-center text-sm text-gray-500">
                Vous n&apos;avez pas encore tourné de roue.
              </p>
            ) : (
              spins.map((s) => (
                <div
                  key={s._id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-4 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-bold text-slate-900">
                      {s.sliceLabel || s.prizeSummary}
                    </p>
                    <p className="text-slate-500">
                      {s.wheel?.name || "Roue"} ·{" "}
                      {new Date(s.spunAt || s.createdAt).toLocaleDateString(
                        "fr-CA",
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                      {s.spinSource === "order_bonus"
                        ? "Tour commande"
                        : "Tour gratuit"}
                    </span>
                    <span className="font-semibold text-amber-700">
                      {s.prizeSummary}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      <RaffleDetailModal
        raffle={selectedRaffle}
        isLoggedIn={Boolean(user?._id)}
        onClose={() => setSelectedRaffle(null)}
      />
    </div>
  );
};

export default GamificationHubClient;
