import React from "react";
import AdvantagesHubClient from "@/components/advantages/AdvantagesHubClient";

export const metadata = {
  title: "Mes Avantages | Casse-Croûte Courteau",
  description:
    "Retrouvez vos points fidélité, offres personnalisées, tirages au sort, roues de la fortune et carnets bundles.",
};

export default function AvantagesPage() {
  return (
    <main className="min-h-screen bg-[#fffdf9] px-4 pb-20 pt-24 md:px-14 md:pt-32">
      <AdvantagesHubClient />
    </main>
  );
}
