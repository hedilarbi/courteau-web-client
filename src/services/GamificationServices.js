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
  isNetworkError: !error?.response,
  statusCode: error?.response?.status ?? null,
  data: error?.response?.data?.data ?? null,
  message:
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallbackMessage,
});

export const getPublicWheels = async () => {
  try {
    const res = await axios.get(`${API_URL}/gamification/wheels`, {
      timeout: 15000,
      headers: await getOptionalAuthHeaders(),
    });
    return mapSuccess(res);
  } catch (error) {
    return mapError(error, "Impossible de charger les roues.");
  }
};

export const getPublicRaffles = async () => {
  try {
    const res = await axios.get(`${API_URL}/gamification/raffles`, {
      timeout: 15000,
      headers: await getOptionalAuthHeaders(),
    });
    return mapSuccess(res);
  } catch (error) {
    return mapError(error, "Impossible de charger les tirages au sort.");
  }
};

export const spinWheel = async (wheelId, idempotencyKey = null) => {
  try {
    const authHeaders = await getOptionalAuthHeaders();
    const headers = idempotencyKey
      ? { ...authHeaders, "Idempotency-Key": idempotencyKey }
      : authHeaders;
    const res = await axios.post(
      `${API_URL}/gamification/wheels/${wheelId}/spin`,
      {},
      { timeout: 15000, headers },
    );
    return mapSuccess(res);
  } catch (error) {
    return mapError(error, "Impossible de lancer la roue pour le moment.");
  }
};

export const getMyWheelSpins = async () => {
  try {
    const headers = await getOptionalAuthHeaders();
    if (!headers.Authorization) {
      return { status: false, data: [], message: "Non authentifié." };
    }
    const res = await axios.get(`${API_URL}/gamification/me/spins`, {
      timeout: 15000,
      headers,
    });
    return mapSuccess(res);
  } catch (error) {
    return mapError(error, "Impossible de charger votre historique de gains.");
  }
};

export const getMyGamificationRewards = async () => {
  try {
    const headers = await getOptionalAuthHeaders();
    if (!headers.Authorization) {
      return { status: false, data: { rewards: [], summary: null }, message: "Non authentifié." };
    }
    const res = await axios.get(`${API_URL}/gamification/me/rewards`, {
      timeout: 15000,
      headers,
    });
    return mapSuccess(res);
  } catch (error) {
    return mapError(error, "Impossible de charger vos cadeaux gagnés.");
  }
};

export const markRaffleWinnerCelebrationSeen = async (raffleId) => {
  try {
    const headers = await getOptionalAuthHeaders();
    if (!headers.Authorization || !raffleId) {
      return { status: false, data: null, message: "Non authentifié." };
    }
    const res = await axios.post(
      `${API_URL}/gamification/raffles/${encodeURIComponent(String(raffleId))}/celebration-seen`,
      {},
      { timeout: 10000, headers },
    );
    return mapSuccess(res);
  } catch (error) {
    return mapError(error, "Impossible d'enregistrer l'affichage du gain.");
  }
};
