"use client";
import React, { useState } from "react";
import {
  CardElement,
  Elements,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { MdClose } from "react-icons/md";
import {
  confirmBundlePurchase,
  createBundlePurchaseIntent,
} from "@/services/BundlesServices";
import { computeBundlePricingTTC } from "@/domain/bundles/bundleClientPolicy";

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLIC_KEY);

const BundleCheckoutInner = ({ bundle, onSuccess, onClose }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [isPaying, setIsPaying] = useState(false);
  const [error, setError] = useState(null);
  const [pendingPaymentIntentId, setPendingPaymentIntentId] = useState(null);

  React.useEffect(() => {
    setPendingPaymentIntentId(null);
    setError(null);
  }, [bundle?._id]);

  const pricing = computeBundlePricingTTC(
    bundle?.pricing?.subtotalHT ?? bundle?.priceHT ?? 0,
  );

  const finalizePaymentIntent = async (intentId) => {
    const confirmRes = await confirmBundlePurchase(bundle._id, intentId);
    setIsPaying(false);
    if (!confirmRes.status) {
      setError(confirmRes.message || "Confirmation du forfait échouée.");
      return;
    }
    setPendingPaymentIntentId(null);
    onSuccess(confirmRes.data);
  };

  const handlePay = async (e) => {
    e.preventDefault();
    if (isPaying || !stripe || !elements) return;
    setIsPaying(true);
    setError(null);

    if (pendingPaymentIntentId) {
      await finalizePaymentIntent(pendingPaymentIntentId);
      return;
    }

    const card = elements.getElement(CardElement);
    if (!card) {
      setIsPaying(false);
      setError("Formulaire carte introuvable.");
      return;
    }

    const intentRes = await createBundlePurchaseIntent(bundle._id);
    if (!intentRes.status || !intentRes.data?.clientSecret) {
      setIsPaying(false);
      setError(intentRes.message || "Impossible d'initialiser le paiement.");
      return;
    }

    const result = await stripe.confirmCardPayment(
      intentRes.data.clientSecret,
      {
        payment_method: { card },
      },
    );
    if (result.error) {
      setIsPaying(false);
      setError(result.error.message || "Paiement refusé.");
      return;
    }

    const confirmedIntentId =
      result.paymentIntent?.id || intentRes.data.paymentIntentId;
    setPendingPaymentIntentId(confirmedIntentId);
    await finalizePaymentIntent(confirmedIntentId);
  };

  return (
    <form onSubmit={handlePay} className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm space-y-1">
        <div className="flex justify-between text-slate-600">
          <span>Sous-total</span>
          <span>{pricing.subtotalHT.toFixed(2)} $</span>
        </div>
        <div className="flex justify-between text-slate-600">
          <span>TPS (5%)</span>
          <span>{pricing.tps.toFixed(2)} $</span>
        </div>
        <div className="flex justify-between text-slate-600">
          <span>TVQ (9.975%)</span>
          <span>{pricing.tvq.toFixed(2)} $</span>
        </div>
        <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-extrabold text-slate-900">
          <span>Total TTC</span>
          <span>{pricing.totalTTC.toFixed(2)} $</span>
        </div>
      </div>

      <div className="rounded-xl border border-slate-300 bg-white p-3.5">
        <CardElement options={{ hidePostalCode: true }} />
      </div>

      {pendingPaymentIntentId && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
          Votre carte a déjà été débitée, mais la connexion a été interrompue.
          Cliquez ci-dessous pour finaliser l&apos;ajout de votre forfait sans
          nouveau débit.
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      <div className="flex gap-2.5">
        <button
          type="button"
          onClick={onClose}
          disabled={isPaying}
          className="flex-1 rounded-xl border border-slate-300 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
        >
          Annuler
        </button>
        <button
          type="submit"
          disabled={isPaying || !stripe}
          className="flex-1 rounded-xl bg-pr py-2.5 text-sm font-extrabold text-black hover:brightness-95 disabled:opacity-50 cursor-pointer"
        >
          {isPaying
            ? "Paiement..."
            : pendingPaymentIntentId
              ? "Finaliser la confirmation"
              : `Payer ${pricing.totalTTC.toFixed(2)} $`}
        </button>
      </div>
    </form>
  );
};

const BundlePurchaseModal = ({ bundle, onClose, onPurchased }) => {
  if (!bundle) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bundle-purchase-title"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl font-inter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2
              id="bundle-purchase-title"
              className="text-lg font-extrabold text-slate-900"
            >
              Acheter {bundle.name}
            </h2>
            <p className="text-xs text-slate-500">
              Crédits prépayés utilisables sur vos prochaines commandes.
            </p>
          </div>
          <button
            type="button"
            aria-label="Fermer"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <MdClose size={22} />
          </button>
        </div>

        <Elements stripe={stripePromise}>
          <BundleCheckoutInner
            bundle={bundle}
            onClose={onClose}
            onSuccess={onPurchased}
          />
        </Elements>
      </div>
    </div>
  );
};

export default BundlePurchaseModal;
