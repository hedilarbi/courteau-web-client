import React from "react";
import { render, screen } from "@testing-library/react";
import ActiveOrderFloatingPill from "../ActiveOrderFloatingPill";

let mockPathname = "/menu";
let mockUserState = { user: { _id: "user-1" } };
let mockActiveState = { activeOrders: [], primaryOrder: null };

jest.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
}));

jest.mock("next/link", () => ({
  __esModule: true,
  default: function MockLink({ href, children, ...props }) {
    return (
      <a href={href} {...props}>
        {children}
      </a>
    );
  },
}));

jest.mock("@/context/UserContext", () => ({
  useUser: () => mockUserState,
}));

jest.mock("@/hooks/useActiveOrders", () => ({
  __esModule: true,
  default: () => mockActiveState,
}));

describe("Web ActiveOrderFloatingPill", () => {
  beforeEach(() => {
    mockPathname = "/menu";
    mockUserState = { user: { _id: "user-1" } };
    mockActiveState = { activeOrders: [], primaryOrder: null };
  });

  test("renders floating pill with delivery scooter icon and link to order details", () => {
    const order = {
      _id: "ord-123",
      code: "8ED704BE",
      type: "delivery",
      status: "En cours",
      confirmed: true,
    };
    mockActiveState = { activeOrders: [order], primaryOrder: order };

    render(<ActiveOrderFloatingPill />);

    const pill = screen.getByTestId("active-order-floating-pill");
    expect(pill).toHaveAttribute("href", "/profil/mes-commandes/ord-123");
    expect(
      screen.getByTestId("active-order-pill-delivery-icon"),
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId("active-order-pill-pickup-icon"),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Suivre #8ED704BE")).toBeInTheDocument();
  });

  test("hides on order details page and on checkout", () => {
    const order = {
      _id: "ord-123",
      code: "8ED704BE",
      type: "delivery",
      status: "En cours",
      confirmed: true,
    };
    mockActiveState = { activeOrders: [order], primaryOrder: order };
    mockPathname = "/profil/mes-commandes/ord-123";

    const { rerender } = render(<ActiveOrderFloatingPill />);
    expect(
      screen.queryByTestId("active-order-floating-pill"),
    ).not.toBeInTheDocument();

    mockPathname = "/checkout";
    rerender(<ActiveOrderFloatingPill />);
    expect(
      screen.queryByTestId("active-order-floating-pill"),
    ).not.toBeInTheDocument();
  });
});
