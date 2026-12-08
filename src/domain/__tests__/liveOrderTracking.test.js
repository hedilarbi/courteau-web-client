import {
  buildClientTrackingDisplay,
  calculateDistanceKm,
  computeRemainingMinutes,
  extractLatLng,
  formatDistance,
  isActiveCustomerOrderStatus,
  pickPrimaryActiveOrder,
  resolveOrderTrackingStepIndex,
  shouldHideWebFloatingOrderPill,
} from "../order/liveOrderTracking";

describe("web liveOrderTracking domain module", () => {
  test("extracts coordinates from GeoJSON and lat/lng objects and rejects invalid ranges", () => {
    expect(extractLatLng({ lat: 46.35, lng: -72.54 })).toEqual({
      latitude: 46.35,
      longitude: -72.54,
    });
    expect(extractLatLng({ coordinates: [-72.54, 46.35] })).toEqual({
      latitude: 46.35,
      longitude: -72.54,
    });
    expect(extractLatLng({ latitude: 95, longitude: 0 })).toBeNull();
    expect(extractLatLng(null)).toBeNull();
  });

  test("calculates Haversine distance and formats metric labels in fr/en", () => {
    const km = calculateDistanceKm(
      { lat: 46.3432, lng: -72.5419 },
      { lat: 46.3522, lng: -72.5419 },
    );
    expect(km).toBeCloseTo(1.0, 1);
    expect(formatDistance(0.05, "fr")).toBe("< 100 m");
    expect(formatDistance(0.37, "fr")).toBe("350 m");
    expect(formatDistance(2.44, "fr")).toBe("2,4 km");
    expect(formatDistance(2.44, "en")).toBe("2.4 km");
  });

  test("prioritizes active orders and resolves step index and pill visibility", () => {
    expect(isActiveCustomerOrderStatus("Terminée")).toBe(false);
    expect(isActiveCustomerOrderStatus("En Livraison")).toBe(true);
    expect(isActiveCustomerOrderStatus("Ramassé", "delivery")).toBe(true);
    expect(isActiveCustomerOrderStatus("Ramassé", "pick up")).toBe(false);

    const primary = pickPrimaryActiveOrder([
      { _id: "1", status: "En cours", createdAt: "2026-12-07T16:10:00Z" },
      { _id: "2", status: "En Livraison", createdAt: "2026-12-07T16:00:00Z" },
      { _id: "3", status: "Terminée", createdAt: "2026-12-07T16:20:00Z" },
    ]);
    expect(primary?._id).toBe("2");

    expect(resolveOrderTrackingStepIndex("En cours", false)).toBe(-1);
    expect(resolveOrderTrackingStepIndex("En cours", true)).toBe(1);
    expect(resolveOrderTrackingStepIndex("En cours", true, "dropoff")).toBe(2);
    expect(resolveOrderTrackingStepIndex("En cours", true, "delivered")).toBe(
      3,
    );
    expect(resolveOrderTrackingStepIndex("En cours", true, "dropoff")).toBe(2);
    expect(resolveOrderTrackingStepIndex("En cours", true, "delivered")).toBe(
      3,
    );
    expect(resolveOrderTrackingStepIndex("En livraison", true)).toBe(2);
    expect(resolveOrderTrackingStepIndex("Terminée", true)).toBe(3);

    expect(shouldHideWebFloatingOrderPill("/checkout", "2")).toBe(true);
    expect(shouldHideWebFloatingOrderPill("/profil/mes-commandes/2", "2")).toBe(
      true,
    );
    expect(shouldHideWebFloatingOrderPill("/menu", "2")).toBe(false);
  });

  test("computes distance and ETA display without external Uber tracking button fields", () => {
    const now = Date.parse("2026-12-07T17:00:00.000Z");
    expect(computeRemainingMinutes("2026-12-07T17:05:10.000Z", now)).toBe(6);

    const display = buildClientTrackingDisplay({
      tracking: {
        uberStatus: "dropoff",
        dropoffEta: "2026-12-07T17:06:00.000Z",
        isImminent: false,
        pickupLocation: { lat: 46.35, lng: -72.55 },
        dropoffLocation: { lat: 46.37, lng: -72.55 },
        courier: {
          name: "Marc L.",
          vehicleLabel: "Scooter",
          location: { lat: 46.361, lng: -72.55 },
        },
      },
      order: { _id: "ord_1" },
      nowMs: now,
      locale: "fr",
    });

    expect(display.targetType).toBe("destination");
    expect(display.remainingMinutes).toBe(6);
    expect(display.remainingDistanceLabel).toBe("1,0 km");
    expect(display.courier?.name).toBe("Marc L.");
  });
});
