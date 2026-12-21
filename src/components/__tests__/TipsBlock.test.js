import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import TipsBlock, { DEFAULT_CHECKOUT_TIP_PERCENT } from "@/components/TipsBlock";

describe("TipsBlock", () => {
  it("exposes 13% as default tip and marks 13% button pressed", () => {
    const setSelectedTip = jest.fn();
    render(
      <TipsBlock
        selectedTip={DEFAULT_CHECKOUT_TIP_PERCENT}
        setSelectedTip={setSelectedTip}
        tips=""
        setTips={jest.fn()}
      />
    );

    expect(DEFAULT_CHECKOUT_TIP_PERCENT).toBe(13);
    expect(screen.getByRole("button", { name: "13%" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByRole("button", { name: "15%" })).toHaveAttribute(
      "aria-pressed",
      "false"
    );
  });

  it("selects another percentage or deselects active tip to 0", () => {
    const setSelectedTip = jest.fn();
    render(
      <TipsBlock
        selectedTip={DEFAULT_CHECKOUT_TIP_PERCENT}
        setSelectedTip={setSelectedTip}
        tips=""
        setTips={jest.fn()}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "15%" }));
    expect(setSelectedTip).toHaveBeenCalledWith(15);

    fireEvent.click(screen.getByRole("button", { name: "13%" }));
    expect(setSelectedTip).toHaveBeenCalledWith(0);
  });
});
