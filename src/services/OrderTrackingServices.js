import axios from "axios";
import { getToken } from "@/app/actions";

const API_URL = process.env.NEXT_PUBLIC_API_URL;
const REQUEST_TIMEOUT_MS = 10000;

async function buildAuthHeaders() {
  const token = await getToken();
  return token?.value ? { Authorization: `Bearer ${token.value}` } : null;
}

export async function getActiveOrders() {
  try {
    const headers = await buildAuthHeaders();
    if (!headers) {
      return { status: false, data: [] };
    }
    const response = await axios.get(`${API_URL}/orders/active`, {
      headers,
      timeout: REQUEST_TIMEOUT_MS,
    });
    const orders = Array.isArray(response.data?.orders)
      ? response.data.orders
      : [];
    return { status: true, data: orders };
  } catch (error) {
    return {
      status: false,
      data: [],
      message: error?.response?.data?.message || error.message,
    };
  }
}

export async function getOrderTracking(orderId) {
  if (!orderId) {
    return { status: false, data: null, message: "Missing order id" };
  }
  try {
    const headers = await buildAuthHeaders();
    if (!headers) {
      return { status: false, data: null, message: "Unauthorized" };
    }
    const response = await axios.get(
      `${API_URL}/orders/${encodeURIComponent(orderId)}/tracking`,
      {
        headers,
        timeout: REQUEST_TIMEOUT_MS,
      },
    );
    return { status: true, data: response.data?.data ?? null };
  } catch (error) {
    return {
      status: false,
      data: null,
      message: error?.response?.data?.message || error.message,
    };
  }
}
