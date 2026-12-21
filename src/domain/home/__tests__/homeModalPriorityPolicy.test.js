import {
  MAX_STARTUP_MODALS,
  resolveNextStartupModal,
} from "../homeModalPriorityPolicy";

describe("homeModalPriorityPolicy (web)", () => {
  test("respects strict launch modal priority order", () => {
    expect(
      resolveNextStartupModal({
        eligibleTypes: [
          "personalized_offer",
          "email_verification",
          "bo_launch_modal",
        ],
        dismissedTypes: [],
        shownCount: 0,
      }),
    ).toBe("bo_launch_modal");

    expect(
      resolveNextStartupModal({
        eligibleTypes: [
          "personalized_offer",
          "global_offer",
          "email_verification",
        ],
        dismissedTypes: ["bo_launch_modal"],
        shownCount: 1,
      }),
    ).toBe("email_verification");
  });

  test("caps standard startup modals at MAX_STARTUP_MODALS while exempting raffle_winner", () => {
    expect(
      resolveNextStartupModal({
        eligibleTypes: ["global_offer", "personalized_offer"],
        dismissedTypes: [],
        shownCount: MAX_STARTUP_MODALS,
      }),
    ).toBeNull();

    expect(
      resolveNextStartupModal({
        eligibleTypes: ["global_offer", "raffle_winner"],
        dismissedTypes: [],
        shownCount: MAX_STARTUP_MODALS,
      }),
    ).toBe("raffle_winner");
  });
});
