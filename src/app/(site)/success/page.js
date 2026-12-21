import Link from "next/link";
import React from "react";
import PaymentSuccessTick from "@/components/PaymentSuccessTick";

export const metadata = {
  robots: {
    index: false,
    follow: true,
  },
};

const SuccessPage = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-slate-100 md:mt-28 mt-20 px-4">
      <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center success-card-in">
        <div className="mb-5">
          <PaymentSuccessTick label="Paiement réussi" />
        </div>
        <span className="inline-block rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800 mb-3">
          Paiement réussi
        </span>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Commande passée avec succès !
        </h1>
        <p className="text-gray-600 mb-6 text-sm leading-relaxed">
          Merci pour votre commande.
          <br />
          Elle est en attente de confirmation.
          <br />
          Vous recevrez un courriel dès qu&apos;elle sera validée.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/"
            className="inline-block px-6 py-2.5 bg-pr text-black font-semibold rounded-lg shadow transition hover:brightness-95"
          >
            Retour à l&apos;accueil
          </Link>
          <Link
            href="/profil/mes-commandes"
            className="inline-block px-6 py-2.5 border border-gray-300 text-gray-800 font-semibold rounded-lg transition hover:bg-gray-50"
          >
            Voir mes commandes
          </Link>
        </div>
        <div className="mt-5 border-t border-slate-100 pt-4">
          <Link
            href="/gamification"
            className="inline-flex items-center justify-center rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-900 transition hover:bg-amber-100"
          >
            🎁 Commande passée ? Vérifiez si un tour cadeau vous attend sur la Roue Courteau →
          </Link>
        </div>
      </div>
    </div>
  );
};

export default SuccessPage;
