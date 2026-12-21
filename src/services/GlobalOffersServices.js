import axios from "axios";
import { getToken } from "@/app/actions";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const getOptionalAuthHeaders = async () => {
  try {
    const token = await getToken();
    return token?.value ? { Authorization: `Bearer ${token.value}` } : {};
  } catch {
    return {};
  }
};

const mapSuccess = (response) => ({
  status: true,
  data: response?.data?.data ?? null,
  message: response?.data?.message || "",
});

const mapError = (error, fallbackMessage) => ({
  status: false,
  data: error?.response?.data?.data ?? null,
  message:
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallbackMessage,
});

export const getPublicGlobalOffers = async () => {
  try {
    const res = await axios.get(`${API_URL}/global-offers`, {
      timeout: 15000,
      headers: await getOptionalAuthHeaders(),
    });
    return mapSuccess(res);
  } catch (error) {
    return mapError(error, "Impossible de charger les offres globales.");
  }
};

export const evaluateGlobalOffers = async ({
  subtotalBeforeDiscountsHT = 0,
  subtotalAfterDiscountsHT = 0,
}) => {
  try {
    const res = await axios.post(
      `${API_URL}/global-offers/evaluate`,
      {
        subtotalBeforeDiscountsHT: Number(subtotalBeforeDiscountsHT || 0),
        subtotalAfterDiscountsHT: Number(subtotalAfterDiscountsHT || 0),
      },
      { timeout: 15000, headers: await getOptionalAuthHeaders() },
    );
    return mapSuccess(res);
  } catch (error) {
    return mapError(error, "Impossible d'évaluer l'offre globale.");
  }
};
