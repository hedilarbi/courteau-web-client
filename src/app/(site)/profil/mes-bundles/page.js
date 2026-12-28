import React from "react";
import BundleWalletClient from "@/components/bundles/BundleWalletClient";

export const metadata = {
  title: "Mes Forfaits | Casse-Croûte Courteau",
};

export default function MyBundlesPage() {
  return (
    <div className="min-h-screen bg-[#F3F4F6] px-4 pb-20 pt-24 md:px-14 md:pt-32">
      <BundleWalletClient />
    </div>
  );
}
