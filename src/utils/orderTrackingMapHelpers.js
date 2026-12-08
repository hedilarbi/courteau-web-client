import { translate } from "@/domain/i18n/messages";

export const FALLBACK_TRACKING_CENTER = { lat: 46.3432, lng: -72.5419 };

const ICON_PATHS = {
  restaurant:
    "M11 9H9V2H7v7H5V2H3v7c0 2.12 1.66 3.84 3.75 3.97V22h2.5v-9.03C11.34 12.84 13 11.12 13 9V2h-2v7zm5-3v8h2.5v8H21V2c-2.76 0-5 2.24-5 4z",
  destination: "M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z",
  courier:
    "M19 7c0-1.1-.9-2-2-2h-3v2h3v2.65L13.52 14H10V9H6c-2.21 0-4 1.79-4 4v3h2c0 1.66 1.34 3 3 3s3-1.34 3-3h4.48L19 10.35V7zM7 17c-.55 0-1-.45-1-1h2c0 .55-.45 1-1 1zM5 6h5v2H5zm14 7c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3zm0 4c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z",
};

function buildMarkerSvgUrl({ bgColor, fgColor, pathData }) {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40">` +
    `<circle cx="20" cy="20" r="18" fill="${bgColor}" stroke="#FFFFFF" stroke-width="2.5"/>` +
    `<g transform="translate(8,8)"><svg width="24" height="24" viewBox="0 0 24 24">` +
    `<path fill="${fgColor}" d="${pathData}"/></svg></g></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export function toLatLngLiteral(point) {
  return point ? { lat: point.latitude, lng: point.longitude } : null;
}

export function fitTrackingMapBounds(google, map, display) {
  if (!google || !map) return;
  const points = [
    toLatLngLiteral(display.courierLocation),
    toLatLngLiteral(display.pickupLocation),
    toLatLngLiteral(display.dropoffLocation),
  ].filter(Boolean);
  if (points.length === 0) return;
  if (points.length === 1) {
    map.setCenter(points[0]);
    map.setZoom(14);
    return;
  }
  const bounds = new google.maps.LatLngBounds();
  points.forEach((pt) => bounds.extend(pt));
  map.fitBounds(bounds, { top: 72, right: 44, bottom: 180, left: 44 });
}

function createIconMarker({
  google,
  map,
  position,
  title,
  bgColor,
  fgColor,
  iconKey,
  zIndex,
}) {
  return new google.maps.Marker({
    map,
    position,
    title,
    zIndex,
    icon: {
      url: buildMarkerSvgUrl({
        bgColor,
        fgColor,
        pathData: ICON_PATHS[iconKey],
      }),
      scaledSize: new google.maps.Size(40, 40),
      anchor: new google.maps.Point(20, 20),
    },
  });
}

export function renderTrackingOverlays({ google, map, display, isCancelled }) {
  const overlays = [];
  const pickup = toLatLngLiteral(display.pickupLocation);
  const dropoff = toLatLngLiteral(display.dropoffLocation);
  const courier = toLatLngLiteral(display.courierLocation);

  if (pickup) {
    overlays.push(
      createIconMarker({
        google,
        map,
        position: pickup,
        title: translate("orderTracking.markerRestaurant"),
        bgColor: "#111827",
        fgColor: "#F7A600",
        iconKey: "restaurant",
        zIndex: 10,
      }),
    );
  }
  if (dropoff) {
    overlays.push(
      createIconMarker({
        google,
        map,
        position: dropoff,
        title: translate("orderTracking.markerDestination"),
        bgColor: "#DC2626",
        fgColor: "#FFFFFF",
        iconKey: "destination",
        zIndex: 20,
      }),
    );
  }
  if (courier) {
    overlays.push(
      createIconMarker({
        google,
        map,
        position: courier,
        title: display.courier?.name || translate("orderTracking.markerCourier"),
        bgColor: "#F7A600",
        fgColor: "#111827",
        iconKey: "courier",
        zIndex: 30,
      }),
    );
  }

  const target = display.targetType === "restaurant" ? pickup : dropoff;
  if (courier && target) {
    const directionsService = new google.maps.DirectionsService();
    const directionsRenderer = new google.maps.DirectionsRenderer({
      map,
      suppressMarkers: true,
      preserveViewport: true,
      polylineOptions: { strokeColor: "#1D4ED8", strokeWeight: 4 },
    });
    overlays.push(directionsRenderer);
    directionsService.route(
      {
        origin: courier,
        destination: target,
        travelMode: google.maps.TravelMode.DRIVING,
      },
      (result, status) => {
        if (isCancelled()) return;
        if (status === "OK" && result) {
          directionsRenderer.setDirections(result);
        } else {
          overlays.push(
            new google.maps.Polyline({
              map,
              path: [courier, target],
              geodesic: true,
              strokeColor: "#1D4ED8",
              strokeOpacity: 0.9,
              strokeWeight: 4,
            }),
          );
        }
      },
    );
  }

  return overlays;
}
