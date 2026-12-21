import axios from "axios";
import { confirmBundlePurchase } from "../BundlesServices";
import { spinWheel } from "../GamificationServices";

jest.mock("axios", () => ({
  get: jest.fn(),
  post: jest.fn(),
}));

jest.mock("../../app/actions", () => ({
  getToken: jest.fn(async () => ({ value: "jwt-web-token" })),
}));

describe("Web Services network resilience", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("confirmBundlePurchase retries on network failure and succeeds without recreating intent", async () => {
    axios.post
      .mockRejectedValueOnce(new Error("Network Error"))
      .mockResolvedValueOnce({
        data: { userBundle: { _id: "ub-1", status: "active" } },
      });

    const res = await confirmBundlePurchase("bundle-1", "pi_web_123");
    expect(res.status).toBe(true);
    expect(res.data._id).toBe("ub-1");
    expect(axios.post).toHaveBeenCalledTimes(2);
    expect(axios.post.mock.calls[0][1]).toEqual({ paymentIntentId: "pi_web_123" });
  });

  it("confirmBundlePurchase does not retry on 400 validation errors", async () => {
    axios.post.mockRejectedValueOnce({
      response: { status: 400, data: { message: "Paiement non confirmé." } },
    });

    const res = await confirmBundlePurchase("bundle-1", "pi_web_bad");
    expect(res.status).toBe(false);
    expect(res.isNetworkError).toBe(false);
    expect(res.statusCode).toBe(400);
    expect(axios.post).toHaveBeenCalledTimes(1);
  });

  it("spinWheel forwards Idempotency-Key and exposes isNetworkError on connection drop", async () => {
    axios.post.mockRejectedValueOnce(new Error("timeout of 15000ms exceeded"));

    const failed = await spinWheel("wheel-9", "wheel-9-idem-abc");
    expect(failed.status).toBe(false);
    expect(failed.isNetworkError).toBe(true);
    expect(axios.post.mock.calls[0][2].headers["Idempotency-Key"]).toBe(
      "wheel-9-idem-abc",
    );
  });
});
