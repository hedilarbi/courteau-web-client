"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FaGift, FaStar } from "react-icons/fa";
import Spinner from "@/components/spinner/Spinner";
import { useUser } from "@/context/UserContext";
import { useSmartOffer } from "@/context/SmartOfferContext";
import { getMyBundleWallet } from "@/services/BundlesServices";
import {
  getMyGamificationRewards,
  getPublicRaffles,
  getPublicWheels,
} from "@/services/GamificationServices";
import { getUserSubscription } from "@/services/SubscriptionServices";
import { buildAdvantagesSummary } from "@/domain/advantages/advantagesListingPolicy";
import RaffleDetailModal from "@/components/gamification/RaffleDetailModal";
import GamificationRewardsList from "@/components/gamification/GamificationRewardsList";
import AdvantagesRaffleCard from "./AdvantagesRaffleCard";
import {
  AdvantagesBundlesAndClubSection,
  AdvantagesSmartOfferDarkCard,
} from "./AdvantagesOfferAndRewardsSection";

const AdvantagesHubClient = () => {
  const router = useRouter();
  const { user } = useUser();
  const { smartOffer, selectSmartOffer } = useSmartOffer();
  const [wheels, setWheels] = useState([]);
  const [raffles, setRaffles] = useState([]);
  const [rewards, setRewards] = useState([]);
  const [rewardsSummary, setRewardsSummary] = useState(null);
  const [bundles, setBundles] = useState([]);
  const [subscription, setSubscription] = useState(null);
  const [selectedRaffle, setSelectedRaffle] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      const uid = user?._id || user?.id;
      const [wRes, rRes, rwRes, bRes, sRes] = await Promise.all([
        getPublicWheels(),
        getPublicRaffles(),
        uid
          ? getMyGamificationRewards()
          : Promise.resolve({ status: false, data: {} }),
        uid
          ? getMyBundleWallet()
          : Promise.resolve({ status: false, data: [] }),
        uid
          ? getUserSubscription(uid)
          : Promise.resolve({ status: false, data: null }),
      ]);
      if (!active) return;
      if (wRes.status) setWheels(Array.isArray(wRes.data) ? wRes.data : []);
      if (rRes.status) setRaffles(Array.isArray(rRes.data) ? rRes.data : []);
      if (rwRes.status) {
        setRewards(
          Array.isArray(rwRes.data?.rewards) ? rwRes.data.rewards : [],
        );
        setRewardsSummary(rwRes.data?.summary || null);
      }
      if (bRes.status) setBundles(Array.isArray(bRes.data) ? bRes.data : []);
      if (sRes.status) setSubscription(sRes.data || null);
      setLoading(false);
    };
    loadData();
    return () => {
      active = false;
    };
  }, [user?._id, user?.id]);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  }

  const summary = buildAdvantagesSummary({
    user,
    smartOffer,
    rewards,
    raffles,
    wheels,
    bundles,
    subscription,
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6 font-inter">
      <div className="flex flex-col gap-4 rounded-2xl bg-[#151513] p-6 text-white sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-bebas-neue text-4xl tracking-wide text-white">
            Mes Avantages Courteau
          </h1>
          <p className="text-sm text-white/75">
            Points fidélité, roue de la fortune, tirages au sort, offres actives
            et bundles.
          </p>
        </div>
        <Link
          href={summary.isLoggedIn ? "/profil" : "/connexion"}
          className="flex shrink-0 items-center gap-3 rounded-xl border border-pr/40 bg-white/5 px-4 py-3 hover:border-pr"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-pr text-black">
            <FaStar size={18} />
          </span>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-pr">
              {summary.isLoggedIn ? "Mes points" : "Fidélité"}
            </p>
            <p className="font-bebas-neue text-2xl leading-none text-white">
              {summary.isLoggedIn ? `${summary.points} PTS` : "Se connecter"}
            </p>
          </div>
        </Link>
      </div>

      <Link
        href="/gamification"
        data-testid="advantages-wheel-banner"
        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-[#F7A600] bg-gradient-to-r from-[#1A1714] to-[#2B2214] p-5 text-white shadow-md transition hover:-translate-y-0.5"
      >
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-pr text-black">
            <FaGift size={22} />
          </div>
          <div>
            <h2 className="font-bebas-neue text-2xl tracking-wide text-white">
              La Roue Courteau
            </h2>
            <p className="text-xs text-amber-100/80">
              {summary.wheels.length > 0
                ? `${summary.wheels.length} roue(s) active(s) — tentez de gagner des rabais et plats gratuits.`
                : "Tournez la roue pour remporter des rabais et des plats offerts."}
            </p>
          </div>
        </div>
        <span className="rounded-xl bg-pr px-4 py-2 text-xs font-extrabold text-black">
          {summary.availableSpinsCount > 0
            ? `${summary.availableSpinsCount} tour(s) dispo →`
            : "Jouer maintenant →"}
        </span>
      </Link>

      <AdvantagesSmartOfferDarkCard smartOffer={summary.smartOffer} />

      {summary.activeRaffles.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bebas-neue text-2xl text-slate-900">
              Tirages au sort en cours
            </h2>
            <Link
              href="/gamification?tab=raffles"
              className="text-xs font-extrabold text-amber-700 hover:underline"
            >
              Tous les tirages →
            </Link>
          </div>
          <div className="space-y-3">
            {summary.activeRaffles.map((raffle) => (
              <AdvantagesRaffleCard
                key={raffle._id}
                raffle={raffle}
                onSelect={(r) => setSelectedRaffle(r)}
              />
            ))}
          </div>
        </section>
      )}

      {summary.activeRewards.length > 0 && (
        <GamificationRewardsList
          rewards={summary.activeRewards}
          summary={rewardsSummary}
          activeOfferId={smartOffer?._id || null}
          onActivateReward={(reward) => {
            if (!reward?.offer) return;
            selectSmartOffer(reward.offer);
            router.push("/menu");
          }}
        />
      )}

      <AdvantagesBundlesAndClubSection
        bundles={summary.activeBundles}
        isClubActive={summary.isClubActive}
        isLoggedIn={summary.isLoggedIn}
      />

      <RaffleDetailModal
        raffle={selectedRaffle}
        isLoggedIn={summary.isLoggedIn}
        onClose={() => setSelectedRaffle(null)}
      />
    </div>
  );
};

export default AdvantagesHubClient;
