import React from "react";

export default function PaymentSuccessTick({ label = "Paiement réussi" }) {
  return (
    <div
      role="img"
      aria-label={label}
      className="relative flex items-center justify-center w-20 h-20 mx-auto"
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-full bg-[#22C55E] success-ring-pulse"
      />
      <span className="relative flex items-center justify-center w-20 h-20 rounded-full bg-[#16A34A] shadow-lg success-badge-pop">
        <svg
          className="w-10 h-10 text-white"
          fill="none"
          stroke="currentColor"
          strokeWidth={3}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            className="success-check-draw"
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M5 13l4 4L19 7"
          />
        </svg>
      </span>
    </div>
  );
}
