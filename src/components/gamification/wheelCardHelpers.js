export const polarToCartesian = (cx, cy, r, angleDeg) => {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
};

export const describeSlicePath = (cx, cy, r, startDeg, endDeg) => {
  const start = polarToCartesian(cx, cy, r, endDeg);
  const end = polarToCartesian(cx, cy, r, startDeg);
  const largeArc = endDeg - startDeg <= 180 ? "0" : "1";
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
};

export const formatArcLabel = (label, sweepAngle) => {
  const maxChars = sweepAngle < 28 ? 8 : sweepAngle < 45 ? 11 : 16;
  const clean = String(label || "").trim();
  return clean.length > maxChars ? `${clean.slice(0, maxChars - 1)}…` : clean;
};

export const buildStatusPillText = ({
  isLoggedIn,
  bonusSpins,
  wheel,
  nextEligibleAt,
  formatCooldownCountdown,
}) => {
  if (!isLoggedIn) return "Connexion requise";
  if (bonusSpins > 0) {
    return bonusSpins === 1
      ? "🎁 1 tour cadeau dispo"
      : `🎁 ${bonusSpins} tours cadeaux`;
  }
  if (wheel?.periodicSpinEnabled === false) {
    return "Sur commande";
  }
  return formatCooldownCountdown(nextEligibleAt);
};

export const buildSpinButtonText = ({
  isLoggedIn,
  spinning,
  canSpin,
  bonusSpins,
  wheel,
  nextEligibleAt,
  formatCooldownCountdown,
}) => {
  if (!isLoggedIn) return "Se connecter pour tourner";
  if (spinning) return "La roue tourne...";
  if (bonusSpins > 0 && wheel?.periodicCanSpin === false) {
    return `Utiliser mon tour cadeau (${bonusSpins} dispo)`;
  }
  if (canSpin) return "Tourner la roue";
  if (wheel?.periodicSpinEnabled === false) {
    return "Commandez pour débloquer un tour";
  }
  return formatCooldownCountdown(nextEligibleAt);
};
