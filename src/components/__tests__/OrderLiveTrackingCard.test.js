import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import OrderLiveTrackingCard from "../OrderLiveTrackingCard";

const mockRefresh = jest.fn();
const mockTrackingState = {
  tracking: {
    status: "En livraison",
    confirmed: true,
    uberStatus: "dropoff",
    trackingUrl: "https://www.uber.com/tracking/abc",
    pickupLocation: { lat: 46.3432, lng: -72.5419 },
    dropoffLocation: { lat: 46.3522, lng: -72.5419 },
    courier: {
      name: "Marc L.",
      vehicleLabel: "Scooter",
      location: { lat: 46.348, lng: -72.5419 },
    },
  },
  isLoading: false,
  error: "",
  lastUpdatedAt: new Date("2026-12-07T17:24:00.000Z"),
  refresh: mockRefresh,
};
let mockCurrentTrackingState = mockTrackingState;

jest.mock("@/hooks/useOrderLiveTracking", () => ({
  __esModule: true,
  default: () => mockCurrentTrackingState,
}));

jest.mock("@/utils/googleMapsLoader", () => ({
  loadGoogleMapsApi: jest.fn(() => Promise.reject(new Error("no maps in jsdom"))),
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockCurrentTrackingState = mockTrackingState;
});

describe("Web OrderLiveTrackingCard", () => {
  test("hides map button, distance, ETA and courier while preparing", () => {
    mockCurrentTrackingState = {
      ...mockTrackingState,
      tracking: {
        ...mockTrackingState.tracking,
        status: "En cours",
        uberStatus: "pickup",
      },
    };

    render(
      <OrderLiveTrackingCard
        order={{
          _id: "ord-prep",
          code: "PREP01",
          status: "En cours",
          type: "delivery",
          confirmed: true,
        }}
      />,
    );

    expect(screen.getByTestId("order-live-tracking-card")).toBeInTheDocument();
    expect(screen.getByText("Préparation")).toBeInTheDocument();
    expect(
      screen.queryByTestId("view-tracking-map-button"),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/Distance restante/)).not.toBeInTheDocument();
    expect(screen.queryByText("Temps restant")).not.toBeInTheDocument();
    expect(screen.queryByText(/Marc L\./)).not.toBeInTheDocument();
  });

  test("renders live tracking with only 'Voir sur la carte' button when En livraison", () => {
    render(
      <OrderLiveTrackingCard
        order={{
          _id: "ord-1",
          code: "8ED704BE",
          status: "En Livraison",
          type: "delivery",
          confirmed: true,
          uber_tracking_url: "https://www.uber.com/tracking/abc",
        }}
      />,
    );

    expect(screen.getByTestId("order-live-tracking-card")).toBeInTheDocument();
    expect(screen.getByText("Suivi en direct")).toBeInTheDocument();
    expect(screen.getByTestId("view-tracking-map-button")).toHaveTextContent(
      "Voir sur la carte",
    );
    expect(screen.queryByText(/Suivi Uber/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Suivre ma livraison/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("view-tracking-map-button"));
    expect(
      screen.getByTestId("order-live-tracking-map-modal"),
    ).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(
      screen.queryByTestId("order-live-tracking-map-modal"),
    ).not.toBeInTheDocument();
  });

  test("renders nothing for completed orders", () => {
    render(
      <OrderLiveTrackingCard
        order={{
          _id: "ord-done",
          code: "DONE1",
          status: "Terminée",
          type: "delivery",
        }}
      />,
    );

    expect(
      screen.queryByTestId("order-live-tracking-card"),
    ).not.toBeInTheDocument();
  });
});
