let mapsPromise = null;

/**
 * Loads the Google Maps JavaScript SDK once in the browser.
 * @returns {Promise<typeof window.google>}
 */
export function loadGoogleMapsApi() {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Google Maps requires a browser context."));
  }
  if (window.google?.maps) {
    return Promise.resolve(window.google);
  }
  if (mapsPromise) return mapsPromise;

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "";
  if (!apiKey) {
    return Promise.reject(
      new Error("Google Maps API key is not configured on this client."),
    );
  }

  mapsPromise = new Promise((resolve, reject) => {
    const existingScript = document.querySelector(
      'script[data-courteau-google-maps="true"]',
    );
    if (existingScript) {
      existingScript.addEventListener("load", () => resolve(window.google));
      existingScript.addEventListener("error", () => {
        mapsPromise = null;
        reject(new Error("Failed to load Google Maps script."));
      });
      return;
    }

    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      apiKey,
    )}&language=fr`;
    script.async = true;
    script.defer = true;
    script.dataset.courteauGoogleMaps = "true";
    script.onload = () => {
      if (window.google?.maps) {
        resolve(window.google);
      } else {
        mapsPromise = null;
        reject(new Error("Google Maps loaded without maps namespace."));
      }
    };
    script.onerror = () => {
      mapsPromise = null;
      reject(new Error("Failed to load Google Maps script."));
    };
    document.head.appendChild(script);
  });

  return mapsPromise;
}
