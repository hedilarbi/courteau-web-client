"use client";
import React, { useEffect, useMemo, useState } from "react";
import { useUser } from "@/context/UserContext";
import { useHomeModalsQueue } from "@/context/HomeModalsQueueContext";
import {
  getPublicRaffles,
  markRaffleWinnerCelebrationSeen,
} from "@/services/GamificationServices";
import {
  buildRaffleWinnerPrizeAnnouncement,
  buildRaffleWinnerSeenKey,
  findRecentWonRaffles,
  pickFirstUnseenWonRaffle,
  resolveRaffleWinnerTarget,
} from "@/domain/gamification/raffleWinnerAnnouncementPolicy";
import RaffleWinnerCelebrationModal from "./RaffleWinnerCelebrationModal";

const readSeenRaffleIds = (userId, wonRaffles) => {
  const seen = new Set();
  if (typeof window === "undefined" || !userId) return seen;
  try {
    wonRaffles.forEach((raffle) => {
      const key = buildRaffleWinnerSeenKey(userId, raffle?._id);
      if (key && window.localStorage.getItem(key) === "1") {
        seen.add(String(raffle._id));
      }
    });
  } catch {
    return seen;
  }
  return seen;
};

const markRaffleWinnerSeen = (userId, raffleId) => {
  if (typeof window === "undefined") return;
  const key = buildRaffleWinnerSeenKey(userId, raffleId);
  if (!key) return;
  try {
    window.localStorage.setItem(key, "1");
  } catch {
    // Private browsing or quota errors must never break Home rendering.
  }
};

const HomeRaffleWinnerAnnouncement = () => {
  const { user } = useUser();
  const { activeModalType, registerCandidate, markDismissed } =
    useHomeModalsQueue();
  const userId = user?._id || user?.id || null;
  const [raffles, setRaffles] = useState([]);
  const [modalRaffle, setModalRaffle] = useState(null);

  useEffect(() => {
    if (!userId) {
      setRaffles([]);
      setModalRaffle(null);
      return undefined;
    }
    let active = true;
    getPublicRaffles().then((res) => {
      if (!active) return;
      setRaffles(res?.status && Array.isArray(res.data) ? res.data : []);
    });
    return () => {
      active = false;
    };
  }, [userId]);

  const wonRaffles = useMemo(() => findRecentWonRaffles(raffles), [raffles]);

  useEffect(() => {
    if (!userId || wonRaffles.length === 0) {
      registerCandidate("raffle_winner", false);
      return;
    }
    const seenIds = readSeenRaffleIds(userId, wonRaffles);
    const unseen = pickFirstUnseenWonRaffle(wonRaffles, seenIds);
    if (!unseen) {
      registerCandidate("raffle_winner", false);
      return;
    }
    setModalRaffle(unseen);
    registerCandidate("raffle_winner", true);
  }, [registerCandidate, userId, wonRaffles]);

  useEffect(() => {
    if (activeModalType !== "raffle_winner" || !modalRaffle || !userId) return;
    markRaffleWinnerSeen(userId, modalRaffle._id);
    markRaffleWinnerCelebrationSeen(modalRaffle._id).catch(() => {});
  }, [activeModalType, modalRaffle, userId]);

  if (!modalRaffle || activeModalType !== "raffle_winner") return null;

  const modalTarget = resolveRaffleWinnerTarget(modalRaffle?.prize?.type);

  return (
    <RaffleWinnerCelebrationModal
      raffle={modalRaffle}
      prizeAnnouncement={buildRaffleWinnerPrizeAnnouncement(modalRaffle)}
      ctaHref={modalTarget.webHref}
      onClose={() => {
        setModalRaffle(null);
        registerCandidate("raffle_winner", false);
        markDismissed("raffle_winner");
      }}
    />
  );
};

export default HomeRaffleWinnerAnnouncement;
