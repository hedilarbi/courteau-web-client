// @ts-check

const MESSAGES = /** @type {const} */ ({
  fr: {
    "auth.invalidToken": "Jeton de session invalide.",
    "auth.unauthorized": "Authentification requise.",
    "unsubscribe.invalidJson": "Requête JSON invalide.",
    "unsubscribe.invalidEmail": "Adresse courriel invalide.",
    "unsubscribe.rateLimited":
      "Trop de tentatives. Réessayez dans {retryAfterSeconds}s.",
    "unsubscribe.failed": "Le désabonnement a échoué.",
    "cart.dessertUpsell.badge": "UNE PETITE DOUCEUR ?",
    "cart.dessertUpsell.title": "Laissez-vous tenter par un dessert !",
    "cart.dessertUpsell.subtitle":
      "Il manque une touche sucrée à votre commande. Craquez pour l'un de nos desserts gourmands :",
    "cart.dessertUpsell.fromPrice": "Dès {price}$",
    "cart.dessertUpsell.choose": "Choisir",
    "cart.dessertUpsell.seeAll": "Voir tous les desserts",
    "cart.dessertUpsell.skip": "Non merci, passer au paiement",
    "cart.dessertUpsell.closeLabel": "Fermer la suggestion de dessert",
    "cart.suggestions.badge": "COMPLÉTEZ VOTRE COMMANDE",
    "cart.suggestions.title": "Terminer votre commande",
    "cart.suggestions.subtitle":
      "Ajoutez un produit à votre panier ou passez directement au paiement.",
    "cart.suggestions.fromPrice": "Dès {price}$",
    "cart.suggestions.choose": "Choisir",
    "cart.suggestions.inCartCount": "×{count}",
    "cart.suggestions.proceed": "Non, merci",
    "cart.suggestions.closeLabel": "Fermer les suggestions",
    "cart.suggestions.emptyCategory":
      "Aucun article disponible dans cette catégorie.",
    "cart.suggestions.tabsLabel": "Catégories suggérées",
    "cart.autoGift.badge": "CADEAU AJOUTÉ",
    "cart.autoGift.mysteryBadge": "CADEAU MYSTÈRE DÉBLOQUÉ",
    "cart.autoGift.title": "Votre article offert est dans votre panier !",
    "cart.autoGift.mysteryTitle":
      "Votre cadeau mystère est dans votre panier !",
    "cart.autoGift.subtitle":
      "Il a été ajouté automatiquement à votre commande.",
    "cart.autoGift.freePill": "GRATUIT",
    "cart.autoGift.okButton": "Super, merci !",
    "cart.autoGift.customizeButton": "Personnaliser",
    "cart.autoGift.changeButton": "Changer mon cadeau",
    "cart.autoGift.chooseBadge": "CADEAU DÉBLOQUÉ",
    "cart.autoGift.chooseTitle": "Choisissez votre article offert !",
    "cart.autoGift.chooseMysteryTitle": "Choisissez votre cadeau mystère !",
    "cart.autoGift.chooseSubtitle":
      "Votre cadeau est débloqué ! Allez choisir l'article offert que vous souhaitez ajouter à votre panier.",
    "cart.autoGift.chooseButton": "Choisir mon cadeau",
    "cart.autoGift.laterButton": "Plus tard",
    "favorites.add": "Ajouter aux favoris",
    "favorites.remove": "Retirer des favoris",
    "favorites.added": "Ajouté aux favoris",
    "favorites.removed": "Retiré des favoris",
    "favorites.error":
      "Impossible de mettre à jour vos favoris. Veuillez réessayer.",
    "favorites.empty": "Vous n'avez pas encore de favoris.",
    "orderTracking.pillOrderPrefix": "Suivre #{code}",
    "orderTracking.pillStatusInDelivery": "En livraison",
    "orderTracking.pillStatusReady": "Prête",
    "orderTracking.pillStatusPreparing": "En préparation",
    "orderTracking.pillStatusPending": "En attente",
    "orderTracking.pillMoreBadge": "+{count}",
    "orderTracking.pillFollowAction": "Suivre",
    "orderTracking.cardTitle": "Suivi en direct",
    "orderTracking.refreshButton": "Actualiser",
    "orderTracking.refreshingButton": "Actualisation...",
    "orderTracking.stepConfirmed": "Confirmée",
    "orderTracking.stepPreparing": "Préparation",
    "orderTracking.stepInDelivery": "En livraison",
    "orderTracking.stepDone": "Terminée",
    "orderTracking.distanceLabel": "Distance restante",
    "orderTracking.timeLabel": "Temps restant",
    "orderTracking.toDestination": "vers vous",
    "orderTracking.toRestaurant": "vers le restaurant",
    "orderTracking.imminentEta": "Imminent (< 1 min)",
    "orderTracking.minutesRemaining": "~{minutes} min",
    "orderTracking.positionUnavailable": "Position bientôt disponible",
    "orderTracking.etaUnavailable": "Calcul en cours",
    "orderTracking.pickupReadyAt": "Prête vers {time}",
    "orderTracking.viewMapButton": "Voir sur la carte",
    "orderTracking.courierWaiting": "Assignation du livreur en cours...",
    "orderTracking.mapTitle": "Suivi de votre commande",
    "orderTracking.centerButton": "Centrer",
    "orderTracking.closeButton": "Fermer",
    "orderTracking.markerCourier": "Livreur",
    "orderTracking.markerRestaurant": "Restaurant",
    "orderTracking.markerDestination": "Votre adresse",
    "orderTracking.updatedAt": "Mis à jour à {time}",
    "orderTracking.fetchError":
      "Impossible d'actualiser le suivi pour le moment.",
    "orderTracking.mapUnavailable":
      "La carte interactive n'est pas disponible pour le moment.",
    "orderTracking.mapLoading": "Chargement de la carte...",
    "cart.benefitChoice.triggerTitle": "Mon avantage pour cette commande",
    "cart.benefitChoice.triggerCount": "{count} choix possibles",
    "cart.benefitChoice.triggerCta": "Changer",
    "cart.benefitChoice.triggerLabel": "Changer mon avantage : {label}",
    "cart.benefitChoice.modalTitle": "Choisissez votre avantage",
    "cart.benefitChoice.modalSubtitle":
      "Un seul avantage au choix par commande : un article offert ou un rabais.",
    "cart.benefitChoice.modalAlwaysIncluded":
      "L'article Club du mois, le cadeau d'anniversaire, vos récompenses en points et vos forfaits s'ajoutent toujours.",
    "cart.benefitChoice.newChoiceBanner": "Nouveau choix disponible : {label}",
    "cart.benefitChoice.sourcePersonalized": "Offre personnalisée",
    "cart.benefitChoice.sourceWheel": "Gain de roue",
    "cart.benefitChoice.sourceRaffle": "Gain de tirage",
    "cart.benefitChoice.sourceGlobal": "Offre pour tous",
    "cart.benefitChoice.sourceFirstOrder": "1re commande",
    "cart.benefitChoice.sourceNone": "Sans avantage",
    "cart.benefitChoice.sourceWithType": "{source} · {type}",
    "cart.benefitChoice.typeGift": "Article offert",
    "cart.benefitChoice.typeDiscount": "Rabais",
    "cart.benefitChoice.typePerk": "Bonus",
    "cart.benefitChoice.firstOrderLabel": "−20 % sur votre 1re commande",
    "cart.benefitChoice.noneLabel": "Aucun avantage pour cette commande",
    "cart.benefitChoice.globalFallbackLabel": "Article offert",
    "cart.benefitChoice.offerFallbackLabel": "Offre Courteau",
    "cart.benefitChoice.losesFirstOrderHint":
      "Avec ce choix, vous renoncez au −20 % de votre 1re commande.",
    "cart.benefitChoice.keepsClubHint":
      "Votre rabais Club de −{percent} % reste appliqué.",
    "cart.benefitChoice.selectedBadge": "Choisi",
    "cart.benefitChoice.selectCta": "Choisir",
    "cart.benefitChoice.lockedBadge": "Verrouillé",
    "cart.benefitChoice.lockedRemaining":
      "Plus que {amount} $ pour débloquer ({current} $ / {threshold} $).",
    "cart.benefitChoice.close": "Fermer",
    "cart.benefitChoice.closeLabel": "Fermer la fenêtre des avantages",
    "cart.benefitChoice.perkClubTitle":
      "Votre article Club du mois vous attend",
    "cart.benefitChoice.perkBirthdayTitle":
      "Votre cadeau d'anniversaire vous attend",
    "cart.benefitChoice.perkItemFallback": "Article offert",
    "cart.benefitChoice.perkAddAtCheckout":
      "{item} : ajoutez-le directement à votre panier, il s'ajoute à votre avantage.",
    "cart.benefitChoice.perkAddCta": "Ajouter",
    "cart.benefitChoice.discountExclusionsTitle":
      "Le rabais ne s'applique pas à tout le panier",
    "cart.benefitChoice.discountExclusionsDetail": "Non remisé : {items}.",
    "checkout.promoReplacesBenefit.title":
      "Votre avantage sera retiré de cette commande",
    "checkout.promoReplacesBenefit.notCumulative":
      "Un code promo ne se cumule avec aucun autre avantage (offre personnalisée, offre pour tous, gain de roue ou de tirage, remise 1re commande).",
    "checkout.promoReplacesBenefit.detail":
      "Si vous utilisez ce code promo, votre avantage ne s'appliquera pas à cette commande.",
    "checkout.promoReplacesBenefit.detailWithGift":
      "Si vous utilisez ce code promo, votre article offert sera retiré de votre panier.",
    "checkout.promoReplacesBenefit.keep": "Garder mon avantage",
    "checkout.promoReplacesBenefit.usePromo": "Utiliser le code promo",
  },
});

/**
 * @param {keyof typeof MESSAGES["fr"]} key
 * @param {"fr"} [locale]
 * @param {Record<string, string | number>} [params]
 * @returns {string}
 */
export function translate(key, locale = "fr", params = {}) {
  /** @type {string} */
  let result = MESSAGES[locale][key];
  for (const [paramKey, value] of Object.entries(params)) {
    result = result.replaceAll(`{${paramKey}}`, String(value));
  }
  return result;
}

/** @returns {ReadonlyArray<keyof typeof MESSAGES["fr"]>} */
export function listMessageKeys() {
  return /** @type {ReadonlyArray<keyof typeof MESSAGES["fr"]>} */ (
    Object.keys(MESSAGES.fr)
  );
}
