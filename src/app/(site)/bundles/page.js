import React from "react";
import BundlesCatalogClient from "@/components/bundles/BundlesCatalogClient";

export const metadata = {
  title: "Bundles | Casse-Croûte Courteau",
  description:
    "Découvrez nos carnets prépayés et économisez sur vos plats préférés.",
};

export default function BundlesPage() {
  return (
    <main className="min-h-screen bg-[#fffdf9] px-4 pb-20 pt-24 md:px-14 md:pt-32">
      <BundlesCatalogClient />
    </main>
  );
}
