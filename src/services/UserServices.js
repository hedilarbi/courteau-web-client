import axios from "axios";
import { getToken } from "@/app/actions";
const API_URL = process.env.NEXT_PUBLIC_API_URL;
axios.defaults.timeout = 15000; // Timeout of 10 seconds
const getAuthHeaders = async () => {
  const token = await getToken();
  return token?.value ? { Authorization: `Bearer ${token.value}` } : {};
};

// phoneVerificationToken : preuve renvoyée par /auth/otp/check, exigée par le serveur.
// En cas d'échec, error vaut le code du serveur (PHONE_VERIFICATION_USED…), ou
// NETWORK_ERROR si la requête n'a pas eu de réponse.
const createUserService = async (phone_number, phoneVerificationToken) => {
  try {
    let createUserResponse = await axios.post(`${API_URL}/users/create`, {
      phone_number,
      phoneVerificationToken,
    });

    if (createUserResponse?.status === 200) {
      return {
        status: true,
        message: "user data",
        data: createUserResponse?.data,
      };
    } else {
      return {
        status: false,
        message: "no user data",
      };
    }
  } catch (error) {
    return {
      status: false,
      error: error?.response?.data?.error || "NETWORK_ERROR",
      message: error?.response?.data?.message || null,
    };
  }
};

const updateUserExpoToken = async (id, token) => {
  try {
    let updateUserExpoTokenResponse = await axios.put(
      `${API_URL}/users/update/expoToken/${id}`,
      { token },
      { headers: await getAuthHeaders() }
    );
    if (updateUserExpoTokenResponse?.status === 200) {
      return {
        status: true,
        message: "expo token updated",
        data: updateUserExpoTokenResponse?.data,
      };
    } else {
      return {
        status: false,
        message: "didn't add",
      };
    }
  } catch (error) {
    return {
      status: false,
      message: error.message,
    };
  }
};

const addToFavorites = async (userId, itemId) => {
  try {
    let addToFavoritesResponse = await axios.put(
      `${API_URL}/users/favorites/update/add/${userId}`,
      { itemId },
      { headers: await getAuthHeaders() }
    );
    if (addToFavoritesResponse?.status === 200) {
      return {
        status: true,
        message: "favorites added",
        data: addToFavoritesResponse?.data,
      };
    } else {
      return {
        status: false,
        message: "didn't add",
      };
    }
  } catch (error) {
    return {
      status: false,
      message: error.message,
    };
  }
};
const addToAddresses = async (userId, address, coords, detailedAddress = {}) => {
  try {
    let addToAddressesResponse = await axios.put(
      `${API_URL}/users/addresses/update/add/${userId}`,
      { address, coords, ...detailedAddress },
      { headers: await getAuthHeaders() }
    );
    if (addToAddressesResponse?.status === 200) {
      return {
        status: true,
        message: "Address added",
        data: addToAddressesResponse?.data,
      };
    } else {
      return {
        status: false,
        message: "didn't add",
      };
    }
  } catch (error) {
    return {
      status: false,
      message: error.message,
    };
  }
};
const removeFromFavorites = async (userId, itemId) => {
  try {
    let removeFromFavoritesResponse = await axios.put(
      `${API_URL}/users/favorites/update/remove/${userId}`,
      { menuItem_id: itemId },
      { headers: await getAuthHeaders() }
    );
    if (removeFromFavoritesResponse?.status === 200) {
      return {
        status: true,
        message: "favorites added",
        data: removeFromFavoritesResponse?.data,
      };
    } else {
      return {
        status: false,
        message: "didn't add",
      };
    }
  } catch (error) {
    return {
      status: false,
      message: error.message,
    };
  }
};
const removeFromAddresses = async (userId, addressId) => {
  try {
    let removeFromFavoritesResponse = await axios.delete(
      `${API_URL}/users/${userId}/addresses/${addressId}`,
      { headers: await getAuthHeaders() }
    );
    if (removeFromFavoritesResponse?.status === 200) {
      return {
        status: true,
        message: "favorites added",
        data: removeFromFavoritesResponse?.data?.data,
      };
    } else {
      return {
        status: false,
        message: "didn't add",
      };
    }
  } catch (error) {
    return {
      status: false,
      message: error.message,
    };
  }
};

const getUserByToken = async (token) => {
  try {
    let getUserByTokenResponse = await axios.get(
      `${API_URL}/users/userByToken/`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        timeout: 10000,
      }
    );
    if (getUserByTokenResponse.status === 200) {
      return {
        status: true,
        message: "user data",
        data: getUserByTokenResponse.data,
      };
    } else {
      return {
        status: false,
        message: "didn't found",
      };
    }
  } catch (error) {
    return {
      status: false,
      message: error.message,
    };
  }
};

const setUserInfo = async (id, name, email, address, coords, date, referralCode) => {
  try {
    let updateUserInfoResponse = await axios.put(
      `${API_URL}/users/set/${id}`,
      {
        name,
        email,
        address,
        date_of_birth: date,
        coords,
        referralCode,
      },
      { headers: await getAuthHeaders() }
    );
    if (updateUserInfoResponse.status === 200) {
      return {
        status: true,
        message: "user data",
        data: updateUserInfoResponse.data,
      };
    } else {
      return {
        status: false,
        message: "didn't found",
      };
    }
  } catch (error) {
    return {
      status: false,
      error: error?.response?.data?.error || null,
      message: error?.response?.data?.message || error.message,
    };
  }
};
const updateUserInfo = async (id, profileOrName, maybeEmail) => {
  const payload =
    profileOrName && typeof profileOrName === "object"
      ? profileOrName
      : {
          name: profileOrName,
          email: maybeEmail,
        };
  try {
    let updateUserInfoResponse = await axios.put(
      `${API_URL}/users/update/${id}`,
      payload,
      { headers: await getAuthHeaders() }
    );
    if (updateUserInfoResponse.status === 200) {
      return {
        status: true,
        message: "user data",
        data: updateUserInfoResponse.data,
      };
    } else {
      return {
        status: false,
        message: "didn't found",
      };
    }
  } catch (error) {
    return {
      status: false,
      error: error?.response?.data?.error || null,
      message: error?.response?.data?.message || error.message,
    };
  }
};

const toEmailVerificationError = (error) => ({
  status: false,
  error: error?.response?.data?.error || null,
  message: error?.response?.data?.message || error.message,
  retryAfterSeconds: error?.response?.data?.retryAfterSeconds,
  attemptsLeft: error?.response?.data?.attemptsLeft,
});

const sendEmailVerificationCode = async (token, email) => {
  try {
    const response = await axios.post(
      `${API_URL}/users/email-verification/send`,
      { email },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return { status: true, data: response.data };
  } catch (error) {
    return toEmailVerificationError(error);
  }
};

const verifyEmailCode = async (token, code) => {
  try {
    const response = await axios.post(
      `${API_URL}/users/email-verification/verify`,
      { code },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return { status: true, data: response.data };
  } catch (error) {
    return toEmailVerificationError(error);
  }
};

const getOrdersList = async (id) => {
  try {
    let getOrdersListResponse = await axios.get(
      `${API_URL}/users/orders/${id}`,
      {
        timeout: 10000,
        headers: await getAuthHeaders(),
      }
    );
    if (getOrdersListResponse.status === 200) {
      return {
        status: true,
        message: "user data",
        data: getOrdersListResponse.data,
      };
    } else {
      return {
        status: false,
        message: "didn't found",
      };
    }
  } catch (error) {
    return {
      status: false,
      message: error.message,
    };
  }
};
const deleteUser = async (id) => {
  try {
    let deleteUserResponse = await axios.delete(
      `${API_URL}/users/delete/${id}`,
      {
        headers: await getAuthHeaders(),
        timeout: 10000,
      }
    );
    if (deleteUserResponse.status === 200) {
      return {
        status: true,
        message: "user data",
        data: deleteUserResponse.data,
      };
    } else {
      return {
        status: false,
        message: "didn't found",
      };
    }
  } catch (error) {
    return {
      status: false,
      message: error.message,
    };
  }
};
const getFavoritesList = async (id) => {
  try {
    let getFavoritesListResponse = await axios.get(
      `${API_URL}/users/favorites/${id}`,
      {
        timeout: 10000,
        headers: await getAuthHeaders(),
      }
    );
    if (getFavoritesListResponse.status === 200) {
      return {
        status: true,
        message: "user data",
        data: getFavoritesListResponse.data,
      };
    } else {
      return {
        status: false,
        message: "didn't found",
      };
    }
  } catch (error) {
    return {
      status: false,
      message: error.message,
    };
  }
};

const storeCustomerData = async (id, customerId, paymentMethodId) => {
  try {
    let storeCustomerDataResponse = await axios.put(
      `${API_URL}/users/card/add/${id}`,
      {
        customerId,
        paymentMethodId,
      },
      { headers: await getAuthHeaders() }
    );
    if (storeCustomerDataResponse.status === 200) {
      return {
        status: true,
        message: "user data",
        data: storeCustomerDataResponse.data,
      };
    } else {
      return {
        status: false,
        message: "didn't found",
      };
    }
  } catch (error) {
    return {
      status: false,
      message: error.message,
    };
  }
};
const getOrder = async (id) => {
  try {
    let getOrderResponse = await axios.get(`${API_URL}/orders/${id}`, {
      timeout: 10000,
      headers: await getAuthHeaders(),
    });
    if (getOrderResponse.status === 200) {
      return {
        status: true,
        message: "order data",
        data: getOrderResponse.data,
      };
    } else {
      return {
        status: false,
        message: "didn't found",
      };
    }
  } catch (error) {
    return {
      status: false,
      message: error.message,
    };
  }
};
const createOrder = async (order) => {
  try {
    let createOrderResponse = await axios.post(
      `${API_URL}/orders/create/`,
      {
        order,
      },
      {
        timeout: 15000,
        headers: await getAuthHeaders(),
      }
    );
    if (createOrderResponse.status === 201) {
      return {
        status: true,
        message: "order data",
        data: createOrderResponse.data,
      };
    } else {
      return {
        status: false,
        message: "didn't found",
      };
    }
  } catch (error) {
    return {
      status: false,
      message: error?.response?.data?.message || error.message,
    };
  }
};
const createZeroTotalSubscriptionOrder = async (order) => {
  try {
    let createOrderResponse = await axios.post(
      `${API_URL}/orders/create/subscription-zero-total`,
      {
        order,
      },
      {
        timeout: 15000,
        headers: await getAuthHeaders(),
      }
    );
    if (createOrderResponse.status === 201) {
      return {
        status: true,
        message: "order data",
        data: createOrderResponse.data,
      };
    } else {
      return {
        status: false,
        message: "didn't found",
      };
    }
  } catch (error) {
    return {
      status: false,
      message: error?.response?.data?.message || error.message,
    };
  }
};
const createZeroTotalReferralOrder = async (order) => {
  try {
    let createOrderResponse = await axios.post(
      `${API_URL}/orders/create/referral-zero-total`,
      {
        order,
      },
      {
        timeout: 15000,
        headers: await getAuthHeaders(),
      }
    );
    if (createOrderResponse.status === 201) {
      return {
        status: true,
        message: "order data",
        data: createOrderResponse.data,
      };
    } else {
      return {
        status: false,
        message: "didn't found",
      };
    }
  } catch (error) {
    return {
      status: false,
      message: error?.response?.data?.message || error.message,
    };
  }
};

const createZeroTotalPromoOrder = async (order) => {
  try {
    let response = await axios.post(
      `${API_URL}/orders/create/promo-zero-total`,
      {
        order: order,
      },
      { headers: await getAuthHeaders() },
    );
    return {
      status: true,
      message: "Success",
      data: response.data,
    };
  } catch (err) {
    if (err.response) {
      return {
        status: false,
        message: err.response.data.message,
      };
    } else {
      return {
        status: false,
        message: "An error occurred while creating order.",
      };
    }
  }
};

const deletePaymentMethod = async (paymentMethodId) => {
  try {
    const response = await axios.delete(
      `${API_URL}/payments/payment-method/${paymentMethodId}`,
      { timeout: 15000, headers: await getAuthHeaders() }
    );
    if (response.status === 200) return { status: true };
    return { status: false, message: "Erreur lors de la suppression." };
  } catch (error) {
    return { status: false, message: error?.response?.data?.error || error.message };
  }
};

const attachPaymentMethod = async (userId, paymentMethodId) => {
  try {
    const response = await axios.post(
      `${API_URL}/payments/attach-payment-method`,
      { userId, paymentMethodId },
      { timeout: 15000, headers: await getAuthHeaders() }
    );
    if (response.status === 200) return { status: true, data: response.data };
    return { status: false, message: "Erreur lors de l'ajout de la carte." };
  } catch (error) {
    return { status: false, message: error?.response?.data?.error || error.message };
  }
};

const updatePaymentMethod = async (paymentMethodId, exp_month, exp_year) => {
  try {
    const response = await axios.put(
      `${API_URL}/payments/payment-method/${paymentMethodId}`,
      { exp_month, exp_year },
      { timeout: 15000, headers: await getAuthHeaders() }
    );
    if (response.status === 200) return { status: true, data: response.data };
    return { status: false, message: "Erreur lors de la modification." };
  } catch (error) {
    return { status: false, message: error?.response?.data?.error || error.message };
  }
};

const getPaymentMethods = async (customerId) => {
  try {
    let getPaymentIntentClientSecretResponse = await axios.get(
      `${API_URL}/payments/get-payment-methods/${customerId}`,

      {
        timeout: 15000,
        headers: await getAuthHeaders(),
      }
    );
    if (getPaymentIntentClientSecretResponse.status === 200) {
      return {
        status: true,
        message: "user data",
        data: getPaymentIntentClientSecretResponse.data,
      };
    } else {
      return {
        status: false,
        message: "didn't found",
      };
    }
  } catch (error) {
    return {
      status: false,
      message: error.message,
    };
  }
};
const getPaymentIntentClientSecret = async (
  userId,
  amount,
  email,
  paymentMethod,
  saved
) => {
  try {
    let getPaymentIntentClientSecretResponse = await axios.post(
      `${API_URL}/payments/create-payment-intent`,
      { amount, email, paymentMethod, saved, userId },
      {
        timeout: 15000,
        headers: await getAuthHeaders(),
      }
    );
    if (getPaymentIntentClientSecretResponse.status === 200) {
      return {
        status: true,
        message: "user data",
        data: getPaymentIntentClientSecretResponse.data,
      };
    } else {
      return {
        status: false,
        message: "didn't found",
      };
    }
  } catch (error) {
    let message = "";

    if (error?.response?.data?.error?.decline_code) {
      const { decline_code } = error.response.data.error;
      if (decline_code === "generic_decline") {
        message =
          "La carte a été refusée. Veuillez vérifier les détails de la carte.";
      } else if (decline_code === "insufficient_funds") {
        message = "Fonds insuffisants sur la carte.";
      } else if (decline_code === "incorrect_cvc") {
        message = "Le CVC de la carte est incorrect.";
      } else if (decline_code === "expired_card") {
        message = "La carte a expiré.";
      } else if (decline_code === "email_invalid") {
        message = "L'adresse e-mail est invalide.";
      } else if (decline_code === "amount_too_small") {
        message = "Le montant est trop faible.";
      } else if (decline_code === "amount_too_large") {
        message = "Le montant est trop élevé.";
      } else if (decline_code === "incorrect_number") {
        message = "Le numéro de la carte est incorrect.";
      } else if (decline_code === "invalid_expiry_month") {
        message = "Le mois d'expiration de la carte est invalide.";
      } else if (decline_code === "invalid_expiry_year") {
        message = "L'année d'expiration de la carte est invalide.";
      } else if (decline_code === "authentication_required") {
        message = "Carte non approuvée.";
      } else if (decline_code === "card_not_supported") {
        message = "La carte n'est pas prise en charge.";
      } else if (decline_code === "invalid_amount") {
        message = "Le montant du paiement est invalide.";
      } else if (decline_code === "restricted_card") {
        message = "Carte restreinte.";
      } else if (decline_code === "card_declined") {
        message = "La carte a été refusée.";
      } else {
        message = decline_code;
      }
    } else if (error?.response?.data?.error?.code) {
      const { code } = error.response.data.error;
      if (code === "card_declined") {
        message = "La carte a été refusée.";
      } else if (code === "invalid_request_error") {
        message = "Erreur de demande invalide.";
      } else if (code === "api_connection_error") {
        message = "Erreur de connexion à l'API.";
      } else if (code === "api_error") {
        message = "Erreur de l'API.";
      } else if (code === "rate_limit_error") {
        message = "Limite de taux dépassée.";
      } else if (code === "email_invalid") {
        message = "L'adresse e-mail est invalide.";
      } else {
        message = code;
      }
    } else {
      message = error?.response?.data?.error;
    }

    return {
      status: false,
      message: message || "Une erreur s'est produite. Veuillez réessayer.",
    };
  }
};

const createPlatformPaymentIntent = async (
  userId,
  amount,
  email,
  platform = "express_checkout",
) => {
  try {
    const response = await axios.post(
      `${API_URL}/payments/create-platform-payment-intent`,
      { userId, amount, email, platform },
      { timeout: 15000, headers: await getAuthHeaders() },
    );
    return { status: true, data: response.data };
  } catch (error) {
    return {
      status: false,
      message:
        error?.response?.data?.error ||
        error?.message ||
        "Impossible de préparer le paiement express.",
    };
  }
};
const catchError = async (userId, error, source) => {
  try {
    let getPaymentIntentClientSecretResponse = await axios.post(
      `${API_URL}/payments/catch-error`,
      { error, userId, source },
      {
        timeout: 15000,
        headers: await getAuthHeaders(),
      }
    );
    if (getPaymentIntentClientSecretResponse.status === 200) {
      return {
        status: true,
        message: "user data",
        data: getPaymentIntentClientSecretResponse.data,
      };
    } else {
      return {
        status: false,
        message: "didn't found",
      };
    }
  } catch (error) {
    return {
      status: false,
      message: error.response.data.error,
    };
  }
};

const confirmPaiment = async (paymentIntentId) => {
  try {
    let confirmPaimentResponse = await axios.post(
      `${API_URL}/payments/confirm-payment`,
      { paymentIntentId },
      {
        timeout: 15000,
        headers: await getAuthHeaders(),
      }
    );
    if (confirmPaimentResponse.status === 200) {
      return {
        status: true,
        message: "user data",
        data: confirmPaimentResponse.data,
      };
    } else {
      return {
        status: false,
        message: "didn't found",
      };
    }
  } catch (error) {
    return {
      status: false,
      message: error.response.data.error,
    };
  }
};

const cancelPaymentIntent = async (paymentIntentId) => {
  try {
    const response = await axios.post(
      `${API_URL}/payments/cancel-payment-intent`,
      { paymentIntentId },
      {
        timeout: 15000,
        headers: await getAuthHeaders(),
      }
    );

    if (response.status === 200) {
      return {
        status: true,
        message: "payment intent canceled",
        data: response.data,
      };
    }

    return {
      status: false,
      message: "Erreur lors de l'annulation du paiement.",
    };
  } catch (error) {
    return {
      status: false,
      message:
        error?.response?.data?.error ||
        error?.message ||
        "Erreur lors de l'annulation du paiement.",
    };
  }
};
export {
  createUserService,
  removeFromFavorites,
  addToFavorites,
  getUserByToken,
  updateUserInfo,
  getOrdersList,
  getFavoritesList,
  setUserInfo,
  deleteUser,
  updateUserExpoToken,
  addToAddresses,
  storeCustomerData,
  getOrder,
  removeFromAddresses,
  getPaymentMethods,
  deletePaymentMethod,
  attachPaymentMethod,
  updatePaymentMethod,
  getPaymentIntentClientSecret,
  createPlatformPaymentIntent,
  catchError,
  createOrder,
  createZeroTotalSubscriptionOrder,
  createZeroTotalReferralOrder,
  createZeroTotalPromoOrder,
  confirmPaiment,
  cancelPaymentIntent,
  sendEmailVerificationCode,
  verifyEmailCode,
};
