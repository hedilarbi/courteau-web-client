import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import toast from "react-hot-toast";

import LikeButton from "@/components/LikeButton";
import { useUser } from "@/context/UserContext";
import { translate } from "@/domain/i18n/messages";
import { addToFavorites, removeFromFavorites } from "@/services/UserServices";

jest.mock("@/context/UserContext", () => ({
  useUser: jest.fn(),
}));

jest.mock("@/services/UserServices", () => ({
  addToFavorites: jest.fn(),
  removeFromFavorites: jest.fn(),
}));

jest.mock("react-hot-toast", () => ({
  __esModule: true,
  default: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

describe("LikeButton", () => {
  const mockUpdateUser = jest.fn();
  const mockCreateUser = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("renders nothing when user is unauthenticated", () => {
    useUser.mockReturnValue({
      user: null,
      updateUser: mockUpdateUser,
      createUser: mockCreateUser,
    });

    const { container } = render(<LikeButton itemId="item-1" />);
    expect(container).toBeEmptyDOMElement();
  });

  test("adds favorite, blocks double-tap while pending, updates only favorites, and notifies success", async () => {
    let resolveRequest;
    addToFavorites.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRequest = resolve;
        }),
    );

    useUser.mockReturnValue({
      user: { _id: "user-1", favorites: [] },
      updateUser: mockUpdateUser,
      createUser: mockCreateUser,
    });

    render(<LikeButton itemId="item-1" />);
    const button = screen.getByRole("button", {
      name: translate("favorites.add"),
    });
    expect(button).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(button);
    fireEvent.click(button);

    expect(addToFavorites).toHaveBeenCalledTimes(1);
    expect(addToFavorites).toHaveBeenCalledWith("user-1", "item-1");
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");

    resolveRequest({
      status: true,
      data: { _id: "user-1", favorites: ["item-1"] },
    });

    await waitFor(() => expect(button).toBeEnabled());
    expect(mockUpdateUser).toHaveBeenCalledWith({ favorites: ["item-1"] });
    expect(mockCreateUser).not.toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith(translate("favorites.added"));
  });

  test("removes populated favorite and calls onToggle(false)", async () => {
    const mockOnToggle = jest.fn();
    removeFromFavorites.mockResolvedValue({
      status: true,
      data: { _id: "user-1", favorites: [] },
    });

    useUser.mockReturnValue({
      user: { _id: "user-1", favorites: [{ _id: "item-1" }] },
      updateUser: mockUpdateUser,
      createUser: mockCreateUser,
    });

    render(
      <LikeButton
        itemId="item-1"
        variant="inline"
        onToggle={mockOnToggle}
      />,
    );
    const button = screen.getByRole("button", {
      name: translate("favorites.remove"),
    });
    expect(button).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(button);

    await waitFor(() =>
      expect(mockUpdateUser).toHaveBeenCalledWith({ favorites: [] }),
    );
    expect(removeFromFavorites).toHaveBeenCalledWith("user-1", "item-1");
    expect(toast.success).toHaveBeenCalledWith(translate("favorites.removed"));
    expect(mockOnToggle).toHaveBeenCalledWith(false);
  });

  test("shows error toast and re-enables button on API failure or exception", async () => {
    addToFavorites.mockRejectedValueOnce(new Error("Network error"));

    useUser.mockReturnValue({
      user: { _id: "user-1", favorites: [] },
      updateUser: mockUpdateUser,
      createUser: mockCreateUser,
    });

    render(<LikeButton itemId="item-1" />);
    const button = screen.getByTestId("like-button");

    fireEvent.click(button);

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(translate("favorites.error")),
    );
    expect(button).toBeEnabled();
    expect(mockUpdateUser).not.toHaveBeenCalled();
  });
});

