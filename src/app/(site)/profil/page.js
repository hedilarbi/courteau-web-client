"use client";
import Spinner from "@/components/spinner/Spinner";
import { useUser } from "@/context/UserContext";
import { getUserInitial } from "@/domain/profile/profileHelpers";
import Link from "next/link";
import React, { useEffect } from "react";
import { FaClockRotateLeft, FaUsers, FaCopy, FaCreditCard } from "react-icons/fa6";
import { FaHeart } from "react-icons/fa";
import { MdLocationPin, MdWorkspacePremium } from "react-icons/md";
import { IoChevronForwardOutline, IoGiftSharp, IoTicketSharp } from "react-icons/io5";
import { useRouter } from "next/navigation";
import { GiTrophyCup } from "react-icons/gi";

const isUserSubscriptionActive = (user) => {
  if (!user) return false;

  const status = String(user?.subscriptionStatus || "")
    .toLowerCase()
    .trim();
  const statusActive = status === "active" || status === "trialing";
  const periodEnd = user?.subscriptionCurrentPeriodEnd
    ? new Date(user.subscriptionCurrentPeriodEnd)
    : null;
  const hasValidPeriodEnd =
    periodEnd instanceof Date && !Number.isNaN(periodEnd.getTime());
  const notExpired = !hasValidPeriodEnd || periodEnd.getTime() > Date.now();

  return Boolean(user?.subscriptionIsActive) || (statusActive && notExpired);
};

const Page = () => {
  const { user, loading } = useUser();

  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push("/connexion");
    }
  }, [loading, router, user]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen md:mt-28 mt-20">
        <Spinner />
      </div>
    );
  }
  if (!user && !loading) {
    return null;
  }

  const shouldShowMySubscriptionEntry = isUserSubscriptionActive(user);

  return (
    <div className="md:mt-28 mt-20 bg-[#F3F4F6] md:px-14 px-4 pt-2 pb-20 relative ">
      <div className="bg-black rounded-xl shadow-md p-4 flex flex-col items-center">
        <div className="md:w-24 md:h-24 h-16 w-16 rounded-full overflow-hidden border-4 border-white mb-2 flex items-center justify-center ">
          <p className="md:text-5xl text-2xl font-bold text-white font-inter uppercase">
            {getUserInitial(user)}
          </p>
        </div>
        <p className="md:text-2xl text-lg font-bold text-white font-inter uppercase">
          {user?.name || "Client"}
        </p>
        <p className="md:text-sm text-xs font-bold text-white font-inter uppercase mt-1">
          {user?.email}
        </p>
        <div className="mt-2 flex items-center gap-1 text-white px-3 py-1 font-semibold font-inter">
          <GiTrophyCup /> {user.fidelity_points}
        </div>
        <Link
          href="/profil/modifier"
          className="mt-4 bg-pr  text-black font-bold py-2 px-4 rounded flex items-center"
        >
          <p className="md:text-sm text-xs font-bold  font-inter uppercase ">
            Modifier le profil
          </p>
        </Link>
      </div>
      <div className="bg-white rounded-xl shadow-md mt-6">
        <Link
          href="/profil/mes-commandes"
          className="flex items-center gap-2  p-3 border-b border-gray-300 "
        >
          <div className="md:w-10 md:h-10 h-8 w-8 text-[#ea580c] rounded-md overflow-hidden  flex items-center justify-center bg-[#ffedd5]">
            <FaClockRotateLeft />
          </div>
          <p className="text-sm font-bold text-black font-inter flex-1 ">
            Historique des commandes
          </p>
          <div className="text-[#9ca3af] ">
            <IoChevronForwardOutline />
          </div>
        </Link>
        <Link
          href="/profil/mes-favoris"
          className="flex items-center gap-2  p-3 border-b border-gray-300 "
        >
          <div className="md:w-10 md:h-10 h-8 w-8 text-[#dc2626] rounded-md overflow-hidden  flex items-center justify-center bg-[#fee2e2]">
            <FaHeart />
          </div>
          <p className="text-sm font-bold text-black font-inter flex-1  ">
            Plats favoris
          </p>
          <div className="text-[#9ca3af] ">
            <IoChevronForwardOutline />
          </div>
        </Link>
        <Link
          href="/profil/mes-adresses"
          className="flex items-center gap-2 p-3 border-b border-gray-300"
        >
          <div className="md:w-10 md:h-10 h-8 w-8 text-[#16a34a] rounded-md overflow-hidden  flex items-center justify-center bg-[#dcfce7]">
            <MdLocationPin />
          </div>
          <p className="text-sm font-bold text-black font-inter flex-1 ">
            Adresses de livraison
          </p>
          <div className="text-[#9ca3af] ">
            <IoChevronForwardOutline />
          </div>
        </Link>
        <Link
          href="/profil/mes-cartes"
          className="flex items-center gap-2 p-3 border-b border-gray-300"
        >
          <div className="md:w-10 md:h-10 h-8 w-8 text-[#0284c7] rounded-md overflow-hidden flex items-center justify-center bg-[#e0f2fe]">
            <FaCreditCard />
          </div>
          <p className="text-sm font-bold text-black font-inter flex-1">
            Mes cartes bancaires
          </p>
          <div className="text-[#9ca3af]">
            <IoChevronForwardOutline />
          </div>
        </Link>
        <Link
          href="/profil/mes-bundles"
          className="flex items-center gap-2 p-3 border-b border-gray-300"
        >
          <div className="md:w-10 md:h-10 h-8 w-8 text-amber-700 rounded-md overflow-hidden flex items-center justify-center bg-amber-100">
            <IoTicketSharp />
          </div>
          <p className="text-sm font-bold text-black font-inter flex-1">
            Mes Forfaits
          </p>
          <div className="text-[#9ca3af]">
            <IoChevronForwardOutline />
          </div>
        </Link>
        <Link
          href="/gamification"
          className="flex items-center gap-2 p-3"
        >
          <div className="md:w-10 md:h-10 h-8 w-8 text-indigo-700 rounded-md overflow-hidden flex items-center justify-center bg-indigo-100">
            <IoGiftSharp />
          </div>
          <p className="text-sm font-bold text-black font-inter flex-1">
            Roues &amp; Tirages au sort
          </p>
          <div className="text-[#9ca3af]">
            <IoChevronForwardOutline />
          </div>
        </Link>
        {shouldShowMySubscriptionEntry && (
          <Link
            href="/profil/mes-abonnements"
            className="flex items-center gap-2 p-3 border-t border-gray-300"
          >
            <div className="md:w-10 md:h-10 h-8 w-8 text-[#7c3aed] rounded-md overflow-hidden flex items-center justify-center bg-[#ede9fe]">
              <MdWorkspacePremium />
            </div>
            <p className="text-sm font-bold text-black font-inter flex-1 ">
              Mes abonnements
            </p>
            <div className="text-[#9ca3af] ">
              <IoChevronForwardOutline />
            </div>
          </Link>
        )}
      </div>

      <div className="bg-white rounded-xl shadow-md mt-6 p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-pr flex items-center justify-center text-black">
              <FaUsers size={24} />
            </div>
            <div>
              <h3 className="text-lg font-bold">Parrainer des amis</h3>
              <p className="text-sm text-gray-500">
                Gagnez 10$ de crédit pour chaque ami parrainé qui passe sa première commande.
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-2 min-w-[200px]">
            <div className="bg-gray-50 p-3 rounded-lg border border-dashed border-gray-300 flex items-center justify-between gap-4">
              <span className="font-mono font-bold tracking-wider text-lg">{user?.referralCode || "------"}</span>
              <button 
                onClick={() => {
                  if (user?.referralCode) {
                    navigator.clipboard.writeText(user.referralCode);
                    alert("Code copié !");
                  }
                }}
                className="text-gray-500 hover:text-black transition-colors"
                title="Copier le code"
              >
                <FaCopy />
              </button>
            </div>
            <div className="flex justify-between items-center px-1">
              <span className="text-xs text-gray-500 font-inter">Crédit disponible :</span>
              <span className="text-sm font-bold text-green-600">{(user?.referralBalance || 0).toFixed(2)}$</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Page;
