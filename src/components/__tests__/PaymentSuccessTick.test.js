import { render, screen } from "@testing-library/react";
import PaymentSuccessTick from "../PaymentSuccessTick";

describe("PaymentSuccessTick", () => {
  it("affiche le badge vert animé avec le libellé accessible en français", () => {
    const { container } = render(<PaymentSuccessTick />);

    const img = screen.getByRole("img", { name: "Paiement réussi" });
    expect(img).toBeInTheDocument();
    expect(container.querySelector(".success-badge-pop")).not.toBeNull();
    expect(container.querySelector(".success-ring-pulse")).not.toBeNull();
    expect(container.querySelector(".success-check-draw")).not.toBeNull();
  });
});
