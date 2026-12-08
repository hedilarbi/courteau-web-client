// @ts-check

const EARTH_RADIUS_KM = 6371;
const TERMINAL_STATUSES = new Set([
  "terminée",
  "terminee",
  "livreé",
  "livrée",
  "livree",
  "annulé",
  "annule",
  "fini",
  "canceled",
  "cancelled",
  "delivered",
]);
const PICKUP_ONLY_TERMINAL_STATUSES = new Set(["ramassé", "ramasse"]);
const IN_TRANSIT_UBER_STATUSES = new Set(["dropoff", "pickup_complete"]);
const READY_ORDER_STATUSES = new Set([
  "en livraison",
  "prête",
  "prete",
  "ramassé",
  "ramasse",
]);
const PICKUP_UBER_STATUSES = new Set([
  "pickup",
  "courier_assigned",
  "courier_at_pickup",
]);
const HIDDEN_PILL_PREFIXES = [
  "/checkout",
  "/success",
  "/connexion",
  "/inscription",
  "/otp",
  "/completer-profil",
];

/** @param {unknown} v */
const norm = (v) =>
  String(v || "")
    .toLowerCase()
    .trim();

/** @param {Array<unknown>} candidates */
function pickFirst(candidates) {
  for (const item of candidates) {
    if (item !== undefined && item !== null && item !== "") return item;
  }
  return null;
}

/** @param {Record<string, unknown>} obj */
function readRawLatLng(obj) {
  if (Array.isArray(obj.coordinates) && obj.coordinates.length >= 2) {
    return [obj.coordinates[1], obj.coordinates[0]];
  }
  return [
    pickFirst([obj.lat, obj.latitude]),
    pickFirst([obj.lng, obj.longitude]),
  ];
}

/**
 * @param {unknown} status
 * @param {unknown} [orderType]
 */
export function isActiveCustomerOrderStatus(status, orderType = "") {
  const normalized = norm(status);
  if (!normalized || TERMINAL_STATUSES.has(normalized)) return false;
  if (PICKUP_ONLY_TERMINAL_STATUSES.has(normalized)) {
    return norm(orderType) === "delivery";
  }
  return true;
}

/** @param {unknown} source */
export function extractLatLng(source) {
  if (!source || typeof source !== "object") return null;
  const [rawLat, rawLng] = readRawLatLng(
    /** @type {Record<string, unknown>} */ (source),
  );
  if (rawLat === null || rawLng === null) return null;

  const latitude = Number(rawLat);
  const longitude = Number(rawLng);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  return { latitude, longitude };
}

/**
 * Computes Haversine distance in km between two points.
 * @param {unknown} origin
 * @param {unknown} destination
 */
export function calculateDistanceKm(origin, destination) {
  const from = extractLatLng(origin);
  const to = extractLatLng(destination);
  if (!from || !to) return null;

  /** @param {number} deg */
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(to.latitude - from.latitude);
  const dLng = toRad(to.longitude - from.longitude);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(from.latitude)) *
      Math.cos(toRad(to.latitude)) *
      Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_KM * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

/**
 * Formats km distance for customer UI (`< 100 m`, `XXX m`, `X,X km`).
 * @param {number | null | undefined} distanceKm
 * @param {string} [locale]
 */
export function formatDistance(distanceKm, locale = "fr") {
  if (
    typeof distanceKm !== "number" ||
    !Number.isFinite(distanceKm) ||
    distanceKm < 0
  ) {
    return "";
  }
  if (distanceKm < 0.1) return "< 100 m";
  if (distanceKm < 1) {
    return `${Math.max(100, Math.round((distanceKm * 1000) / 50) * 50)} m`;
  }
  const fixed = distanceKm.toFixed(1);
  return `${locale === "en" ? fixed : fixed.replace(".", ",")} km`;
}

/**
 * @param {string | Date | null | undefined} etaIso
 * @param {number} [nowMs]
 */
export function computeRemainingMinutes(etaIso, nowMs = Date.now()) {
  if (!etaIso) return null;
  const etaMs =
    etaIso instanceof Date
      ? etaIso.getTime()
      : new Date(String(etaIso)).getTime();
  if (!Number.isFinite(etaMs)) return null;
  const diffMs = etaMs - nowMs;
  return diffMs <= 0 ? 0 : Math.ceil(diffMs / 60000);
}

/** @param {Record<string, any>} order */
function scoreActiveOrder(order) {
  const status = norm(order?.status);
  if (status === "en livraison" || PICKUP_ONLY_TERMINAL_STATUSES.has(status)) {
    return 3;
  }
  if (status === "prête" || status === "prete") return 2;
  return 1;
}

/** @param {Array<Record<string, any>> | null | undefined} orders */
export function pickPrimaryActiveOrder(orders) {
  if (!Array.isArray(orders) || orders.length === 0) return null;
  const active = orders.filter((item) =>
    isActiveCustomerOrderStatus(item?.status, item?.type),
  );
  if (active.length === 0) return null;

  return (
    [...active].sort((a, b) => {
      const diff = scoreActiveOrder(b) - scoreActiveOrder(a);
      if (diff !== 0) return diff;
      return (
        new Date(b.createdAt || 0).getTime() -
        new Date(a.createdAt || 0).getTime()
      );
    })[0] || null
  );
}

/**
 * @param {unknown} status
 * @param {unknown} confirmed
 * @param {unknown} [uberStatus]
 */
export function resolveOrderTrackingStepIndex(
  status,
  confirmed,
  uberStatus = "",
) {
  const uber = norm(uberStatus);
  const normalized = norm(status);
  if (uber === "delivered" || TERMINAL_STATUSES.has(normalized)) return 3;
  if (
    IN_TRANSIT_UBER_STATUSES.has(uber) ||
    READY_ORDER_STATUSES.has(normalized)
  ) {
    return 2;
  }
  if (confirmed === false) return -1;
  return normalized === "en cours" ? 1 : 0;
}

/**
 * @param {string | null | undefined} pathname
 * @param {string | null | undefined} primaryOrderId
 */
export function shouldHideWebFloatingOrderPill(pathname, primaryOrderId) {
  const normalized = String(pathname || "").trim();
  if (!normalized) return false;
  if (HIDDEN_PILL_PREFIXES.some((prefix) => normalized.startsWith(prefix)))
    return true;
  return Boolean(
    primaryOrderId && normalized === `/profil/mes-commandes/${primaryOrderId}`,
  );
}

/**
 * @param {Record<string, any>} tracking
 * @param {{ latitude: number, longitude: number } | null} courierLocation
 */
function buildClientCourier(tracking, courierLocation) {
  if (!tracking.courier) return null;
  return {
    name: String(tracking.courier.name || "").trim(),
    vehicleLabel: String(tracking.courier.vehicleLabel || "").trim(),
    imgHref: String(tracking.courier.imgHref || "").trim(),
    location: courierLocation,
  };
}

/** @param {{ tracking: Record<string, any>, order: Record<string, any> }} params */
function resolveTrackingTargets({ tracking, order }) {
  const restaurant = order.restaurant ?? {};
  const isPickup = PICKUP_UBER_STATUSES.has(
    norm(pickFirst([tracking.uberStatus, order.uber_status, ""])),
  );
  const pickupLocation = extractLatLng(
    pickFirst([tracking.pickupLocation, restaurant.location]),
  );
  const dropoffLocation = extractLatLng(
    pickFirst([tracking.dropoffLocation, order.coords]),
  );
  const targetPoint = isPickup ? pickupLocation : dropoffLocation;
  const targetEta = /** @type {string | Date | null} */ (
    isPickup
      ? pickFirst([tracking.pickupEta, order.uber_pickup_eta])
      : pickFirst([tracking.dropoffEta, order.uber_dropoff_eta])
  );
  const targetType = isPickup ? "restaurant" : "destination";
  return {
    targetType,
    pickupLocation,
    dropoffLocation,
    targetPoint,
    targetEta,
  };
}

/** @param {{ tracking?: Record<string, any> | null, order?: Record<string, any> | null, nowMs?: number, locale?: string }} params */
export function buildClientTrackingDisplay({
  tracking = null,
  order = null,
  nowMs = Date.now(),
  locale = "fr",
}) {
  const safeTracking = tracking ?? {};
  const safeOrder = order ?? {};
  const courierLocation = extractLatLng(safeTracking.courier?.location);
  const targets = resolveTrackingTargets({
    tracking: safeTracking,
    order: safeOrder,
  });
  const remainingDistanceKm = calculateDistanceKm(
    courierLocation,
    targets.targetPoint,
  );
  return {
    targetType: targets.targetType,
    courier: buildClientCourier(safeTracking, courierLocation),
    courierLocation,
    pickupLocation: targets.pickupLocation,
    dropoffLocation: targets.dropoffLocation,
    remainingDistanceKm,
    remainingDistanceLabel: formatDistance(remainingDistanceKm, locale),
    targetEta: targets.targetEta,
    remainingMinutes: computeRemainingMinutes(targets.targetEta, nowMs),
    isImminent: Boolean(
      pickFirst([safeTracking.isImminent, safeOrder.uber_courier_imminent]),
    ),
  };
}
