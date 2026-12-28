import axios from "axios";
import { getToken } from "@/app/actions";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const getAuthHeaders = async () => {
  const token = await getToken();
  return token?.value ? { Authorization: `Bearer ${token.value}` } : {};
};

const mapSuccess = (response) => ({
  status: true,
  data: response?.data?.data ?? null,
  message: response?.data?.message || "",
});

const mapError = (error, fallbackMessage) => ({
  status: false,
  isNetworkError: !error?.response,
  statusCode: error?.response?.status ?? null,
  data: error?.response?.data?.data ?? null,
  message:
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallbackMessage,
});

const RETRY_DELAYS_MS = [400, 1000];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const isRetryableError = (error) => {
  const status = error?.response?.status;
  return !error?.response || (typeof status === "number" && status >= 500);
};

export const getPublicBundles = async () => {
  try {
    const res = await axios.get(`${API_URL}/bundles`, { timeout: 15000 });
    return mapSuccess(res);
  } catch (error) {
    return mapError(error, "Impossible de charger les forfaits.");
  }
};

export const getMyBundleWallet = async () => {
  try {
    const headers = await getAuthHeaders();
    if (!headers.Authorization) {
      return { status: false, data: [], message: "Non authentifié." };
    }
    const res = await axios.get(`${API_URL}/bundles/me/wallet`, {
      timeout: 15000,
      headers,
    });
    return mapSuccess(res);
  } catch (error) {
    return mapError(error, "Impossible de charger votre portefeuille forfaits.");
  }
};

export const createBundlePurchaseIntent = async (bundleId) => {
  try {
    const res = await axios.post(
      `${API_URL}/bundles/${bundleId}/purchase-intent`,
      {},
      { timeout: 15000, headers: await getAuthHeaders() },
    );
    return {
      status: true,
      data: res?.data?.data ?? res?.data ?? null,
      message: res?.data?.message || "",
    };
  } catch (error) {
    return mapError(error, "Impossible d'initialiser le paiement du forfait.");
  }
};

export const confirmBundlePurchase = async (
  _bundleId,
  paymentIntentId,
  { maxAttempts = 3 } = {},
) => {
  const intentId = paymentIntentId || _bundleId;
  const attempts = Math.max(1, Number(maxAttempts) || 1);
  let lastError = null;
  for (let i = 0; i < attempts; i += 1) {
    try {
      const res = await axios.post(
        `${API_URL}/bundles/confirm-payment`,
        { paymentIntentId: intentId },
        { timeout: 15000, headers: await getAuthHeaders() },
      );
      return {
        status: true,
        data: res?.data?.userBundle ?? res?.data?.data ?? res?.data ?? null,
        message: res?.data?.message || "",
      };
    } catch (error) {
      lastError = error;
      if (i + 1 >= attempts || !isRetryableError(error)) break;
      await sleep(RETRY_DELAYS_MS[Math.min(i, RETRY_DELAYS_MS.length - 1)]);
    }
  }
  return mapError(lastError, "Erreur lors de la confirmation du forfait.");
};
