import React from "react";
import GamificationHubClient from "@/components/gamification/GamificationHubClient";

export const metadata = {
  title: "Jeux & Gains | Casse-Croûte Courteau",
  description: "Tournez nos roues de la fortune et participez aux tirages au sort Courteau.",
};

export default function GamificationPage() {
  return (
    <main className="min-h-screen bg-[#fffdf9] px-4 pb-20 pt-24 md:px-14 md:pt-32">
      <GamificationHubClient />
    </main>
  );
}
